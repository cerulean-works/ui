/** A colour as WebGL takes it: red, green, blue and alpha from 0 to 1. */
export type Rgba = [r: number, g: number, b: number, a: number];

let pixel: CanvasRenderingContext2D | null = null;

/** `rgb(r, g, b)` and `rgba(r, g, b, a)`, as browsers compute sRGB colours. */
const RGB = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/;

/**
 * Any CSS colour the browser can paint as RGBA. Computed sRGB colours are read as written;
 * others (`oklch()`, `color-mix()` as computed) are painted onto one pixel and read back, so
 * no other colour syntax needs parsing here. Transparent for a colour the browser does not
 * know.
 */
export function toRgba(color: string): Rgba {
	const rgb = RGB.exec(color);
	if (rgb) return [+rgb[1] / 255, +rgb[2] / 255, +rgb[3] / 255, rgb[4] ? +rgb[4] : 1];
	if (!pixel) {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 1;
		pixel = canvas.getContext('2d', { willReadFrequently: true })!;
	}
	pixel.clearRect(0, 0, 1, 1);
	pixel.fillStyle = 'transparent';
	pixel.fillStyle = color;
	pixel.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
	return [r / 255, g / 255, b / 255, a / 255];
}

/**
 * The colours `css` (`var(--series-3)`...) take at `probe`, under its theme and accent, as
 * RGBA. `probe` is an element of the chart's own, whose text colour this sets.
 */
export function resolveColors(probe: HTMLElement, css: readonly string[]): Rgba[] {
	return css.map((color) => {
		probe.style.color = color;
		return toRgba(getComputedStyle(probe).color);
	});
}
