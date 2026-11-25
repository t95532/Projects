export type Raster = { width: number; height: number; rgba: Uint8ClampedArray };
export function rasterizeFirstPage(pdf: Uint8Array): Promise<Raster & { png: Buffer }>;
export function decodePng(png: Uint8Array): Promise<Raster>;
export function encodePng(width: number, height: number, rgba: Uint8ClampedArray): Buffer;
