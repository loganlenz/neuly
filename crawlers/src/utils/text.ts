const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Block-level tags separate words; inline ones (<i>, <sup>, …) do not */
const BLOCK_TAG = /<\/?(?:p|div|br|h[1-6]|title|sec|section|ul|ol|li|list|list-item|table|tr|td|th|abstract)(?:\s[^<>]*)?\/?>/gi;
const INLINE_TAG = /<\/?(?:[ibua]|em|strong|sub|sup|span|small|italic|bold|underline|sc|font|(?:mml|jats|m):[a-z-]+|math|m(?:row|i|o|n|sub|sup|text|frac|style))(?:\s[^<>]*)?\/?>/gi;

/**
 * Plain text from publisher markup. Only known tags are removed, so
 * "p<0.05" and "AUC<area>" style comparisons survive.
 */
export function stripMarkup(text: string): string {
  return text
    .replace(BLOCK_TAG, ' ')
    .replace(INLINE_TAG, '')
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos|nbsp));/gi, (whole, hex, dec, name) => {
      if (name) return ENTITIES[name.toLowerCase()];
      const code = hex ? parseInt(hex, 16) : parseInt(dec, 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/\s+/g, ' ')
    .trim();
}
