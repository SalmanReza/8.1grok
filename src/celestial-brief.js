/* v8.1.0 observation brief.
   Every figure is calculated from the live DE442S place (sky-engine bodyAt / skyAt)
   or from the Yale BSC5 stars already on that sky. Nothing here is a decorative filler.
   IAU constellation of an ecliptic body uses the ecliptic-boundary longitudes published
   from Delporte's boundaries (EarthSky 2015 list, checked against 2027 ingress longitudes).
   The app does not ship the full RA/Dec boundary polygons, so off-ecliptic regions use the
   stick-figure catalogue instead, and that substitution is named in the UI. */
import { bodyAt, galToEq, altAz, norm, toDate, kernelReady, lastDeg, dayOf } from './sky-engine.js';
import { skyBrightness, planetVisibility } from './sky-brightness.js';

const RAD = Math.PI / 180;
const DAY = 86400000;
const SIDEREAL = 360.98564736629;

/* Ecliptic longitude (degrees, of date) where the Sun enters each IAU constellation. */
export const ECLIPTIC_IAU = Object.freeze([
  ['Ari', 28.68], ['Tau', 53.42], ['Gem', 90.13], ['Cnc', 117.98], ['Leo', 138.03],
  ['Vir', 173.85], ['Lib', 217.80], ['Sco', 241.05], ['Oph', 247.63], ['Sgr', 266.23],
  ['Cap', 299.65], ['Aqr', 327.48], ['Psc', 351.65]
]);

export function eclipticConstellation(longitude) {
  const x = norm(longitude);
  /* Boundaries are published to 0.01°. norm() is a double remainder and can
     land a few ulps under the typed literal, which would leave the Sun in the
     previous constellation exactly at ingress. 1e-6° is 0.0036″ — far inside
     the published precision, and it does not move a real boundary. */
  const EPS = 1e-6;
  const first = ECLIPTIC_IAU[0][1];
  const last = ECLIPTIC_IAU[ECLIPTIC_IAU.length - 1][1];
  if (x < first - EPS || x >= last - EPS) return 'Psc';
  let best = 'Psc';
  for (const [id, start] of ECLIPTIC_IAU) if (x + EPS >= start) best = id;
  return best;
}

export function eclipticLongitude(body, epsDeg = 23.4392911) {
  const e = epsDeg * RAD, a = body.ra * RAD, d = body.dec * RAD;
  return norm(Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)) / RAD);
}

const SHOWERS = Object.freeze([
  { id: 'quad', en: 'Quadrantids', bn: 'কোয়াড্রান্টিড', solar: 283.15, ra: 230, dec: 49 },
  { id: 'lyr', en: 'Lyrids', bn: 'লাইরিড', solar: 32.32, ra: 271.4, dec: 33.3 },
  { id: 'eta', en: 'Eta Aquariids', bn: 'এটা অ্যাকুয়ারিড', solar: 45.5, ra: 338, dec: -1 },
  { id: 'per', en: 'Perseids', bn: 'পারসিড', solar: 140.0, ra: 48, dec: 58 },
  { id: 'ori', en: 'Orionids', bn: 'ওরিওনিড', solar: 208.0, ra: 95, dec: 16 },
  { id: 'leo', en: 'Leonids', bn: 'লিওনিড', solar: 235.27, ra: 152, dec: 22 },
  { id: 'gem', en: 'Geminids', bn: 'জেমিনিড', solar: 262.2, ra: 112, dec: 33 },
  { id: 'urs', en: 'Ursids', bn: 'আরসিড', solar: 270.7, ra: 217, dec: 76 }
]);

const cache = new Map();
function remember(key, build) {
  if (cache.has(key)) return cache.get(key);
  const value = build();
  cache.set(key, value);
  if (cache.size > 6) cache.clear();
  return value;
}

function sep(ra1, dec1, ra2, dec2) {
  const a1 = ra1 * RAD, d1 = dec1 * RAD, a2 = ra2 * RAD, d2 = dec2 * RAD;
  return Math.acos(Math.max(-1, Math.min(1, Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(a1 - a2)))) / RAD;
}

function sunLon(ms, lat, lon) {
  return eclipticLongitude(bodyAt('sun', ms, lat, lon));
}

