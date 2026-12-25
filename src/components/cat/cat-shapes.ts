/**
 * The cat, in parts that can move. 0,0 is the middle of the chin and `y = 0` the
 * edge it lies on, so up is negative. The body runs to the right.
 */
export const CAT = {
  skull:
    "M0 -68H46C60 -68 72 -66 73.8 -56C75 -49.5 78 -43 78 -34C78 -11 57 0 28 0H-28C-57 0 -78 -11 -78 -34C-78 -43 -75 -49.5 -73.8 -56C-72 -66 -60 -68 -46 -68Z",
  /** The right one. It turns on its inner end, so nothing ever opens up at its root. */
  ear: "M24 -68C36 -68 44 -72.5 51 -80.5L61.5 -92.5C65.9 -97.5 73.1 -95 73.1 -88.4V-70C73.1 -65 73.1 -60 73.8 -56L60 -40H24Z",
  /** From the neck to the bar in between, which can be any length. */
  shoulder: "M0 0V-60L68 -63C72 -58.5 78 -56 88 -56H112V0Z",
  /** 0,0 is where the bar ends. */
  rump: "M-2 0V-56H0C32 -56 48 -46 62 -34C75 -22.8 88 -17 112 -17V0Z",
  tail: "M104 -8.5H128C166 -8.5 182 -33 176 -57C171 -78 144 -80 140 -60",
  /** 0,0 is the middle of the wrist, on the edge. Above it only for the overlap. */
  paw: "M-23 -10H23V3.5C23 12.5 16 16.5 0 16.5C-16 16.5 -23 12.5 -23 3.5Z",
  toes: "M-7.6 6.5V11.8M7.6 6.5V11.8",
  nose: "M-5.4 -23H5.4C8 -23 8.9 -20.5 7.2 -18.7L2.2 -13.6C1 -12.4 -1 -12.4 -2.2 -13.6L-7.2 -18.7C-8.9 -20.5 -8 -23 -5.4 -23Z",
} as const;

export const EYE = { x: 37.5, y: -34, radius: 18, pupilX: 8, pupilY: 12.4 };

/** Where the wrists are. The right paw hangs a little lower. */
export const PAWS = [
  { x: -27, y: 0 },
  { x: 24.5, y: 4 },
] as const;

export const INK = "#17110F";
