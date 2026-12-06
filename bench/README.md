# TimeChart engine benchmark

Picks the engine behind `TimeChart`: uPlot (the default), webgl-plot (lines on the GPU) or a
minimal renderer in Go compiled to WebAssembly. One chart, three datasets, the same scripted
pan and zoom, in a real GPU-backed Chrome.

## Rerun

Needs Go (`go version`), Google Chrome, and the repo's dependencies (`pnpm install`).

```sh
node bench/run.ts        # 5 runs; `node bench/run.ts 1` for a quick look
BENCH_DPR=1 node bench/run.ts   # a non-Retina screen
```

It builds `bench/go/main.wasm` (`bench/go/build.sh`), builds the harness and each engine on its
own with Vite into `node_modules/.bench/`, opens a headed Chrome (a window appears; leave it be
until the run ends) and writes:

- `bench/results/<date>.json`: the machine, Chrome, the WebGL renderer string, bundle sizes,
  the medians, and every run's raw numbers (each of the 120 frames).
- `bench/results/<date>.md`: the medians as a table.
- `bench/results/raw/<engine>-<data>.png` (git-ignored): what each engine drew, to check by eye.

## What is measured

- **Datasets**: `loss-8x250k` (8 synthetic loss curves of 250,000 steps, seeded), `loss-8x10k`,
  and `slurm-utilization` (canopy's `fixtures/long/slurm.json`: GPUs allocated per class, 2 x 120
  points). The y range is fixed, so no engine rescales y while panning.
- **First draw**: `performance.now()` before handing the data to the engine, and again in the
  first `requestAnimationFrame` after it. Loading the engine (for Go, fetching and instantiating
  the .wasm) is timed apart as `prepareMs`.
- **Pan and zoom**: 120 steps, one per frame: 40 zooming in to 2% of the range, 40 panning, 40
  zooming back out. Three readings per step:
  - _Frame_: time between successive `requestAnimationFrame`s, with Chrome's frame cap and vsync
    off, so it is the frame's cost rather than the display's refresh.
  - _Work_: script time of the step (the call plus its microtasks).
  - _GPU-fenced_: in a second pass, the step plus a fence that waits for the GPU to finish the
    chart (the canvas copied into another WebGL context's texture and one pixel read back). The
    fence alone costs about 1.2 ms (_Fence alone_ column); subtract it. Frame and work miss GPU
    work done after the script returns, which is where webgl-plot does all of its.
  - p50 and p95 per run; the table shows the median of the 5 runs.
- **Bundle**: each engine's module built alone by Vite (library, adapter, CSS; for Go the
  `wasm_exec.js` glue and the .wasm), gzip -9 and brotli 11.
- **Chart**: 1200 x 400 CSS px, at device pixel ratio 2 by default.

## How the engines are set up (`engines/`)

- **uPlot**: axes, legend, cursor and point markers off, so it draws only lines. Decimates to
  min/max per pixel column and redraws on the CPU into a 2D canvas.
- **webgl-plot**: the thin-line plotter. Every point is uploaded to the GPU once; pan and zoom
  change two uniforms. Draws every vertex every frame (no decimation) as 1-device-pixel lines,
  and has no axes, ticks, cursor or time scale: a TimeChart would build those itself.
- **Go** (`go/main.go`): keeps the data in Go memory, decimates to min/max per pixel column,
  rasterises into an RGBA buffer and puts it on a 2D canvas with one `putImageData` per frame.
  No antialiasing. Standard Go (`-ldflags='-s -w'`); TinyGo would be smaller but was not tried.
