/** Has a picture ready to be drawn. One that can't be loaded has a letter instead. */
export async function loadLogo(src: string): Promise<void> {
  const image = new Image();
  image.src = src;
  await image.decode().catch(() => undefined);
}
