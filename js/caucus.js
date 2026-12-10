const c = Store.load();
if (!c) location.replace('index.html');
if (!c.caucus) location.replace('motions.html');
header('motions');
const k = c.caucus, $ = id => document.getElementById(id);
const LABEL = { unmod: 'Unmoderated caucus', mod: 'Moderated caucus', party: 'Party caucus', consult: 'Consultation of the whole' };
const NOTE = {
  unmod: 'Members move freely. The mover gives a 1-minute summary when the caucus ends.',
  consult: 'One delegate speaks at a time (max 2 min 30 s, at most twice each) and may yield to another delegate.',
  party: 'Members talk only within their own party. Independents leave unless in a coalition or admitted by a whip. Each party then gives a 1-minute address.',
  mod: 'Each delegate may speak once. Select a delegate to put them on the floor.'
};
let tEl = 0, ext = 0, sEl = 0, sLimit = 0, sId = null, running = false, last = 0;
const total = () => k.totalSec + ext;
const byId = id => c.delegates.find(d => d.id === id);
$('title').textContent = LABEL[k.type];
$('topic').textContent = k.topic ? 'Topic: ' + k.topic : '';
$('note').textContent = NOTE[k.type];
const isMod = k.type === 'mod';
$('slabel').textContent = isMod ? `Speaker (${k.perSec} s each)` : 'Summary speech';
$('sstart').classList.toggle('hide', isMod);
$('chips').classList.toggle('hide', !isMod);
$('spk').classList.toggle('hide', k.type === 'consult');
$('sstart').textContent = k.type === 'party' ? 'Start 1-minute party address' : 'Start 1-minute summary';

function draw() {
  const rem = Math.max(0, total() - tEl);
  $('ttimer').textContent = fmt(Math.ceil(rem));
  $('ttimer').className = 'timer' + (rem === 0 ? ' zero' : rem <= 30 ? ' low' : '');
  $('stimer').textContent = fmt(Math.ceil(Math.max(0, sLimit - sEl)));
  $('stimer').className = 'timer sm' + (sLimit && sEl >= sLimit ? ' zero' : '');
  $('tgl').textContent = running ? 'Pause' : 'Start';
}
function drawStatic() {
  $('sname').textContent = sId ? byId(sId).name : (sLimit ? 'Speaking' : 'Nobody speaking');
  $('send').disabled = !sLimit;
  $('ext').disabled = ext + 60 > k.totalSec;
  if (isMod) $('chips').innerHTML = c.delegates.map(d =>
    `<button class="chip ${k.spoken.includes(d.id) ? '' : 'q'}" data-id="${d.id}" ${k.spoken.includes(d.id) || sId ? 'disabled' : ''}>${esc(d.name)}</button>`).join('');
  draw();
}
setInterval(() => {
  if (!running) return;
  const now = Date.now(), dt = (now - last) / 1000; last = now;
  tEl += dt; if (sLimit) sEl = Math.min(sLimit, sEl + dt);
  if (tEl >= total()) { tEl = total(); running = false; drawStatic(); } else draw();
}, 100);

$('tgl').onclick = () => { if (tEl >= total()) return; running = !running; last = Date.now(); draw(); };
$('ext').onclick = () => { ext += 60; drawStatic(); };
$('chips').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  sId = +b.dataset.id; sLimit = k.perSec; sEl = 0;
  if (!running && tEl < total()) { running = true; last = Date.now(); }
  drawStatic();
};
$('sstart').onclick = () => { sLimit = 60; sEl = 0; sId = null; if (!running && tEl < total()) { running = true; last = Date.now(); } drawStatic(); };
$('send').onclick = () => {
  if (isMod && sId) { const d = byId(sId); d.mod = (d.mod || 0) + 1; k.spoken.push(sId); Store.save(c); }
  sId = null; sLimit = 0; sEl = 0; drawStatic();
};
$('close').onclick = () => { c.caucus = null; Store.save(c); location.href = 'gsl.html'; };
drawStatic();
