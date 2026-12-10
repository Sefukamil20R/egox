import jsQR from "jsqr";
import { PNG } from "pngjs";

/** Reads the QR code in a PNG image, as a phone camera would. Null when none is found. */
export function decodeQrPng(png: Buffer): string | null {
  const image = PNG.sync.read(png);
  const result = jsQR(new Uint8ClampedArray(image.data), image.width, image.height);
  return result?.data ?? null;
}

/**
 * Rasterises a module path ("M{col} {row}h1v1h-1z" squares) to RGBA pixels and
 * reads it, so the exact geometry drawn on the page is what gets scanned.
 */
export function decodeQrPath(path: string, size: number, scale = 8, quiet = 4): string | null {
  const side = (size + quiet * 2) * scale;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  for (const [, col, row] of path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    const x0 = (Number(col) + quiet) * scale;
    const y0 = (Number(row) + quiet) * scale;
    for (let y = y0; y < y0 + scale; y += 1) {
      for (let x = x0; x < x0 + scale; x += 1) {
        const i = (y * side + x) * 4;
        pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
      }
    }
  }
  return jsQR(pixels, side, side)?.data ?? null;
}
