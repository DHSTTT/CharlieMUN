const c = Store.load();
if (!c) location.replace('index.html');
header('gsl');
const $ = id => document.getElementById(id);
let elapsed = 0, running = false, last = 0, offer = null, declines = 0, poi = false;
const byId = id => c.delegates.find(d => d.id === id);
const limit = () => (c.current && c.curLimit) ? c.curLimit : c.speakingTime;
const save = () => Store.save(c);

function timerOnly() {
  const rem = Math.max(0, limit() - elapsed);
  const t = $('timer'); t.textContent = fmt(Math.ceil(rem));
  t.className = 'timer' + (rem === 0 ? ' zero' : rem <= 15 ? ' low' : '');
}
function render() {
  const cur = c.current ? byId(c.current) : null;
  $('cur').textContent = cur ? cur.name : 'No speaker';
  timerOnly();
  const rem = limit() - elapsed;
  $('toggle').textContent = running ? 'Pause' : 'Start';
  $('toggle').disabled = !cur || rem <= 0 || !!offer;
  $('end').disabled = $('cancel').disabled = !cur;
  $('next').disabled = !c.queue.length;
  $('yieldbox').classList.toggle('hide', !cur);
  $('ydel').innerHTML = c.delegates.filter(d => d.id !== c.current).map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
  $('yto').disabled = $('ypoi').disabled = !!offer;
  $('ymsg').textContent = declines ? `Yield declined ${declines} time(s). After 3 declines the speech ends.` : 'Yielding to a delegate needs at least 15 seconds left.';
  $('offer').classList.toggle('hide', !offer);
  if (offer) $('offer').innerHTML = `Yield offered to <b>${esc(byId(offer).name)}</b>. <button id="acc">Accept</button> <button id="dec" class="ghost">Decline</button>`;
  $('poi').classList.toggle('hide', !poi);
  $('st').value = c.speakingTime;
  $('qempty').style.display = c.queue.length ? 'none' : '';
  $('queue').innerHTML = c.queue.map((id, i) =>
    `<li><span>${esc(byId(id).name)}</span>
     <button class="ghost" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move up">▲</button>
     <button class="ghost" data-dn="${i}" ${i === c.queue.length - 1 ? 'disabled' : ''} aria-label="Move down">▼</button>
     <button class="ghost" data-rm="${i}">Remove</button></li>`).join('');
  renderChips();
}
function renderChips() {
  const f = $('filter').value.toLowerCase();
  const list = c.delegates.filter(d => d.name.toLowerCase().includes(f));
  list.sort($('fewest').checked ? (a, b) => a.count - b.count || a.name.localeCompare(b.name) : (a, b) => a.name.localeCompare(b.name));
  $('chips').innerHTML = list.map(d =>
    `<button class="chip ${c.queue.includes(d.id) ? 'q' : ''}" data-id="${d.id}">${esc(d.name)}<b>${d.count}</b></button>`).join('');
}
setInterval(() => {
  if (!running) return;
  const now = Date.now(); elapsed += (now - last) / 1000; last = now;
  if (elapsed >= limit()) { elapsed = limit(); running = false; render(); } else timerOnly();
}, 100);

function finish(count) {
  const cur = c.current ? byId(c.current) : null;
  if (cur && count) { cur.count++; cur.seconds += Math.round(elapsed); }
  c.current = null; c.curLimit = null; running = false; elapsed = 0; offer = null; declines = 0; poi = false;
  save(); render();
}
$('next').onclick = () => {
  if (c.current) finish(true);
  if (!c.queue.length) return;
  c.current = c.queue.shift(); c.curLimit = null; elapsed = 0; running = false; declines = 0; save(); render();
};
$('toggle').onclick = () => { running = !running; last = Date.now(); render(); };
$('end').onclick = () => finish(true);
$('cancel').onclick = () => finish(false);
$('setst').onclick = () => { const v = parseInt($('st').value, 10); if (v >= 10) { c.speakingTime = v; save(); render(); } };

$('yto').onclick = () => {
  if (limit() - elapsed < 15) { $('ymsg').textContent = 'Less than 15 seconds left: the speech must end with a yield to the Dais.'; return; }
  running = false; offer = +$('ydel').value; render();
};
$('offer').onclick = e => {
  if (e.target.id === 'acc') {
    const rem = Math.floor(limit() - elapsed), id = offer;
    finish(true);
    c.queue = c.queue.filter(q => q !== id);
    c.current = id; c.curLimit = rem; save(); render();
  } else if (e.target.id === 'dec') {
    declines++; offer = null;
    if (declines >= 3) finish(true); else render();
  }
};
$('ypoi').onclick = () => { poi = true; render(); };
$('poioff').onclick = () => { poi = false; render(); };

$('queue').onclick = e => {
  const t = e.target, q = c.queue;
  if (t.dataset.rm !== undefined) q.splice(+t.dataset.rm, 1);
  else if (t.dataset.up !== undefined) { const i = +t.dataset.up; [q[i - 1], q[i]] = [q[i], q[i - 1]]; }
  else if (t.dataset.dn !== undefined) { const i = +t.dataset.dn; [q[i + 1], q[i]] = [q[i], q[i + 1]]; }
  else return;
  save(); render();
};
$('chips').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const id = +b.dataset.id;
  if (id === c.current) return;
  const i = c.queue.indexOf(id);
  i >= 0 ? c.queue.splice(i, 1) : c.queue.push(id);
  save(); render();
};
$('filter').oninput = renderChips; $('fewest').onchange = renderChips;
render();
