// Lists the contents of the repo's "files" folder via the GitHub API.
// Folders open in place (#/sub/folder); files link to their GitHub Pages URL.
(function () {
  const REPO = 'harumaru870/harumaru870.github.io';
  const ROOT = window.FILES_ROOT || 'files';
  const HIDE = new Set(['index.html', 'README.md', '.gitkeep', '.DS_Store']);

  const list = document.getElementById('list');
  const status = document.getElementById('status');
  const crumbs = document.getElementById('crumbs');

  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
  const sub = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).replace(/\.\.+/g, '').replace(/^\/+|\/+$/g, '');

  function size(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function kind(name) {
    const m = name.match(/\.([a-z0-9]+)$/i);
    return m ? m[1].toUpperCase() : 'FILE';
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function drawCrumbs(path) {
    crumbs.replaceChildren();
    const parts = path ? path.split('/') : [];
    const root = el('a', null, 'FILES');
    root.href = '#/';
    crumbs.append(root);
    parts.forEach((p, i) => {
      crumbs.append(el('span', 'sep', ' / '));
      const a = el('a', null, p);
      a.href = '#/' + enc(parts.slice(0, i + 1).join('/'));
      crumbs.append(a);
    });
  }

  function row(item, path) {
    const li = el('li', 'item');
    const a = el('a');
    const isDir = item.type === 'dir';
    const rel = path ? path + '/' + item.name : item.name;
    a.href = isDir ? '#/' + enc(rel) : enc(rel);
    const meta = el('span');
    meta.append(el('span', 'name', item.name + (isDir ? '/' : '')));
    meta.append(el('span', 'desc', isDir ? 'FOLDER' : kind(item.name) + ' · ' + size(item.size)));
    a.append(el('span', 'num', isDir ? 'DIR' : kind(item.name)), meta, el('span', 'arrow', isDir ? '→' : '↓'));
    li.append(a);
    return li;
  }

  async function load() {
    const path = sub();
    drawCrumbs(path);
    list.replaceChildren();
    status.textContent = 'LOADING ...';
    status.hidden = false;
    try {
      const url = 'https://api.github.com/repos/' + REPO + '/contents/' + enc(ROOT + (path ? '/' + path : '')) + '?ref=main';
      const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
      if (res.status === 404) { status.textContent = path ? 'NO SUCH FOLDER.' : 'NO FILES YET.'; return; }
      if (res.status === 403) { status.textContent = 'TOO MANY REQUESTS. TRY AGAIN LATER.'; return; }
      if (!res.ok) throw new Error(res.status);
      const items = (await res.json())
        .filter((x) => !HIDE.has(x.name))
        .filter((x) => !x.name.startsWith('.'))
        .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
      if (!items.length) { status.textContent = 'EMPTY.'; return; }
      list.replaceChildren(...items.map((x) => row(x, path)));
      status.hidden = true;
    } catch (e) {
      status.textContent = 'COULD NOT LOAD THE LIST.';
    }
  }

  window.addEventListener('hashchange', load);
  load();
})();
