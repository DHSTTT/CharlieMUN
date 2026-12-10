const c = Store.load();
if (!c) location.replace('index.html');
if (!c.caucus) location.replace('motions.html');
header('motions');
const k = c.caucus, $ = id => document.getElementById(id);
k.queue = k.queue || []; k.spoken = k.spoken || []; k.last = k.last || null;
const LABEL = { unmod: 'Unmoderated caucus', mod: 'Moderated caucus', party: 'Party caucus', consult: 'Consultation of the whole' };
const NOTE = {
  unmod: 'Members move freely. The proposer gives a 1-minute summary when the caucus ends.',
  consult: 'One delegate speaks at a time (max 2 min 30 s, at most twice each) and may yield to another delegate.',
  party: 'Members talk only within their own party. Independents leave unless in a coalition or admitted by a whip. Each party then gives a 1-minute address.',
  mod: 'Build the speaking order first. One button starts and pauses both timers. The speaker moves on automatically when their time ends.'
};
let tEl = 0, ext = 0, sEl = 0, sLimit = 0, sId = null, running = false, last = 0;
const isMod = k.type === 'mod';
const total = () => k.totalSec + ext;
const byId = id => c.delegates.find(d => d.id === id);
const save = () => Store.save(c);
const pending = () => k.queue.length > 0 || !!k.last;
const propName = k.proposer ? byId(k.proposer).name : '';

$('title').textContent = LABEL[k.type];
$('topic').textContent = [k.topic && 'Topic: ' + k.topic, propName && 'Proposer: ' + propName].filter(Boolean).join(' · ');
$('note').textContent = NOTE[k.type];
$('slabel').textContent = isMod ? `Speaker (${k.perSec} s each)` : 'Summary speech';
$('snext').classList.toggle('hide', !isMod);
$('sstart').classList.toggle('hide', isMod);
$('send').classList.toggle('hide', isMod);
$('modq').classList.toggle('hide', !isMod);
$('spk').classList.toggle('hide', k.type === 'consult');
$('sstart').textContent = k.type === 'party' ? 'Start 1-minute party address' : `Start 1-minute summary${propName ? ' (' + propName + ')' : ''}`;

function takeNext() {
  if (k.queue.length) sId = k.queue.shift();
  else if (k.last) { sId = k.last; k.last = null; }
  else sId = null;
  sLimit = sId ? k.perSec : 0; sEl = 0; save();
}
function endSpeech() {
  if (isMod && sId) { const d = byId(sId); d.mod = (d.mod || 0) + 1; k.spoken.push(sId); }
  sId = null; sLimit = 0; sEl = 0; save();
}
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
  $('ext').disabled = ext + 60 > k.totalSec;
  $('tgl').disabled = tEl >= total() || (isMod && !sId && !pending());
  $('snext').disabled = !sId && !pending();
  $('send').disabled = !sLimit;
  if (isMod) {
    const items = k.queue.map((id, i) => `<li><span>${esc(byId(id).name)}</span>
      <button class="ghost" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move up">▲</button>
      <button class="ghost" data-dn="${i}" ${i === k.queue.length - 1 ? 'disabled' : ''} aria-label="Move down">▼</button>
      <button class="ghost" data-rm="${i}">Remove</button></li>`);
    if (k.last) items.push(`<li><span>${esc(byId(k.last).name)} <span class="muted">(proposer, speaks last)</span></span></li>`);
    $('mq').innerHTML = items.join('');
    $('qempty').style.display = items.length ? 'none' : '';
    $('spoken').textContent = `Spoken so far: ${k.spoken.length}`;
    const f = $('filter').value.toLowerCase(), taken = new Set([...k.queue, ...k.spoken, sId, k.last]);
    $('chips').innerHTML = c.delegates.filter(d => d.name.toLowerCase().includes(f)).map(d =>
      `<button class="chip" data-id="${d.id}" ${taken.has(d.id) ? 'disabled' : ''}>${esc(d.name)}<b>${d.mod || 0}</b></button>`).join('');
  }
  draw();
}
setInterval(() => {
  if (!running) return;
  const now = Date.now(), dt = (now - last) / 1000; last = now;
  tEl += dt; if (sLimit) sEl += dt;
  let redraw = false;
  if (isMod && sId && sEl >= sLimit) {
    endSpeech(); takeNext(); redraw = true;
    if (!sId) running = false;
  } else if (!isMod && sLimit && sEl >= sLimit) { sEl = sLimit; }
  if (tEl >= total()) { tEl = total(); if (isMod && sId) endSpeech(); running = false; redraw = true; }
  redraw ? drawStatic() : draw();
}, 100);

$('tgl').onclick = () => {
  if (running) { running = false; draw(); return; }
  if (tEl >= total()) return;
  if (isMod && !sId) { if (!pending()) return; takeNext(); }
  running = true; last = Date.now(); drawStatic();
};
$('ext').onclick = () => { ext += 60; drawStatic(); };
$('snext').onclick = () => {
  endSpeech(); takeNext();
  if (!sId) running = false;
  drawStatic();
};
$('chips').onclick = e => { const b = e.target.closest('[data-id]'); if (b) { k.queue.push(+b.dataset.id); save(); drawStatic(); } };
$('mq').onclick = e => {
  const t = e.target, q = k.queue;
  if (t.dataset.rm !== undefined) q.splice(+t.dataset.rm, 1);
  else if (t.dataset.up !== undefined) { const i = +t.dataset.up; [q[i - 1], q[i]] = [q[i], q[i - 1]]; }
  else if (t.dataset.dn !== undefined) { const i = +t.dataset.dn; [q[i + 1], q[i]] = [q[i], q[i + 1]]; }
  else return;
  save(); drawStatic();
};
$('filter').oninput = drawStatic;
$('sstart').onclick = () => { sLimit = 60; sEl = 0; sId = null; if (!running && tEl < total()) { running = true; last = Date.now(); } drawStatic(); };
$('send').onclick = () => { sId = null; sLimit = 0; sEl = 0; drawStatic(); };
$('close').onclick = () => { c.caucus = null; save(); location.href = 'gsl.html'; };
drawStatic();
