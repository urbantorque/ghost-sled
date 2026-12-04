// Round 11 (the main lane at qa's merge, DECISIONS 444): the app's own count of ticks in the air (app.ts airTicks), which
// the landing ring, the lens's big-air vista, the stomp's beat and the hints read as ticks (airTicks / 60 s). It counted
// frames: at 144 and 165 Hz a flight read 2.4 and 2.75 times as long (notes/r11-qa.md 4). Pure.

/** Round 11 (DECISIONS 444): the app's count of ticks in the air after a frame that stepped `stepped` ticks: none on the
 *  snow; a frame that stepped none (a fast screen between ticks) adds none, and a new sim's tick behind the last never
 *  takes any away. */
export function airTicksAfter(air: number, grounded: boolean, stepped: number): number {
  return grounded ? 0 : air + Math.max(0, stepped);
}
