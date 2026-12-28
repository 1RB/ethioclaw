/** `field "City"` reads as "City", unless its place on the page matters too. */
export function getFieldLabel(field: string): string {
  return /^\w+ "([^"]+)"$/.exec(field)?.[1] ?? field;
}
