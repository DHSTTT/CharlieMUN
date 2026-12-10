const c = Store.load();
if (!c) location.replace('index.html');
header('stats');
let key = 'count', asc = true;
const val = (d, k) => k === 'mod' ? (d.mod || 0) : k === 'avg' ? (d.count ? d.seconds / d.count : 0) : d[k];
function render() {
  const rows = [...c.delegates].sort((a, b) => {
    const x = val(a, key), y = val(b, key);
    const r = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return (r || a.name.localeCompare(b.name)) * (asc ? 1 : -1);
  });
  document.getElementById('rows').innerHTML = rows.map(d =>
    `<tr><td>${esc(d.name)}</td><td class="n">${d.count}</td><td class="n">${fmt(d.seconds)}</td><td class="n">${fmt(val(d, 'avg'))}</td><td class="n">${d.mod || 0}</td>
     <td><button class="ghost" data-id="${d.id}" data-d="-1" aria-label="Decrease ${esc(d.name)}">−</button>
     <button class="ghost" data-id="${d.id}" data-d="1" aria-label="Increase ${esc(d.name)}">+</button></td></tr>`).join('');
}
document.querySelector('thead').onclick = e => {
  const k = e.target.dataset.k; if (!k) return;
  asc = key === k ? !asc : true; key = k; render();
};
document.getElementById('rows').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = c.delegates.find(x => x.id === +b.dataset.id);
  d.count = Math.max(0, d.count + +b.dataset.d); Store.save(c); render();
};
document.getElementById('reset').onclick = () => {
  if (!confirm('Reset every delegation to 0 speeches?')) return;
  c.delegates.forEach(d => { d.count = 0; d.seconds = 0; d.mod = 0; }); Store.save(c); render();
};
render();
