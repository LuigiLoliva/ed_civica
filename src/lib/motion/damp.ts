/** Interpolazione frame-based (stesso modello delle scene 3D home). */
export function damp(rate: number, dtFrames: number): number {
  return 1 - Math.pow(1 - rate, dtFrames);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}