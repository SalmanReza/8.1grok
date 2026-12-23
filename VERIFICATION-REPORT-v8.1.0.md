# Verification report — Prayer Times v8.1.0

Date: 23 December 2026. Workspace Node 22.24.0. The package still declares Node `24.x` for the Windows build. No Windows 10 or Windows 11 machine, no WebView2, and no physical display were available.

## Automated tests

Command: `npm test` (`node --test --test-concurrency=1 tests/*.test.js`).

| Run | Tests | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| After the season, date and night-length corrections | 659 | 606 | 0 | 53 |

The 53 skips are existing interactive or animation cases. They were not newly skipped to hide a failure.

`node --check` passed for `src/app.js` and `src/celestial-brief.js`. `npm run web:build` (Vite 6.4.6) completed. Tauri/NSIS was not built here.

The v8.1 checks cover the IAU boundary longitudes (including the exact published values, which `norm()` can nudge by a few ulps), tooltip timing, the nail colour on every theme, a 100-year packed history, removal of the settings sidebar, and the next season after each ecliptic quadrant.

Two older strings were retargeted because the feature they named was removed on purpose: “Turn on Rotate, then drag” and “Mirror left to right”. The assertions now use the live Rotate and Flip labels. The `#C6FF00` needle assertion now requires that colour to be absent. The prohibition-arc colours stay.

## What was operated

Headless Chromium, Dhaka (23.8103° N, 90.4125° E), Obsidian theme, with the clock moved to 08:05 and 10:20 Asia/Dhaka and also at the workspace clock.

- Home showed Ishraq as the live morning event at 08:05 and opened an Ishraq page. At 10:20 the same card opened Duha.
- The nail in the live SVG was fill `#102033`, edge `#F7F4EE`, on the original path. A close crop shows a dark nail, not a fluorescent one.
- Prayer History was opened in month, day, week, year and all-records.
- Settings had no `#preferencesIndex`. The twelve section titles match the directive, in English. Bangla translations exist for those titles.
- The celestial card named Sagittarius, the March equinox in 88 days, declination −23.4°, a Taurus Moon, a dated apogee and conjunction, Venus as the brightest observable planet while the Sun was up, 4,393 stars above the horizon and 0 estimated observable stars in daylight (limiting magnitude −3.8).
- Tonight’s Sky, after the dusk/dawn correction: astronomical darkness 18:38:18 to 05:17 the next morning, 10.6 h, moon up for the whole window, peak 148 stars. The Milky Way interval is blank because the galactic centre does not climb above the viewing cut.
- Upcoming events included the Ursids, full moon on 24 December, a Jupiter approach on 27 December, last quarter on 31 December and the Quadrantids on 4 January.

## Display

No horizontal overflow at 800×600, 1024×768, 1280×720, 1366×768, 1920×1080 and 2560×1440 in headless Chromium at scale 1. The other resolutions in the directive, and scales 125–250%, were not re-run as a matrix. This is not a Windows sharpness test.

## Backups and history

The century fixture packs the existing record store and is smaller than the raw JSON. Summaries read that store. They do not create a second history.

## Performance

The full suite finished in about 142 seconds. The celestial brief is cached per local date and coordinates. The eclipse search still walks about two years in short slices so the page does not freeze. Year view and all-records walk stored days only.

## Not verified here

- Windows tray, notifications, autostart and the NSIS installer.
- A second, independent ephemeris.
- Full Delporte constellation polygons.
- Every theme clicked by hand. The nail colour was checked in code for all 20 themes.
- Every font, at every scale, on a physical monitor.
