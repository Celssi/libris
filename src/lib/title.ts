export function stripReadingOrderPrefix(title: string): string {
  const cleaned = title
    .replace(/^\s*(?:book\s*)?\d{1,3}\s*[-.:)\]_\u2013\u2014]\s*/i, "")
    .trim();

  return cleaned.length > 0 ? cleaned : title;
}
