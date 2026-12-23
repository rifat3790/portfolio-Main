/**
 * Fits headlines set in Anybody (src/fonts) to an exact width by changing how wide the letters are.
 * Because the letter widths are known here, the server can lay the text out and nothing moves on load.
 */

/** Letter widths in thousandths of an em, at the narrowest (50) and the widest (150) setting. */
const WIDTHS: Record<string, [number, number]> = {"0":[373,971], "1":[328,941], "2":[372,1005], "3":[366,1001], "4":[402,955], "5":[366,989], "6":[366,1003], "7":[322,903], "8":[367,984], "9":[366,1009], 
  " ":[100,425], "A":[380,1195], "B":[372,1097], "C":[371,1084], "D":[371,1085], "E":[251,962], "F":[250,877], "G":[373,1134], "H":[372,1128], "I":[187,513], 
  "J":[369,1087], "K":[383,1025], "L":[254,853], "M":[605,1408], "N":[481,1258], "O":[369,1130], "P":[373,1033], "Q":[369,1130], "R":[376,1074], "S":[375,1100], 
  "T":[311,1069], "U":[373,1137], "V":[386,1116], "W":[609,1610], "X":[404,1102], "Y":[399,1143], "Z":[255,998], "!":[221,394], "\"":[249,438], "#":[545,1157], 
  "$":[379,1023], "%":[470,1179], "&":[484,1275], "'":[146,278], "(":[238,587], ")":[238,598], "*":[245,420], "+":[243,416], ",":[206,494], "-":[235,754], 
  ".":[190,371], "/":[278,840], ":":[191,382], ";":[206,468], "?":[391,1009], "@":[527,1483], "[":[265,596], "]":[265,597], "_":[333,1070], "|":[154,326], 
  "À":[380,1195], "Á":[380,1195], "Â":[380,1195], "Ã":[380,1195], "Ä":[380,1195], "Å":[380,1195], "Æ":[469,1683], "Ç":[371,1084], "È":[251,962], "É":[251,962], 
  "Ê":[251,962], "Ë":[251,962], "Ì":[187,513], "Í":[187,513], "Î":[187,513], "Ï":[187,513], "Ñ":[481,1258], "Ò":[369,1130], "Ó":[369,1130], "Ô":[369,1130], 
  "Õ":[369,1130], "Ö":[369,1130], "Ø":[368,1099], "Ù":[373,1137], "Ú":[373,1137], "Û":[373,1137], "Ü":[373,1137], "Ý":[399,1143], "’":[136,326], "‘":[136,326], 
  "“":[273,558], "”":[273,558], "–":[269,843], "—":[313,1007], "™":[313,790], "©":[458,1165], "®":[442,1102], "·":[190,382], "•":[197,460]};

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