function nextSolarLongitude(ms, lat, lon, target) {
  let ahead = norm(target - sunLon(ms, lat, lon));
  if (ahead < 0.02) ahead = 360;
  let t = ms + ahead * DAY;
  for (let i = 0; i < 12; i++) {
    const delta = norm(target - sunLon(t, lat, lon));
    const fix = (delta > 180 ? delta - 360 : delta) * DAY;
    t += Math.max(-DAY, Math.min(DAY, fix));
  }
  return t;
}

export function nextSeasonKind(longitude) {
  const x = norm(longitude);
  if (x < 90) return 'solstice-jun';
  if (x < 180) return 'equinox-sep';
  if (x < 270) return 'solstice-dec';
  return 'equinox-mar';
}

function refineExtremum(ms0, lat, lon, which) {
  let lo = ms0 - 36 * 3600000, hi = ms0 + 36 * 3600000;
  for (let i = 0; i < 16; i++) {
    const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
    const da = bodyAt('moon', a, lat, lon).distKm, db = bodyAt('moon', b, lat, lon).distKm;
    if ((which === 'near' ? da < db : da > db)) hi = b; else lo = a;
  }
  const at = (lo + hi) / 2;
  return { at, km: bodyAt('moon', at, lat, lon).distKm };
}

function moonRange(ms, lat, lon) {
  let near = ms, far = ms, nearD = Infinity, farD = 0;
  for (let t = ms; t < ms + 32 * DAY; t += 8 * 3600000) {
    const d = bodyAt('moon', t, lat, lon).distKm;
    if (d < nearD) { nearD = d; near = t; }
    if (d > farD) { farD = d; far = t; }
  }
  return { perigee: refineExtremum(near, lat, lon, 'near'), apogee: refineExtremum(far, lat, lon, 'far') };
}

function planetEvents(ms, lat, lon) {
  const names = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  let conjunction = null, opposition = null;
  for (const name of names) {
    let best = null, worst = null;
    for (let t = ms; t < ms + 420 * DAY; t += 5 * DAY) {
      const sun = bodyAt('sun', t, lat, lon), p = bodyAt(name, t, lat, lon);
      const gap = sep(sun.ra, sun.dec, p.ra, p.dec);
      if (!best || gap < best.sep) best = { sep: gap, at: t, name };
      if (name !== 'mercury' && name !== 'venus' && (!worst || gap > worst.sep)) worst = { sep: gap, at: t, name };
    }
    if (best) {
      let t = best.at;
      for (let step = 2 * DAY; step >= 3600000; step /= 2) {
        const left = sep(bodyAt('sun', t - step, lat, lon).ra, bodyAt('sun', t - step, lat, lon).dec, bodyAt(name, t - step, lat, lon).ra, bodyAt(name, t - step, lat, lon).dec);
        const right = sep(bodyAt('sun', t + step, lat, lon).ra, bodyAt('sun', t + step, lat, lon).dec, bodyAt(name, t + step, lat, lon).ra, bodyAt(name, t + step, lat, lon).dec);
        if (left < right) t -= step; else t += step;
      }
      const sepNow = sep(bodyAt('sun', t, lat, lon).ra, bodyAt('sun', t, lat, lon).dec, bodyAt(name, t, lat, lon).ra, bodyAt(name, t, lat, lon).dec);
      if (!conjunction || t < conjunction.at) conjunction = { name, at: t, sep: sepNow };
    }
    if (worst && worst.sep > 150) {
      let t = worst.at;
      const gapAt = at => sep(bodyAt('sun', at, lat, lon).ra, bodyAt('sun', at, lat, lon).dec, bodyAt(name, at, lat, lon).ra, bodyAt(name, at, lat, lon).dec);
      for (let step = 2 * DAY; step >= 3600000; step /= 2) {
        if (gapAt(t - step) > gapAt(t + step)) t -= step; else t += step;
      }
      if (!opposition || t < opposition.at) opposition = { name, at: t, sep: gapAt(t) };
    }
  }
  return { conjunction, opposition };
}

function closeEncounters(ms, lat, lon) {
  const planets = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const hits = [];
  for (const name of planets) {
    let best = null;
    for (let t = ms; t < ms + 40 * DAY; t += 8 * 3600000) {
      const moon = bodyAt('moon', t, lat, lon), p = bodyAt(name, t, lat, lon);
      const gap = sep(moon.ra, moon.dec, p.ra, p.dec);
      if (gap < 3 && (!best || gap < best.sep)) best = { sep: gap, at: t, name };
    }
    if (best) hits.push({ kind: 'approach', at: best.at, body: best.name, sep: best.sep });
  }
  return hits.sort((a, b) => a.at - b.at).slice(0, 4);
}

