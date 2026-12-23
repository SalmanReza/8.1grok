import test from 'node:test';
import assert from 'node:assert/strict';
import { eclipticConstellation, nextSeasonKind } from '../src/celestial-brief.js';
import { TIP_TIMING, tipSchedule } from '../src/sky-tips.js';
import { handMarkup, needleColours } from '../src/ring-clock.js';
import { palette, APP_THEMES } from '../src/plate-theme.js';
import { summariseKeys } from '../src/history-span.js';
import { packRecords } from '../src/record-store.js';
import { readText } from './helpers/read-text.js';

test('ecliptic constellation follows the IAU boundary longitudes', () => {
  assert.equal(eclipticConstellation(0), 'Psc');
  assert.equal(eclipticConstellation(28.68), 'Ari');
  assert.equal(eclipticConstellation(90), 'Tau');
  assert.equal(eclipticConstellation(90.13), 'Gem');
  assert.equal(eclipticConstellation(138.03), 'Leo');
  assert.equal(eclipticConstellation(247.63), 'Oph');
  assert.equal(eclipticConstellation(351.65), 'Psc');
  assert.equal(nextSeasonKind(10), 'solstice-jun');
  assert.equal(nextSeasonKind(100), 'equinox-sep');
  assert.equal(nextSeasonKind(200), 'solstice-dec');
  assert.equal(nextSeasonKind(280), 'equinox-mar');
});

test('tooltip waits 120 ms to appear or switch and dismisses immediately', () => {
  assert.deepEqual(TIP_TIMING, { appear: 120, switch: 120, dismiss: 0, slop: 3 });
  assert.equal(tipSchedule({ visible: false, key: '', x: 0, y: 0 }, null).action, 'hide');
  const wait = tipSchedule({ visible: false, key: '', pending: '', x: 0, y: 0 }, { key: 'star:1', x: 4, y: 4 });
  assert.equal(wait.action, 'wait');
  assert.equal(wait.delay, 120);
  const keep = tipSchedule({ visible: true, key: 'star:1', x: 10, y: 10 }, { key: 'star:1', x: 12, y: 11 });
  assert.equal(keep.action, 'keep');
  const move = tipSchedule({ visible: true, key: 'star:1', x: 10, y: 10 }, { key: 'star:1', x: 20, y: 10 });
  assert.equal(move.action, 'move');
  const switched = tipSchedule({ visible: true, key: 'star:1', x: 10, y: 10 }, { key: 'con:Ori', x: 11, y: 10 });
  assert.equal(switched.delay, 120);
});

test('the nail is not fluorescent on any theme face', () => {
  for (const theme of APP_THEMES) {
    const tone = needleColours(palette(theme, 0));
    assert.notEqual(tone.fill.toUpperCase(), '#C6FF00');
    assert.notEqual(tone.edge.toUpperCase(), '#C6FF00');
    assert.match(handMarkup(0, palette(theme, 0)), new RegExp(tone.fill, 'i'));
  }
});

test('a century of records is summarised from the existing store', () => {
  const history = {};
  for (let i = 0; i < 365 * 100; i += 3) {
    const date = new Date(Date.UTC(1926, 0, 1 + i));
    const key = date.toISOString().slice(0, 10);
    history[key] = { fard: { fajr: true, dhuhr: i % 2 === 0 }, voluntary: {}, rakahs: { fajr: 2 } };
  }
  const packed = packRecords(history);
  const loose = JSON.stringify(history).length;
  const tight = JSON.stringify(packed).length;
  assert.ok(tight < loose, 'packed history is smaller than a raw copy');
  const keys = Object.keys(packed.archive.days);
  assert.ok(keys.length > 10000);
  const sample = summariseKeys(history, keys.slice(0, 50), { fard: true, sunnah: false, nafl: false, voluntary: false });
  assert.equal(sample.days, 50);
  assert.ok(sample.fard >= 50 && sample.fard <= 100);
  assert.equal(sample.voluntary, 0);
  assert.equal(sample.rakahs, 100);
});

test('v8.1 pages remove the settings sidebar and the planet table', () => {
  const html = readText('../index.html', import.meta.url);
  const app = readText('../src/app.js', import.meta.url);
  assert.equal(html.includes('preferencesIndex'), false);
  assert.match(html, /Language and fonts/);
  assert.match(html, /Sound and completion feedback/);
  assert.match(html, /id="historyView"/);
  assert.match(app, /function paintHistoryPage\(/);
  assert.doesNotMatch(app, /function renderHistory\(/);
  assert.match(app, /stick-figure catalogue/);
});
