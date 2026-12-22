/** A finished Jewel Dreams picture: a palette and one colour index per cell. */
export interface Picture {
  name: string;
  w: number;
  h: number;
  palette: string[];
  /** colour index per cell, -1 = no jewel */
  cells: Int16Array;
  /** 1 = part of the drawing itself, 0 = backdrop (only when a backdrop was added) */
  motif?: Uint8Array;
}