function nextShowers(ms, lat, lon) {
  const out = [];
  for (const shower of SHOWERS) {
    let at = nextSolarLongitude(ms - DAY, lat, lon, shower.solar);
    if (at < ms - 12 * 3600000) at = nextSolarLongitude(ms, lat, lon, shower.solar);
    if (at > ms + 200 * DAY) continue;
    const place = altAz(shower.ra, shower.dec, lastDeg(at, lon), lat);
    out.push({ ...shower, at, radiantAlt: place[0] });
  }
  return out.filter(s => s.at >= ms - 6 * 3600000).sort((a, b) => a.at - b.at).slice(0, 4);
}

function indexLines(lines) {
  const map = new Map();
  const obj = (lines && lines.lines) || lines || {};
  for (const [abbr, segs] of Object.entries(obj)) {
    for (const seg of segs || []) for (const hr of seg || []) if (!map.has(hr)) map.set(hr, abbr);
  }
  return map;
}

function gcPlace(S) {
  const [ra0, dec0] = galToEq(0, 0);
  const [ra, dec] = S.P ? toDate(ra0, dec0, S.P.jd, S.P) : [ra0, dec0];
  const [alt, az] = altAz(ra, dec, S.lst, S.lat);
  const ahead = norm(ra - S.lst);
  const transit = S.ms + (ahead / SIDEREAL) * DAY;
  return { ra, dec, alt, az, transit };
}

function darkness(S) {
  const tw = S.day && S.day.twilight && S.day.twilight[-18];
  if (!tw) return null;
  // dayOf records this morning's ascent and this evening's descent. The dark
  // interval is evening dusk through the next morning's dawn, not the daytime gap.
  if (tw.dusk == null && tw.dawn == null) {
    if (S.now && S.now.sun && S.now.sun.alt < -18 && S.day.t0 != null && S.day.t1 != null) return [S.day.t0, S.day.t1];
    return null;
  }
  if (tw.dusk == null) return null;
  let dawn = tw.dawn;
  if (!(dawn > tw.dusk)) dawn = dayOf(tw.dusk + 6 * 3600000, S.lat, S.lon)?.twilight?.[-18]?.dawn ?? null;
  if (!(dawn > tw.dusk)) return null;
  return [tw.dusk, dawn];
}

function sampleMoonless(S, dark) {
  if (!dark) return { moonless: null, best: null, milky: null, peakAt: null, moonUpShare: null };
  const { lat, lon } = S;
  const step = 15 * 60000;
  let moonUp = 0, total = 0, bestStart = null, run = null, darkStart = null, milkyStart = null;
  const moonless = [], milky = [];
  let quiet = null, quietL = Infinity;
  const gc0 = gcPlace(S);
  for (let t = dark[0]; t <= dark[1]; t += step) {
    total++;
    const moon = bodyAt('moon', t, lat, lon);
    const up = moon.alt > 0;
    if (up) moonUp++;
    if (!up && run == null) run = t;
    if ((up || t + step > dark[1]) && run != null) {
      moonless.push([run, up ? t : dark[1]]);
      run = null;
    }
    const lst = norm(S.lst + (t - S.ms) / DAY * SIDEREAL);
    const [alt] = altAz(gc0.ra, gc0.dec, lst, lat);
    const gcUp = alt > 12 && !up;
    if (gcUp && milkyStart == null) milkyStart = t;
    if ((!gcUp || t + step > dark[1]) && milkyStart != null) {
      milky.push([milkyStart, gcUp ? dark[1] : t]);
      milkyStart = null;
    }
    const sun = bodyAt('sun', t, lat, lon);
    const L = skyBrightness(sun, moon).zenithLuminance;
    if (L < quietL) { quietL = L; quiet = t; }
    void darkStart;
  }
  const longest = spans => spans.reduce((a, s) => (!a || s[1] - s[0] > a[1] - a[0] ? s : a), null);
  return {
    moonless: longest(moonless),
    best: longest(moonless) || dark,
    milky: longest(milky),
    peakAt: quiet,
    moonUpShare: total ? moonUp / total : null
  };
}

