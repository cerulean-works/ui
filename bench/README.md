# TimeChart engine benchmark

Picked the engine behind `TimeChart` (uPlot, webgl-plot or a minimal renderer in Go compiled to
WebAssembly), and now measures `TimeChart` itself against them. One chart, three datasets, the
same scripted pan and zoom, every engine's lines at the same CSS width, in a real GPU-backed
Chrome.

## Rerun

Needs Go (`go version`), Google Chrome, and the repo's dependencies (`pnpm install`).

```sh
node bench/run.ts        # 5 runs; `node bench/run.ts 1` for a quick look
BENCH_DPR=1 node bench/run.ts   # a non-Retina screen
BENCH_ENGINES=uplot,webgl-thick,timechart BENCH_DATA=loss-8x250k,slurm-utilization BENCH_OUT=2026-12-07-fenced node bench/run.ts
```

`BENCH_ENGINES` and `BENCH_DATA` pick a subset; `BENCH_OUT` names the results files (default
the date), so a partial run never overwrites a full one. `BENCH_WIDTH` sets the line width in
CSS px (default 1.5).

It builds `bench/go/main.wasm` (`bench/go/build.sh`), builds the harness and each engine on its
own with Vite into `node_modules/.bench/`, opens a headed Chrome (a window appears; leave it be
until the run ends) and writes:

- `bench/results/<date>.json`: the machine, Chrome, the WebGL renderer string, bundle sizes,
  the medians, and every run's raw numbers (each of the 120 frames).
- `bench/results/<date>.md`: the medians as a table, with the least and greatest run.
- `bench/results/<date>/<engine>-loss-8x250k.png`: what each engine drew of the largest set,
  committed with the numbers to show the engines drew the same picture.
- `bench/results/raw/<engine>-<data>.png` (git-ignored): every set, to check by eye.

## What is measured

- **Datasets**: `loss-8x250k` (8 synthetic loss curves of 250,000 steps, seeded), `loss-8x10k`,
  and `slurm-utilization` (canopy's `fixtures/long/slurm.json`: GPUs allocated per class, 2 x 120
  points). The y range is fixed, so no engine rescales y while panning.
- **First draw**: `performance.now()` before handing the data to the engine, and again after the
  next `requestAnimationFrame` and the GPU fence (below), so at a painted frame: the GPU's upload
  and first draw count. Loading the engine (for Go, fetching and instantiating the .wasm) is
  timed apart as `prepareMs`. (Before 2026-12-07-matched it stopped at the rAF.)
- **Full upload**: from the same start until every copy of the data is on the GPU, fenced. For
  TimeChart, whose first view uploads only a thinned copy, the harness waits for its idle
  upload of the rest (the engine's `uploaded()`); for the others it is the first draw. Pan and
  zoom start after it. (Since 2026-12-07-fenced.)
- **Pan and zoom**: 120 steps, one per frame: 40 zooming in to 2% of the range, 40 panning, 40
  zooming back out. Every step is followed by the GPU fence (since 2026-12-07-fenced; before,
  WebGL engines could queue GPU work ahead of the frames and their frame times were
  script-side only). Readings per step:
  - _Frame_: time between successive `requestAnimationFrame`s, the step fenced, with Chrome's
    frame cap and vsync off, so it is the frame's cost rather than the display's refresh.
  - _Script_: script time of the step (the call plus its microtasks); step 0 and the max are
    reported, as that is where a deferred upload would land.
  - _GPU-fenced_: in a second pass after a warm-up fence, the step plus a fence that waits for
    the GPU to finish the chart (the canvas copied into another WebGL context's texture and
    one pixel read back). Read as is: the fence's own cost is in every engine's number, and
    nothing is subtracted (the JSON keeps `fenceMs`, the fence on an idle canvas, for reference
    only). The fence covers the chart's canvas only: TimeChart's SVG axes, grid and readout are
    not in it (their layout and paint recording are in Frame, on the main thread).
  - p50, p95 and max per run; the table shows the median of the 5 runs and, for some columns,
    the least and greatest.
- **Bundle**: each engine's module built alone by Vite (library, adapter, CSS; for Go the
  `wasm_exec.js` glue and the .wasm), gzip -9 and brotli 11. TimeChart's is its JS (the theme
  CSS is the app's); `timechart-own` leaves out what every @cerulean-works/ui component already
  brings (the Svelte runtime, clsx, tailwind-merge, tailwind-variants).
- **Chart**: 1200 x 400 CSS px, at device pixel ratio 2 by default, lines 1.5 CSS px.

## How the engines are set up (`engines/`)

- **uPlot** (`uplot`): axes, legend, cursor and point markers off, so it draws only lines.
  Decimates to min/max per pixel column and redraws on the CPU into a 2D canvas.
- **webgl-plot, thin** (`webgl`): the thin-line plotter. Every point is uploaded to the GPU once;
  pan and zoom change two uniforms. Draws every vertex every frame as GL lines, which ANGLE caps
  at 1 device pixel whatever the width asked: half a CSS pixel at DPR 2. Kept as a reference; it
  is not the same picture.
- **webgl-plot, thick** (`webgl-thick`): the thick-line plotter, triangle strips at the asked
  width, joins worked out on the CPU at upload.
- **TimeChart** (`timechart`): the library's component, mounted as an app mounts it (axes,
  grid and readout included) with y fixed. webgl-plot's thin lines drawn once per pen offset
  (five times at DPR 2) for the width; thinned M4 copies of a large series for wide views and
  the points in pieces of 4,096 when zoomed in, so a frame draws about what is in view. A large
  first view uploads only the coarsest copy; the rest goes up when the browser is idle. Its
  fence reads its canvas, the plot inside the axes.
- **Go** (`go/main.go`): keeps the data in Go memory, decimates to min/max per pixel column,
  rasterises into an RGBA buffer and puts it on a 2D canvas with one `putImageData` per frame.
  No antialiasing. Standard Go (`-ldflags='-s -w'`); TinyGo would be smaller but was not tried.
  Its lines are `round(dpr)` device pixels whatever the width asked; not rerun after 2026-12-07.
