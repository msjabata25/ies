/**
 * Small CSV parser for Google Sheets' "Publish to web" CSV output (RFC 4180):
 * quoted fields, doubled quotes inside them, commas and line breaks inside
 * quotes, \r\n or \n line endings, and a leading byte-order mark.
 * Returns an array of rows, each an array of strings. Blank lines are dropped.
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

/**
 * Turns parsed rows into objects keyed by a simplified header: lower case,
 * letters and digits only (any script), so "Name (Arabic)" becomes
 * "namearabic" and "Show on site" becomes "showonsite". A header in Arabic
 * stays Arabic, so it can't collide with an English one. If two headers still
 * simplify to the same key, the first column keeps it. Cells are trimmed.
 */
export function rowsToRecords(rows) {
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
  const firstIndex = new Map();
  headers.forEach((h, i) => {
    if (h && !firstIndex.has(h)) firstIndex.set(h, i);
  });
  const records = rows.slice(1).map((r) =>
    Object.fromEntries([...firstIndex].map(([h, i]) => [h, (r[i] ?? '').trim()])),
  );
  return { headers, records };
}
