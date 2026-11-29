# v89 fresh-route parking baseline on Mac

This measures the current full production build on the documented fresh route to Parkir Karyawan. The older `artifacts/v89` recordings used a 360 × 740 viewport, camera resets and 45 animation callbacks. Their measurements represent a different procedure.

## Reproduce

Run from the checkout with its installed dependencies.

```sh
node scripts/benchmark-parking.mjs artifacts/v89/fresh-parking-repeat 2
```

Choose a new output directory under an existing parent directory. The command makes one Vite production build in a temporary directory, serves it over loopback, and starts a new Electron process and browser profile for each sequential run. The production service worker finishes activating before Start. The receipt includes the offline build ID, exact bundle names, host and browser information, OS load averages, per-request records, and raw timing samples.

Home starts with the default Medium graphics setting. Before walking, the benchmark selects Low, turns off adaptive resolution in Settings, and verifies standard effects with the battery-saver frame cap off. The viewport is 1080 × 720 CSS pixels at DPR 1 with a 1080 × 720 WebGL buffer. It uses the Indonesian full-game Home at a fixed challenge seed. WASD, `E`, `M`, browser-emulated touch aiming, and the usual Start and Settings controls take the player through the South Atrium Passage, the Atrium and Night Reception. The player reads the attendance book, marks Parking on the map, opens the parking door and enters on foot. The observer reads the rendered camera position to pace key holds. The game uses its real clock and handles all movement. The same shift must save a successful Pocong photo after the measurements.

## Measurement windows

| Metric | Definition |
| --- | --- |
| First Home page load | Navigation through the first `requestAnimationFrame` callback with the enabled Start button visible and the boot screen removed. `homeForeground` counts completed same-origin Navigation and Resource Timing rows through that callback. `homeInitiatedByReady` includes requests that started by the callback and completed by the Home measurement cutoff. Encoded body bytes exclude headers. `transferBytes` is the browser’s Resource Timing value, which can reflect browser cache or service-worker handling. |
| Home HTTP, including the worker | `homeHTTP.atReady` and `homeHTTP.settled` count completed HTTP responses and encoded body bytes at the loopback preview server. The second cutoff occurs after the first observed active service-worker controller and a 500 ms Home settle. These totals include the worker script, pre-cache requests, and browser requests where applicable. They exclude headers and framing and already include page traffic served by the host. The receipt labels response encoding per request. |
| First parking appearance | Two anchors distinguish the first Three mesh submission of the production Pocong GLB near the parking doorway, while aligned and looking toward Parking, from the first line-of-sight sighting recorded by the game’s notebook. A renderer submission alone can be occluded by level geometry. The notebook scans periodically, so its date is an in-game confirmation rather than the exact first displayed pixel. `parkingAssets` and `parkingHTTP` record the earlier lazy module and model fetches. |
| Map reopened | The trusted `M` keydown after arriving in Parking. Maps had already opened along the route. The reported input-to-map time ends at the first animation callback that observes the Parking location label visible. |
| Frame timing | Each anchor has a 1,000 ms pre-window and a 2,000 ms post-window. An interval is assigned by its later timestamp. `rafIntervals` measures consecutive observer callback entry times. `drawIntervals` measures consecutive completed Three scene render calls to the WebGL default target. `drawCpu` measures elapsed main-thread time between the scene callbacks for each render. The receipt includes count, nearest-rank p50 and p95, maximum, and intervals above 1,000/30 ms. Draws measure CPU submissions, without a GPU completion fence or display presentation timestamp. |

The browser window was shown, and audio output was muted in Electron. The first run’s screenshots were taken outside the timed windows. The runs share the host’s existing macOS file and driver caches. The receipt records host load averages as context for background activity. These are desktop measurements.

## Recorded runs

The build ID is `5d0073eb588c`. Both runs used a Mac16,10 with Apple M4, AC power, macOS 27.3, Electron 45.3.2 with Chromium 156.0.8078.100, and hardware WebGL 2 through ANGLE Metal on a 60 Hz display.

| Metric | Run 1 | Run 2 |
| --- | ---: | ---: |
| First visible Start | 1,092.0 ms | 1,092.1 ms |
| Page responses completed by Start | 5 | 5 |
| Encoded page body at that cutoff | 1,195,441 B | 1,195,441 B |
| Browser-reported page transfer at that cutoff | 1,196,941 B | 1,196,941 B |
| Loopback responses at Start, including worker activity | 25 | 25 |
| Loopback responses once Home settled | 30 | 30 |
| Loopback body bytes once Home settled | 3,249,896 B | 3,249,896 B |
| Draw interval p95, 2 s after first GLB submission | 18.5 ms | 18.8 ms |
| Draw interval p95, 2 s after first notebook sighting | 18.5 ms | 18.9 ms |
| Draw interval p95, 2 s after map input | 19.0 ms | 18.4 ms |
| Map input to observed visible location label | 16.4 ms | 20.9 ms |

Both runs observed five late font responses with HTTP 304 status. Each run transferred a 203,228-byte GLB over loopback about 4.13 seconds before the first measured mesh submission. The first in-game sighting followed the mesh submission by 511 ms and 462 ms respectively. Draw and rAF sample counts matched in every measured segment. The largest observed draw gap was 29.1 ms in the second run’s post-submission window.

## Evidence files in `artifacts/v89/fresh-parking-baseline`

- `receipt.json` contains the two runs and their raw samples.
- `01-parking-after-first-sighting.png` shows the encounter at the measured route’s viewpoint after its timing window.
- `02-map-reopened.png` shows the map identifying the player in Parkir Karyawan after the reopen window.
- `03-pocong-compact-panel.png` shows the same viewpoint with the compact panel selected after measurement.