function starCountAt(S, ms) {
  const lst = norm(S.lst + (ms - S.ms) / DAY * SIDEREAL);
  const sun = bodyAt('sun', ms, S.lat, S.lon);
  const moon = bodyAt('moon', ms, S.lat, S.lon);
  const model = skyBrightness(sun, moon);
  let n = 0, brightest = null;
  for (const s of S.stars) {
    const [alt, az] = altAz(s.ra, s.dec, lst, S.lat);
    if (alt <= 0) continue;
    if (model.visibility(s.v, alt, az) < 0.5) continue;
    n++;
    if (!brightest || s.v < brightest.v) brightest = s;
  }
  return { n, limit: model.zenithLimit, brightest };
}

export function celestialReport(S, options = {}) {
  if (!S || !kernelReady()) return null;
  const key = [new Date(S.ms).toDateString(), S.lat.toFixed(3), S.lon.toFixed(3), S.stars.length].join('|');
  return remember(key, () => build(S, options));
}

function build(S, options) {
  const { lat, lon, ms } = S;
  const lines = indexLines(options.lines);
  const eps = S.P ? S.P.eps : 23.4392911;
  const sunL = eclipticLongitude(S.now.sun, eps);
  const moonL = eclipticLongitude(S.now.moon, eps);
  const targets = { 'equinox-mar': 0, 'solstice-jun': 90, 'equinox-sep': 180, 'solstice-dec': 270 };
  const nextKind = nextSeasonKind(sunL);
  const nextAt = nextSolarLongitude(ms, lat, lon, targets[nextKind]);
  const decNow = S.now.sun.dec;
  const decThen = bodyAt('sun', ms - 4 * DAY, lat, lon).dec;
  const trend = Math.abs(decNow - decThen) < 0.08 ? 'turning' : decNow > decThen ? 'north' : 'south';
  const range = moonRange(ms, lat, lon);
  const later = bodyAt('moon', ms + 12 * 3600000, lat, lon).distKm;
  const planets = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].map(name => ({ name, ...S.now[name], see: planetVisibility(S, S.now[name]) }));
  const above = planets.filter(p => p.alt > 0);
  const observable = above.filter(p => p.see >= 0.5);
  const brightest = observable.slice().sort((a, b) => a.mag - b.mag)[0] || null;
  const events = planetEvents(ms, lat, lon);
  let aboveStars = 0, observableStars = 0, brightStar = null, zenith = null;
  for (const s of S.stars) {
    if (s.alt > 0) {
      aboveStars++;
      if (!zenith || s.alt > zenith.alt) zenith = s;
      if (S.bright && S.bright.visibility(s.v, s.alt, s.az) >= 0.5) {
        observableStars++;
        if (!brightStar || s.v < brightStar.v) brightStar = s;
      }
    }
  }
  const groups = new Map();
  for (const s of S.stars) {
    const abbr = lines.get(s.hr);
    if (!abbr) continue;
    let g = groups.get(abbr);
    if (!g) groups.set(abbr, g = { abbr, above: 0, below: 0, maxAlt: -99, brightest: null });
    if (s.alt > 0) g.above++; else g.below++;
    if (s.alt > g.maxAlt) g.maxAlt = s.alt;
    if (s.alt > 0 && (!g.brightest || s.v < g.brightest.v)) g.brightest = s;
  }
  const list = [...groups.values()];
  const risen = list.filter(g => g.above > 0 && g.below === 0);
  const up = list.filter(g => g.above > 0);
  const zenithCon = zenith && lines.get(zenith.hr) || null;
  const prominent = list.filter(g => g.brightest).sort((a, b) => a.brightest.v - b.brightest.v)[0] || null;
  const rising = list.filter(g => g.maxAlt <= 0).sort((a, b) => b.maxAlt - a.maxAlt)[0]
    || list.filter(g => g.below > 0).sort((a, b) => b.maxAlt - a.maxAlt)[0]
    || null;
  const gc = gcPlace(S);
  const dark = darkness(S);
  const night = sampleMoonless(S, dark);
  const peak = night.peakAt ? starCountAt(S, night.peakAt) : { n: observableStars, limit: S.limMag, brightest: brightStar };
  let visibility = 'none';
  if (gc.alt > 20 && S.now.sun.alt < -18 && S.now.moon.alt <= 0) visibility = 'good';
  else if (gc.alt > 8 && S.now.sun.alt < -12) visibility = S.now.moon.alt > 10 && (S.now.moon.illum || 0) > 0.45 ? 'poor' : 'fair';
  else if (gc.alt > 0 && S.now.sun.alt < -6) visibility = 'poor';
  const quarters = moonQuarters(ms, lat, lon, S.moon);
  const showers = nextShowers(ms, lat, lon);
  const approaches = closeEncounters(ms, lat, lon);
  const eclipse = options.eclipse || null;
  const upcoming = [
    ...quarters.map(q => ({ at: q.at, kind: q.kind })),
    ...showers.map(s => ({ at: s.at, kind: 'shower', id: s.id, en: s.en, bn: s.bn, radiantAlt: s.radiantAlt })),
    ...approaches.map(a => ({ at: a.at, kind: 'approach', body: a.body, sep: a.sep })),
    ...(eclipse ? [{ at: +eclipse.peak, kind: eclipse.kind === 'solar' ? 'solar-eclipse' : 'lunar-eclipse', covered: eclipse.covered }] : [])
  ].filter(e => Number.isFinite(+e.at)).sort((a, b) => a.at - b.at);
  const nextTw = nextTwilight(S);
  return {
    sun: { constellation: eclipticConstellation(sunL), longitude: sunL, nextSeason: { kind: nextKind, at: nextAt }, declination: decNow, trend },
    moon: { constellation: eclipticConstellation(moonL), longitude: moonL, perigee: range.perigee, apogee: range.apogee, conjunction: S.moon.nextNew, motion: later > S.now.moon.distKm ? 'receding' : 'approaching' },
    planets: { above, observable, brightest, conjunction: events.conjunction, opposition: events.opposition },
    stars: { above: aboveStars, observable: observableStars, brightest: brightStar, limit: S.limMag, zenith },
    constellations: { above: up.length, risen: risen.length, zenith: zenithCon, nextRising: rising && rising.abbr, prominent: prominent && prominent.abbr, basis: 'stick-figure' },
    milkyway: { gcAlt: gc.alt, gcAz: gc.az, transit: gc.transit, best: night.milky, visibility },
    tonight: {
      dark, best: night.best, moonless: night.moonless, milky: night.milky,
      peakStars: peak.n, peakLimit: peak.limit, moonUpShare: night.moonUpShare, next: nextTw,
      polar: !dark
    },
    upcoming
  };
}

