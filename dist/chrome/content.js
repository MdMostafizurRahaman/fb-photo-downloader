const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = globalThis.browser || globalThis.chrome;
let running = false, stop = false;
const btn = document.createElement('button');
btn.textContent = 'Collect photos';
btn.style.cssText = 'position:fixed;z-index:2147483647;left:12px;bottom:80px;padding:14px 18px;background:#0b5d4e;color:#fff;border:0;border-radius:8px;font:600 16px sans-serif';
btn.onclick = () => running ? (stop = true) : run();
document.documentElement.append(btn);
function read() {
  const u = new URL(location.href), path = u.pathname.match(/\/photos\/((?:pcb|a)\.\d+)\/(\d+)/);
  const id = u.searchParams.get('fbid') || path?.[2], set = u.searchParams.get('set') || path?.[1];
  const img = document.querySelector('img[data-visualcompletion="media-vc-image"]');
  return id && set ? { id, set, url: img?.complete ? img.currentSrc || img.src : null } : null;
}
async function wait(prev) {
  let n;
  for (let i = 0; i < 60 && !stop; i++) {
    await sleep(250);
    n = read();
    if (n && n.id !== prev.id && n.url && n.url !== prev.url) { await sleep(500); return n; }
  }
  return n && n.id !== prev.id ? { ...n, url: null } : null;
}
function next() {
  const b = document.querySelector('[aria-label="Next photo"]');
  b?.click();
  return !!b;
}
function firstPhoto() {
  const root = document.querySelector('[role="main"]') || document;
  const links = [...root.querySelectorAll('a[href*="set=pcb."],a[href*="set=a."],a[href*="/photos/pcb."]')]
    .map(a => ({ a, set: a.href.match(/(?:pcb|a)\.\d+/)?.[0] }));
  const want = new URL(location.href).searchParams.get('set') || 'pcb.' + location.pathname.match(/\/posts\/(\d+)/)?.[1];
  const exact = links.find(l => l.set === want);
  if (exact) return exact.a;
  const posts = links.filter(l => l.set?.startsWith('pcb.'));
  return new Set(posts.map(l => l.set)).size === 1 ? posts[0].a : null; // never guess between posts
}
async function run() {
  running = true; stop = false; btn.textContent = 'Starting…';
  if (!read()) {
    let a;
    for (let i = 0; i < 20 && !(a = firstPhoto()); i++) await sleep(500);
    if (a) { a.click(); for (let i = 0; i < 40 && !read()?.url; i++) await sleep(250); }
  }
  for (let i = 0; i < 20 && read() && !read().url; i++) await sleep(250);
  const r = await walk({ read, next, wait, stopped: () => stop, progress: n => btn.textContent = `${n} found. Tap to stop` });
  running = false; btn.textContent = 'Collect photos';
  if (!r.items.length) return alert(document.querySelector('input[name="pass"]') ? 'Facebook wants you to log in. Log in yourself, open the post, then tap Collect photos.' : r.reason);
  await api.storage.local.set({ result: r });
  api.runtime.sendMessage('done');
}
api.storage.local.get('pending').then(async ({ pending }) => {
  if (Date.now() - pending < 60000) { await api.storage.local.remove('pending'); await sleep(2500); run(); }
});
