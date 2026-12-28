import type { CatAct } from "./cat-act";

/** Kept by browsers for a year, so new pictures need a new folder. */
const FOLDER = "/images/cat-1";
const TILES = { small: 128, large: 256 } as const;

export interface CatSheet {
  image: HTMLImageElement;
  tile: number;
}

const sheets = new Map<string, Promise<CatSheet | null>>();

/** The pictures of one act. Null if they can't be had, and then the next call tries again. */
export function loadSheet(
  act: CatAct,
  size: keyof typeof TILES,
): Promise<CatSheet | null> {
  const src = `${FOLDER}/${act}-${size}.webp`;
  const known = sheets.get(src);
  if (known) return known;
  const image = new Image();
  image.src = src;
  const sheet = image.decode().then(
    () => ({ image, tile: TILES[size] }),
    () => {
      sheets.delete(src);
      return null;
    },
  );
  sheets.set(src, sheet);
  return sheet;
}
