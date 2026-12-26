(() => {
const $ = id => document.getElementById(id), say = t => $('status').textContent = t;
const api = globalThis.browser || globalThis.chrome;
if (!api || !api.storage || !api.storage.local || !api.tabs) {
  say('This page is not running as an extension. Load the unpacked extension from chrome://extensions or edge://extensions.');
  for (const id of ['paste', 'fetch', 'all', 'none', 'zip', 'pdf']) $(id).disabled = true;
  return;
}
const cache = new Map(); let items = [];
$('paste').onclick = async () => { try { $('url').value = await navigator.clipboard.readText(); } catch { say('Paste blocked. Long-press the box and choose Paste.'); } };
$('fetch').onclick = async () => {
  let u; try { u = new URL($('url').value.trim().match(/https?:\/\/\S+/)[0]); } catch { return say('Paste a full Facebook link.'); }
  if (u.protocol !== 'https:' || !/(^|\.)facebook\.com$/.test(u.hostname)) return say('That is not a facebook.com link.');
  if (u.hostname === 'm.facebook.com') u.hostname = 'www.facebook.com';
  await api.storage.local.set({ pending: Date.now() });
  api.tabs.create({ url: u.href });
};
async function get(i) {
  const it = items[i];
  if (cache.has(it.id)) return cache.get(it.id);
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(it.url, { credentials: 'omit' });
      if (!r.ok) throw 0;
      const d = new Uint8Array(await r.arrayBuffer()); cache.set(it.id, d); return d;
    } catch { await new Promise(r => setTimeout(r, 1000 * (t + 1))); }
  }
  throw new Error(`Photo ${i + 1} failed. Tap again to retry; if it keeps failing, fetch the post again.`);
}
const ext = d => d[0] === 0xff ? 'jpg' : d[0] === 0x89 ? 'png' : 'webp';
const name = (i, d) => `${String(i + 1).padStart(3, '0')}.${ext(d)}`;
function save(parts, file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: 'application/octet-stream' })); a.download = file;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function asJpeg(d) {
  const i = jpegInfo(d); if (i && i.c !== 4) return d;
  const bmp = await createImageBitmap(new Blob([d])), c = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  c.getContext('2d').drawImage(bmp, 0, 0);
  return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .95))).arrayBuffer());
}
async function bundle(kind) {
  const picks = [...document.querySelectorAll('#grid input')].flatMap((c, i) => c.checked ? [i] : []);
  if (!picks.length) return say('Select at least one photo.');
  try {
    const files = [];
    for (const i of picks) { say(`Downloading ${files.length + 1} of ${picks.length}`); const d = await get(i); files.push({ name: name(i, d), data: d }); }
    say('Building file…');
    if (kind === 'zip') save(zip(files), 'post-photos.zip');
    else { const j = []; for (const f of files) j.push(await asJpeg(f.data)); save(pdf(j), 'post-photos.pdf'); }
    say(`${kind.toUpperCase()} with ${files.length} photos sent to Downloads.`);
  } catch (e) { say(e.message); }
}
$('zip').onclick = () => bundle('zip'); $('pdf').onclick = () => bundle('pdf');
for (const [id, v] of [['all', true], ['none', false]]) $(id).onclick = () => document.querySelectorAll('#grid input').forEach(c => c.checked = v);
api.storage.local.get('result').then(({ result: r }) => {
  if (!r) return;
  items = r.items; $('tools').hidden = false;
  say(`${items.length} photos. ${r.complete ? 'Complete' : 'Possibly partial'}: ${r.reason}`);
  items.forEach((it, i) => {
    const box = document.createElement('div'), label = document.createElement('label'), c = document.createElement('input'), img = document.createElement('img'), b = document.createElement('button');
    c.type = 'checkbox'; c.checked = true; img.src = it.url; img.loading = 'lazy'; img.alt = `Photo ${i + 1}`; b.textContent = 'Save';
    b.onclick = async () => { try { const d = await get(i); save([d], name(i, d)); } catch (e) { say(e.message); } };
    label.append(c, ` ${i + 1}`, img); box.append(label, b); $('grid').append(box);
  });
});
})();