function moonQuarters(ms, lat, lon, moon) {
  const anchors = [
    { kind: 'new-moon', at: moon.nextNew },
    { kind: 'first-quarter', at: moon.newMoon + 7.382647 * DAY },
    { kind: 'full-moon', at: moon.newMoon + 14.765294 * DAY },
    { kind: 'last-quarter', at: moon.newMoon + 22.147941 * DAY }
  ];
  return anchors.map(item => {
    let at = item.at < ms - DAY ? item.at + 29.530588 * DAY : item.at;
    const want = item.kind === 'new-moon' ? 0 : item.kind === 'full-moon' ? 180 : item.kind === 'first-quarter' ? 90 : 270;
    for (let i = 0; i < 8; i++) {
      const sun = bodyAt('sun', at, lat, lon), m = bodyAt('moon', at, lat, lon);
      const elong = norm(eclipticLongitude(m) - eclipticLongitude(sun));
      const err = ((want - elong + 540) % 360) - 180;
      at += err / 360 * 29.530588 * DAY;
    }
    return { kind: item.kind, at };
  }).filter(item => item.at >= ms - 6 * 3600000).sort((a, b) => a.at - b.at);
}

function nextTwilight(S) {
  const order = [[-18, 'astronomical'], [-12, 'nautical'], [-6, 'civil'], [-0.833, 'horizon']];
  let best = null;
  const sunAlt = t => bodyAt('sun', t, S.lat, S.lon).alt;
  for (const [thr, kind] of order) {
    const now = S.now.sun.alt;
    const rising = now < thr;
    let lo = S.ms, hi = S.ms + 20 * 3600000, a0 = sunAlt(lo) - thr;
    if ((sunAlt(hi) - thr > 0) === (a0 > 0)) continue;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if ((sunAlt(mid) - thr > 0) === (a0 > 0)) lo = mid; else hi = mid;
    }
    const at = (lo + hi) / 2;
    if (!best || at < best.at) best = { at, kind, rising };
  }
  return best;
}

export { SHOWERS };
