const KEY = 'mun_council_v1';
const Store = {
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
  save(c) { localStorage.setItem(KEY, JSON.stringify(c)); },
  clear() { localStorage.removeItem(KEY); },
  create(name, text) {
    const seen = new Set();
    const delegates = text.split('\n').map(s => s.trim()).filter(s => {
      const k = s.toLowerCase();
      if (!s || seen.has(k)) return false;
      seen.add(k); return true;
    }).map((n, i) => ({ id: i + 1, name: n, count: 0, seconds: 0 }));
    const c = { name: name.trim(), delegates, speakingTime: 90, queue: [], current: null };
    this.save(c);
    return c;
  }
};
const fmt = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function header(active) {
  const c = Store.load();
  document.querySelector('header').innerHTML =
    `<strong>${c ? esc(c.name) : 'MUN Control'}</strong><nav>
    <a href="gsl.html" class="${active === 'gsl' ? 'on' : ''}">General Speakers' List</a>
    <a href="motions.html" class="${active === 'motions' ? 'on' : ''}">Motions</a>
    <a href="stats.html" class="${active === 'stats' ? 'on' : ''}">Speaker stats</a>
    <a href="index.html?new=1">New council</a></nav>`;
}
