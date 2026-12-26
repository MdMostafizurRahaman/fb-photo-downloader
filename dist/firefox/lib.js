// Walk the photo viewer in order. "complete" only if it wraps back to the first photo.
async function walk({ read, next, wait, stopped = () => false, progress = () => {} }) {
  const items = [], seen = new Set();
  let cur = await read(), skipped = 0;
  const first = cur;
  const end = (complete, reason) => ({ items, skipped, complete: complete && !skipped, reason: skipped ? `${skipped} item(s) had no photo (video or load failure). ${reason}` : reason });
  if (!cur) return end(false, 'Photo viewer not found. Open the first photo, then tap Collect.');
  while (!stopped() && items.length < 2000) {
    if (seen.has(cur.id)) return cur.id === first.id ? end(true, 'Viewer returned to the first photo.') : end(false, 'Viewer looped early.');
    seen.add(cur.id);
    if (cur.url) items.push({ id: cur.id, url: cur.url }); else skipped++;
    progress(items.length);
    if (!next()) return end(false, 'No Next button, so the end could not be confirmed.');
    const n = await wait(cur);
    if (!n) return end(false, 'Next photo did not load.');
    if (n.set !== first.set) return end(false, 'Viewer left this post, so the end could not be confirmed.');
    cur = n;
  }
  return end(false, 'Stopped before the end.');
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const le = (...f) => new Uint8Array(f.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255)));
function zip(files) { // stored, no recompression
  const out = [], dir = []; let off = 0, size = 0;
  for (const { name, data } of files) {
    const nm = new TextEncoder().encode(name);
    const meta = [[20,2],[0,2],[0,2],[0,2],[33,2],[crc32(data),4],[data.length,4],[data.length,4],[nm.length,2],[0,2]];
    out.push(le([0x04034b50,4], ...meta), nm, data);
    dir.push(le([0x02014b50,4],[20,2], ...meta, [0,2],[0,2],[0,2],[0,4],[off,4]), nm);
    off += 30 + nm.length + data.length;
  }
  dir.forEach(d => size += d.length);
  return [...out, ...dir, le([0x06054b50,4],[0,4],[files.length,2],[files.length,2],[size,4],[off,4],[0,2])];
}
function jpegInfo(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xc2) return { h: b[i+5] << 8 | b[i+6], w: b[i+7] << 8 | b[i+8], c: b[i+9] };
    i += 2 + (b[i+2] << 8 | b[i+3]);
  }
  return null;
}
function pdf(jpegs) { // one page per photo, original JPEG bytes embedded
  const out = [], offs = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? new TextEncoder().encode(x) : x; out.push(b); len += b.length; };
  const obj = (n, head, stream) => { offs[n] = len; put(`${n} 0 obj\n${head}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); };
  put('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${jpegs.length}/Kids[${jpegs.map((_, i) => `${3+i*3} 0 R`).join(' ')}]>>`);
  jpegs.forEach((d, i) => {
    const p = 3 + i * 3, { w, h, c } = jpegInfo(d), W = w * .75, H = h * .75, draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    obj(p, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${p+2} 0 R>>>>/Contents ${p+1} 0 R>>`);
    obj(p+1, `<</Length ${draw.length}>>`, draw);
    obj(p+2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/${c === 1 ? 'DeviceGray' : 'DeviceRGB'}/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>`, d);
  });
  const x = len, n = offs.length;
  put(`xref\n0 ${n}\n0000000000 65535 f \n${offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return out;
}
if (typeof module !== 'undefined') module.exports = { walk, zip, pdf, jpegInfo };
