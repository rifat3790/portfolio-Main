/** Hands a file to the browser as a download, and returns its name. */
export function saveFile(name: string, type: string, content: BlobPart) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Phones read the file a little later than the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return name;
}

/** Quotes a cell, and stops a spreadsheet from running text that looks like a formula. */
const cell = (v: unknown) => { const s = String(v ?? ''); return typeof v === 'number' ? s : `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const saveCsv = (name: string, rows: unknown[][]) => saveFile(name, 'text/csv;charset=utf-8', `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\n')}`);
