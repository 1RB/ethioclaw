/**
 * The drawing of the cat, in units: its body is 100 tall and starts at 0, 0.
 * The rear is drawn from the end of the body, so it can stand anywhere.
 */
export const CAT = {
  /** From here the body is a plain bar, up to the rear. */
  bodyFrom: 50,
  /** Where the rear begins to round off, seen from the end of the body. */
  rearFrom: 46,
  textFrom: 146,
  textTo: 44,
  head: "M72 0H30L2.8 6L0 54C0 79 21.5 100 48 100H72Z",
  /** The head on its own, rounded off behind the right ear. */
  face: "M136 0H30L2.8 6L0 54C0 79 21.5 100 48 100H100C126 100 146 80 146 54V16C146 6 143 0 136 0Z",
  earLeft:
    "M0 54L3.92 -25.09C4.31 -33.13 14.25 -36.65 19.62 -30.64L41.93 -5.67C45.16 -2.06 49.77 0 54.61 0H70V50Z",
  earRight:
    "M64 50V0H77.27C81.59 0 85.75 -1.65 88.91 -4.61L107.79 -22.35C112.07 -26.37 119.08 -24.56 120.88 -18.97L124.09 -9.01C125.83 -3.64 130.82 0 136.47 0H146V50Z",
  fang: "M73 74H84C84.3 81 82 86.5 77.5 89.5C74.3 85.5 73 80 73 74Z",
  rear: "M-60 0H-46A50 50 0 0 1 -46 100H-60Z",
  tail: "M-46 91.5H16C50 91.5 68 66 62 38C57 14 28 10 24 32",
  tailBase: "M-46 91.5H16C50 91.5 68 66 62 38",
  tailTip: "M62 38C57 14 28 10 24 32",
  tailWidth: 17,
  paw: "M104 92H146V116C146 124 152 125 160 128C174 133 181 142 180 154C179 167 170 174 157 174H124C109 174 100 165 100 151C100 140 104 132 104 120Z",
  claw: "M150 162H174C177 183 169 199 151 207C157 195 156 181 150 162Z",
  toes: "M124 157V168M145 157V168",
  eyes: [
    { x: 36, y: 45 },
    { x: 93, y: 45 },
  ],
  eyeRadius: 18.5,
  pupilRadius: 10.5,
  /** Both half closed eyes in one path, for the drawings that never move. */
  restingEyes:
    "M17.5 45H25.5A10.5 10.5 0 0 0 46.5 45H54.5A18.5 18.5 0 0 1 17.5 45ZM74.5 45H82.5A10.5 10.5 0 0 0 103.5 45H111.5A18.5 18.5 0 0 1 74.5 45Z",
} as const;
