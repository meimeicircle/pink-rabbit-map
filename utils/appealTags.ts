// A decimal point is data, not an item separator. Keep clauses joined by 、.
export function splitAppealTags(text: string): string[] {
  return text
    .replace(/(^|\s)\d+[.)](?!\d)\s*/g, '\n')
    .split(/[；;\r\n]+/)
    .map(item => item.trim().replace(/^\d+[.)](?!\d)\s*/, ''))
    .filter(Boolean);
}
