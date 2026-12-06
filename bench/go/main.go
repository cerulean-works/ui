//go:build js && wasm

// A minimal line renderer for the TimeChart benchmark: data lives in Go memory, each frame is
// rasterised into an RGBA buffer (min/max per pixel column when points outnumber pixels,
// straight segments otherwise) and handed to a 2D canvas with one putImageData.
package main

import (
	"syscall/js"
	"unsafe"
)

// The light-mode series tokens, --series-1 to --series-8.
var colors = [][3]byte{
	{0x2a, 0x78, 0xd6}, {0xeb, 0x68, 0x34}, {0x1b, 0xaf, 0x7a}, {0xed, 0xa1, 0x00},
	{0xe8, 0x7b, 0xa4}, {0x00, 0x83, 0x00}, {0x4a, 0x3a, 0xa7}, {0xe3, 0x49, 0x48},
}

type chart struct {
	ctx, image, imagePixels js.Value
	w, h, thick             int
	pix                     []byte
	xs                      []float64
	ys                      [][]float32
	yMin, yMax              float64
}

var c chart

// load(canvas, xBytes, ysBytes, series, yMin, yMax, thickness) copies the data into Go memory.
func load(_ js.Value, a []js.Value) any {
	canvas := a[0]
	n := a[1].Get("byteLength").Int() / 8
	series := a[3].Int()
	c.xs = make([]float64, n)
	js.CopyBytesToGo(unsafe.Slice((*byte)(unsafe.Pointer(&c.xs[0])), n*8), a[1])
	all := make([]float32, n*series)
	js.CopyBytesToGo(unsafe.Slice((*byte)(unsafe.Pointer(&all[0])), n*series*4), a[2])
	c.ys = make([][]float32, series)
	for s := range c.ys {
		c.ys[s] = all[s*n : (s+1)*n]
	}
	c.yMin, c.yMax, c.thick = a[4].Float(), a[5].Float(), a[6].Int()
	c.w, c.h = canvas.Get("width").Int(), canvas.Get("height").Int()
	c.ctx = canvas.Call("getContext", "2d")
	c.image = c.ctx.Call("createImageData", c.w, c.h)
	c.imagePixels = c.image.Get("data")
	c.pix = make([]byte, c.w*c.h*4)
	return nil
}

// draw(min, max) renders the visible x range and puts it on the canvas.
func draw(_ js.Value, a []js.Value) any {
	x0, x1 := a[0].Float(), a[1].Float()
	clear(c.pix)
	for s, ys := range c.ys {
		drawSeries(ys, x0, x1, colors[s%len(colors)])
	}
	js.CopyBytesToJS(c.imagePixels, c.pix)
	c.ctx.Call("putImageData", c.image, 0, 0)
	return nil
}

func drawSeries(ys []float32, x0, x1 float64, col [3]byte) {
	n := len(c.xs)
	lo := max(search(c.xs, x0)-1, 0)
	hi := min(search(c.xs, x1)+1, n)
	sx := float64(c.w) / (x1 - x0)
	sy := float64(c.h-1) / (c.yMax - c.yMin)
	px := func(i int) float64 { return (c.xs[i] - x0) * sx }
	py := func(i int) float64 { return float64(c.h-1) - (float64(ys[i])-c.yMin)*sy }

	if hi-lo <= 2*c.w {
		for i := lo + 1; i < hi; i++ {
			segment(px(i-1), py(i-1), px(i), py(i), col)
		}
		return
	}
	// Dense: one vertical span per column, from its least to its greatest value, reaching back
	// to where the previous column ended so the line stays joined.
	column := int(px(lo))
	top, bottom, prev := py(lo), py(lo), py(lo)
	for i := lo + 1; i <= hi; i++ {
		if i == hi || int(px(i)) != column {
			span(column, min(top, prev), max(bottom, prev), col)
			if i == hi {
				break
			}
			prev = py(i - 1)
			column = int(px(i))
			top, bottom = py(i), py(i)
			continue
		}
		y := py(i)
		top, bottom = min(top, y), max(bottom, y)
	}
}

// search is the first index whose x is at least v.
func search(xs []float64, v float64) int {
	lo, hi := 0, len(xs)
	for lo < hi {
		m := int(uint(lo+hi) >> 1)
		if xs[m] < v {
			lo = m + 1
		} else {
			hi = m
		}
	}
	return lo
}

func span(x int, y0, y1 float64, col [3]byte) {
	if x < 0 || x >= c.w {
		return
	}
	half := float64(c.thick) / 2
	from := max(int(y0-half+0.5), 0)
	to := min(int(y1+half+0.5), c.h)
	for y := from; y < to; y++ {
		set(x, y, col)
	}
}

func segment(ax, ay, bx, by float64, col [3]byte) {
	dx, dy := bx-ax, by-ay
	steps := int(max(abs(dx), abs(dy))) + 1
	for k := 0; k <= steps; k++ {
		t := float64(k) / float64(steps)
		x, y := int(ax+dx*t), int(ay+dy*t)
		for oy := 0; oy < c.thick; oy++ {
			for ox := 0; ox < c.thick; ox++ {
				if x+ox >= 0 && x+ox < c.w && y+oy >= 0 && y+oy < c.h {
					set(x+ox, y+oy, col)
				}
			}
		}
	}
}

func set(x, y int, col [3]byte) {
	i := (y*c.w + x) * 4
	c.pix[i], c.pix[i+1], c.pix[i+2], c.pix[i+3] = col[0], col[1], col[2], 255
}

func abs(v float64) float64 {
	if v < 0 {
		return -v
	}
	return v
}

func main() {
	js.Global().Set("goChart", js.ValueOf(map[string]any{
		"load": js.FuncOf(load),
		"draw": js.FuncOf(draw),
	}))
	select {}
}
