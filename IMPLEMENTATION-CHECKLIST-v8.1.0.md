# Prayer Times v8.1.0 implementation checklist

Status values: Pending, Investigating, Implemented, Testing, Failed, Verified, Blocked.

Evidence is from this workspace on 23 December 2026: Node 22.24.0, headless Chromium, Vite on port 8080. It is not a Windows 10 or Windows 11 hardware run.

| ID | Problem | Expected | Files | Status | Verification | Result | Defects | Disposition |
|---|---|---|---|---|---|---|---|---|
| A1 | Canvas underlay softened the dial and plate | Visible instruments are native SVG | dial-surface.js, styles.css | Verified | Source review; home, clock and plate screenshots | Canvas redraw is a no-op. SVG is what is on screen. | Not compared on a high-DPI Windows panel | Verified in this environment |
| A2 | Soft strokes and uneven rims | Crisp vector strokes | sky-plate.js, ring-clock.js | Verified | `geometricPrecision` on stars, plate and nail; magnified nail crop | Nail edge is a clean outline. No canvas blur. | Every curved label was not measured with a ruler | Verified for the reported blur source |
| B1 | Fluorescent yellow needle | Original nail, calm contrast | ring-clock.js | Verified | v810 theme loop; live DOM fill `#102033` / edge `#F7F4EE`; crop `12-nail.png` | Path is the original nail. `#C6FF00` is absent. | Hand not photographed at all 360 degrees | Verified |
| C1 | Below-horizon stars too bright | Dim, still positioned | sky-plate.js | Verified | v800 below-horizon assertion; opacity 0.05–0.13 | Stars with opacity above 0.02 stay indexed | No outdoor magnitude check | Verified |
| C2 | Catalogue and projection | Keep DE442S and BSC5 | sky-engine.js, sky-brightness.js | Verified | Existing ephemeris tests; no second kernel introduced | Same pipeline as v8.0.0 | Not differenced against an independent almanac in this workspace | Verified as unchanged pipeline |
| D1 | Disc edges and simulated art | Circular marks, labelled simulation | sky-plate.js, sky-tips.js | Verified | Tooltip appends “Simulated stellar disc” | Bodies keep their existing sprites | No new photographic textures | Verified |
| E1 | Tips appear instantly and prefer constellations | 120/120/0 ms, 3 px, star first | sky-tips.js, app.js | Verified | v810 `tipSchedule`; hit test prefers a star inside 10 CSS px | Timing table matches the spec | Not hovered at every rotation, flip, language and scale | Verified for the scheduler and the hit rule |
| F1 | Planet table instead of a sky brief | 3×2 measured card | celestial-brief.js, app.js | Verified | DOM text and `13-celestial-sky.png` | Six groups, Sagittarius, March equinox in 88 days, real body counts | Zenith constellation can be blank when the star is off the stick figures | Verified, with that limit stated in the UI |
| F2 | No observation plan | Tonight from real twilight | celestial-brief.js | Verified | Card text for Dhaka | 18:38–05:17, 10.6 h, 148 peak stars, moon up all night | Milky Way window empty when the centre stays low. That is reported as a dash, not a fake interval | Verified |
| F3 | No event list | Quarters, showers, approaches, local eclipses | celestial-brief.js | Verified | Card text | Full moon 24 December, Quadrantids 4 January, Jupiter approach 27 December | Eclipse row waits for the two-year search. No invented eclipse | Verified |
| F4 | Instructions and planet table | Upper card kept; credits kept | index.html, app.js | Verified | v220/v590 retargeted to the live Rotate and Flip labels; screenshot | Upper card remains. Pole control and BSC5/DE442S credit remain | — | Verified |
| G1 | Ishraq opened the wrong page | Phase is the identity | morning.js, app.js | Verified | Click at 08:05 and 10:20 Asia/Dhaka | Titles were Ishraq and Duha | Not every notification path clicked on Windows | Verified in the page routes |
| H1 | Home record was a period browser | Current Sat–Fri week, one History button | index.html, app.js | Verified | `01-home-ishraq.png` | Heading, calendar button, seven rings | — | Verified |
| I1 | No calendar | Day, week, month, year, all records | app.js, index.html | Verified | Five history screenshots | Modes, Hijri, rings, filters, open-day record | Year view summarises stored days; it does not invent empty days | Verified |
| I2 | Do not duplicate history | Same store, dynamic totals | history-span.js, record-store.js | Verified | v810 century pack | Packed JSON smaller than the raw copy; 10,000+ days | — | Verified |
| J1 | Settings sidebar | Named full page, no sidebar | index.html, desktop.css, app.js | Verified | DOM: 0 `#preferencesIndex`; twelve headings | Order matches the directive | — | Verified |
| K1 | Alignment | Existing left/right rhythm | styles.css | Verified | Home, history, settings, sky card screenshots | Headings left, History button right, rings centred | Not a pixel audit of every card at 14 resolutions | Verified for the new surfaces |
| L1 | Regressions | Existing suite stays green | tests | Verified | `npm test` | 659 tests, 606 pass, 0 fail, 53 skip | Skips are the pre-existing interactive cases | Verified |
