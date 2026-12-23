/**
 * Fits headlines set in Anybody (src/fonts) to an exact width by changing how wide the letters are.
 * Because the letter widths are known here, the server can lay the text out and nothing moves on load.
 */

/** Letter widths in thousandths of an em, at the narrowest (50) and the widest (150) setting. */
const WIDTHS: Record<string, [number, number]> = {"0":[230,859], "1":[203,818], "2":[230,877], "3":[226,906], "4":[248,861], "5":[227,871], "6":[226,884], "7":[203,806], "8":[225,872], "9":[226,873], " ":[78,425], 
  "A":[234,1132], "B":[232,1046], "C":[235,1047], "D":[229,1023], "E":[163,942], "F":[164,870], "G":[236,1079], "H":[233,1043], "I":[120,433], "J":[235,1000], 
  "K":[242,923], "L":[164,827], "M":[378,1285], "N":[297,1136], "O":[232,1109], "P":[232,961], "Q":[240,1109], "R":[235,990], "S":[235,1025], "T":[195,1012], 
  "U":[237,1088], "V":[240,1043], "W":[391,1495], "X":[253,1030], "Y":[243,1064], "Z":[167,958], "!":[153,282], "\"":[163,296], "#":[384,947], "$":[246,900], 
  "%":[324,1004], "&":[297,1204], "'":[95,197], "(":[144,491], ")":[145,487], "*":[205,333], "+":[209,343], ",":[145,383], "-":[168,695], ".":[137,272], "/":[192,585], 
  ":":[137,281], ";":[148,339], "?":[255,817], "@":[389,1381], "[":[168,464], "]":[168,465], "_":[240,987], "|":[98,249], "À":[234,1132], "Á":[234,1132], "Ã":[234,1132], 
  "Ä":[234,1132], "Ç":[235,1047], "È":[163,942], "É":[163,942], "Ë":[163,942], "Ì":[120,433], "Í":[120,433], "Ï":[120,433], "Ñ":[297,1136], "Ò":[232,1109], 
  "Ó":[232,1109], "Õ":[232,1109], "Ö":[232,1109], "Ù":[237,1088], "Ú":[237,1088], "Ü":[237,1088], "Ý":[243,1064], "’":[99,240], "“":[184,379], "”":[184,379], 
  "–":[191,774], "—":[223,931], "™":[232,685], "·":[137,280]};

export interface WideLine { text: string; letters: [number, number][]; /** 0 = narrowest, 1 = widest */ t: number }

const widths = (text: string) => [...text].map((c) => WIDTHS[c] ?? ([400, 1200] as [number, number]));
const total = (letters: [number, number][], i: 0 | 1) => letters.reduce((n, l) => n + l[i], 0) / 1000;

/** Splits the words over at most `count` lines so that the longest line is as short as possible. */
function split(words: string[], count: number): string[] {
  if (count <= 1 || words.length <= 1) return [words.join(' ')];
  let best: string[] = [], bestWidth = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), ...split(words.slice(i), count - 1)];
    const width = Math.max(...lines.map((l) => total(widths(l), 0)));
    if (width < bestWidth) { best = lines; bestWidth = width; }
  }
  return best;
}

/** Returns the lines and the width of the block in em. A larger `minEm` gives smaller text. */
export function fitWide(text: string, count: number, minEm: number) {
  const lines = split(text.toUpperCase().split(/\s+/).filter(Boolean), count).map((line) => ({ text: line, letters: widths(line) }));
  const em = Math.max(minEm, ...lines.map((l) => total(l.letters, 0) * 1.1));
  return {
    em,
    lines: lines.map((l): WideLine => {
      const lo = total(l.letters, 0), hi = total(l.letters, 1);
      return { ...l, t: Math.min(1, Math.max(0, (em - lo) / (hi - lo || 1))) };
    }),
  };
}
