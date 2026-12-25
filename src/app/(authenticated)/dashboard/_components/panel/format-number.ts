/** Fixed locale so the server and the browser print the same digits. */
export function formatNumber(value: number, unit?: string): string {
  const number = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (!unit) return number;
  return unit === "%" ? `${number}%` : `${number} ${unit}`;
}
