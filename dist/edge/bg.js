const api = globalThis.browser || globalThis.chrome;
const open = () => api.tabs.create({ url: api.runtime.getURL('app.html') });
(api.action || api.browserAction).onClicked.addListener(open);
api.runtime.onMessage.addListener(m => { if (m === 'done') open(); });
