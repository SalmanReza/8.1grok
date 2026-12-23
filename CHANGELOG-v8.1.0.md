# Prayer Times Desktop v8.1.0 — 23 December 2026

This release keeps the v8.0.0 prayer calculation, record schema, language system, themes, backups and notification behaviour. It changes the instrument drawing, the clock needle, the expanded astrolabe’s lower cards, Ishraq and Duha routing, the home Prayer Record, Prayer History and Settings.

## Rendering

- The dial and the sky plate stay native SVG. `dial-surface.js` no longer paints a supersampled canvas over them, which was the source of the soft, pixelated rims.
- Circles, star dots and the nail use `shape-rendering: geometricPrecision`.

## Clock needle

- The hand is the original nail path (point, shoulders, narrow shaft, rounded butt), from y=47 to y=154 in the 1000-unit clock.
- The fill is ivory or charcoal, chosen for contrast against the face. `#C6FF00` is not used.
- The three prohibition colours on the prayer ring (`#00E5B0`, `#ED45D3`, `#FF3547`) are unchanged. They were never the needle.

## Sky

- Below-horizon stars stay on the chart at their calculated places. They are drawn smaller, in `#7d90a3`, at about 5–13% opacity. Below-horizon constellation lines are at 6% opacity.
- Below-horizon planets stay addressable and are dimmer than planets above the horizon.
- Star and planet discs that are painted by the app, rather than photographed, are labelled “Simulated stellar disc” in the tooltip.
- Catalogue, sidereal time, projection, extinction (k = 0.20) and naked-eye limiting magnitude are still the v8 DE442S and Yale BSC5 pipeline. Star counts are not adjusted for appearance.

## Expanded astrolabe

The upper Sun–plate–Moon card is unchanged. The three lower cards are replaced.

- **The Celestial Sky** is one full-width card with six measured groups: Sun, Moon, Planets, Stars, Constellations, Milky Way. The polar-chart control and the BSC5 / DE442S credit stay on that card.
- **Tonight’s Sky** uses the local −18° solar crossings. The dark interval is this evening’s dusk through the next morning’s dawn. Dhaka on 23 December 2026 is about 10.6 hours, not “no astronomical night”.
- **Upcoming Celestial Events** lists the next lunar quarters, meteor peaks at the published solar longitudes (Quadrantids, Lyrids, Eta Aquariids, Perseids, Orionids, Leonids, Geminids, Ursids), close Moon–planet approaches under 3°, and a local eclipse when the two-year on-device search finds one.
- The planet statistics table and the rotate/flip instruction card are removed. Rotate and Flip themselves remain.

### Substitutions (not presented as full IAU measurements)

- Ecliptic constellation names use the published boundary longitudes (Aries 28.68° through Pisces 351.65°). The app does not ship Delporte’s RA/Dec polygons.
- Other constellation counts, the zenith constellation and the next rising figure use the stick-figure catalogue. A star that is not on a stick figure is not assigned a constellation, so the zenith line can honestly be blank.
- The next equinox or solstice is the next of 0°, 90°, 180° and 270° of ecliptic longitude ahead of the Sun. On 23 December 2026 that is the March equinox, about 88 days ahead.
- Perigee and apogee are the distance extrema of DE442S over the next 32 days, refined locally. Planetary conjunctions and oppositions are elongations from the same kernel, not a printed almanac.
- Lunar quarters start from the kernel’s new-moon instant and are pulled onto 0°, 90°, 180° and 270° elongation.
- A future event shows its date and clock time. An event on the current local day shows the clock time only.
- The eclipse row stays empty, or says the search is still running, until `nextEclipse` has walked about two years. It is not filled with a placeholder.

## Ishraq and Duha

One morning window is still stored as `duha`. The visible phase is Ishraq until the midpoint of sunrise and solar noon, then Duha. The phase is what the title, the information page, the countdown and the record use. Completing Ishraq early leaves Duha as the next morning event. A saved record keeps the phase that was stored, not whatever phase is current now.

The 4° start and the halfway point are scheduling conventions. They are not claimed as scriptural cutoffs.

## Prayer Record and Prayer History

- Home shows the current Saturday–Friday week only: the heading, one Prayer History button, one summary line, and seven progress rings. The period menu, the date picker and the old week navigation are gone.
- Prayer History is its own page with Day, Week, Month, Year and All records. Filters are Fard, Sunnah, Nafl and voluntary. Summaries are computed from the existing history. Nothing is copied into a second archive. Missing timestamps are left blank.

## Settings

The sidebar is removed. The page is one column, in this order: Location, Prayer calculation, Appearance, Language and fonts, Time adjustments, Windows and reminders, Sound and completion feedback, Reward messages, Prayer recovery, Backup and reset, Qur’an reading, Sources and licences. Theme mode, the smooth-transition switch and the font sample panels stay absent. Theme changes still animate unless the system asks for reduced motion.

## Tooltips

Plate tips wait 120 ms to appear, 120 ms to switch target, and 0 ms to dismiss. Movement under 3 CSS pixels does not reset the wait. A star within 10 CSS pixels wins over the constellation underneath.

## Version

`8.1.0` is the package version, the lockfile version, the Tauri and Cargo package versions, the in-app label and the licence header. The Node engine remains `24.x`. Historical notes for v8.0.0 and earlier are unchanged.
