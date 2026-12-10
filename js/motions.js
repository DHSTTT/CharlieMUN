const c = Store.load();
if (!c) location.replace('index.html');
header('motions');
c.motions = c.motions || []; c.floor = c.floor || [];
const $ = id => document.getElementById(id);
const save = () => Store.save(c);
const dname = id => { const d = c.delegates.find(x => x.id === id); return d ? d.name : '?'; };
// [name, action, fields, note, isPoint] in SROP 3.1 order
const M = [
 ['Point of Personal Privilege', null, [], 'A point, not a motion. It is logged straight away.', 1],
 ['Point of Order', null, [], 'A point, not a motion. It is logged straight away.', 1],
 ['Point of Parliamentary Inquiry', null, [], 'A point, not a motion. It is logged straight away.', 1],
 ['Right to Reply', null, [], 'A point, not a motion. It is logged straight away.', 1],
 ['Motion to Adjourn/Suspend Debate', null, [], 'Log only.'],
 ['Motion to Table the Question', null, [], 'Log only.'],
 ['Motion for an Unmoderated Caucus', 'unmod', ['min'], 'Maximum 20 minutes. The proposer gives a 1-minute summary afterwards.'],
 ['Motion for a Consultation of the Whole', 'consult', ['topic', 'min'], 'Maximum 20 minutes, one speaker at a time.'],
 ['Motion for a Party Caucus', 'party', ['min'], 'Maximum 20 minutes. Each party gives a 1-minute address afterwards.'],
 ['Motion for a Moderated Caucus', 'mod', ['topic', 'min', 'per', 'pos'], 'Maximum 20 minutes total, 2 minutes per speaker, at least two speakers. The proposer must speak.'],
 ['Motion to Introduce Draft Bill', null, ['title'], 'Log only. Debate the bill on the GSL, then use the direct voting motion.'],
 ['Motion to Introduce Unfriendly Amendment', null, [], 'Log only.'],
 ['Motion to Table Substantive Document', null, [], 'Log only.'],
 ['Motion to Move into Direct Voting Procedure', 'bill', ['title'], 'Opens voting on a draft bill: voice vote, then a division if challenged.'],
 ['Motion to Amend Speaking Time', 'speaktime', ['sec'], 'Changes the GSL speaking time.'],
 ['Motion for a Vote of No Confidence', 'noconf', [], 'Passing opens a division on whether the House retains confidence in the Prime Minister.']
];
let sel = -1;
$('dlist').innerHTML = c.delegates.map(d => `<option value="${esc(d.name)}"></option>`).join('');
$('mtype').innerHTML = '<option value="">Choose a motion</option>' + M.map((m, i) => `<option value="${i}">${i + 1}. ${esc(m[0])}</option>`).join('');
const propId = () => { const v = $('p-prop').value.trim().toLowerCase(); const d = c.delegates.find(x => x.name.toLowerCase() === v); return d ? d.id : 0; };

function select(i) {
  sel = i;
  document.querySelectorAll('[data-f]').forEach(el => el.classList.add('hide'));
  $('err').textContent = '';
  if (i < 0) { $('mnote').textContent = ''; $('add').disabled = true; return; }
  const m = M[i];
  $('mnote').textContent = m[3];
  document.querySelectorAll('[data-f]').forEach(el => el.classList.toggle('hide', !m[2].includes(el.dataset.f)));
  $('add').disabled = false; $('add').textContent = m[4] ? 'Log point' : 'Add to floor';
}
$('mtype').onchange = () => select($('mtype').value === '' ? -1 : +$('mtype').value);

const num = (id, lo, hi) => Math.min(hi, Math.max(lo, parseInt($(id).value, 10) || lo));
function getF() { return { title: $('p-title').value.trim(), topic: $('p-topic').value.trim(), min: num('p-min', 1, 20), per: num('p-per', 10, 120), sec: num('p-sec', 10, 600), pos: $('p-pos').value }; }
function detail(m, f) {
  const d = [];
  if (m[2].includes('title') && f.title) d.push(f.title);
  if (m[2].includes('topic') && f.topic) d.push(f.topic);
  if (m[2].includes('min')) d.push(f.min + ' min');
  if (m[2].includes('per')) d.push(f.per + ' s per speaker, proposer speaks ' + f.pos);
  if (m[2].includes('sec')) d.push(f.sec + ' s');
  return d.join(', ');
}
function logEntry(m, proposer, det, result) {
  c.motions.unshift({ t: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), name: m[0], who: proposer ? dname(proposer) : '', detail: det, result });
}
function sortedFloor() {
  return [...c.floor].sort((a, b) => a.idx - b.idx || b.tot - a.tot || b.spk - a.spk || a.seq - b.seq);
}

$('add').onclick = () => {
  if (sel < 0) return;
  const m = M[sel], f = getF(), prop = propId();
  if (!prop) { $('err').textContent = 'Choose a proposer from the list of delegations.'; return; }
  if (m[1] === 'mod' && f.min * 60 < 2 * f.per) { $('err').textContent = 'Total time must allow at least two speakers.'; return; }
  $('err').textContent = ''; $('p-prop').value = '';
  if (m[4]) { logEntry(m, prop, '', 'Noted'); save(); render(); return; }
  c.floor.push({ idx: sel, proposer: prop, f, seq: Date.now() + Math.random(), tot: m[2].includes('min') ? f.min * 60 : 0, spk: m[2].includes('per') ? Math.floor(f.min * 60 / f.per) : 0 });
  save(); render();
};

function render() {
  const list = sortedFloor();
  $('fempty').style.display = list.length ? 'none' : '';
  $('clear').classList.toggle('hide', !list.length);
  $('floor').innerHTML = list.map((it, i) => `<li><span><b>${esc(M[it.idx][0])}</b><br><span class="muted">${esc(dname(it.proposer))}${detail(M[it.idx], it.f) ? ' · ' + esc(detail(M[it.idx], it.f)) : ''}</span></span><button class="ghost" data-rm="${it.seq}">Remove</button></li>`).join('');
  const v = $('vbox');
  v.classList.toggle('hide', !list.length);
  if (list.length) {
    const m = M[list[0].idx];
    v.innerHTML = `<b>Now voting (${list.length} on the floor):</b> ${esc(m[0])}, proposed by ${esc(dname(list[0].proposer))}<div class="row" style="margin-top:.5rem"><button id="pass">${m[1] === 'noconf' ? 'Passes: enter division' : m[1] === 'bill' ? 'Passes: open voting' : 'Motion passes'}</button><button id="fail" class="ghost">Motion fails</button></div>`;
  }
  $('lempty').style.display = c.motions.length ? 'none' : '';
  $('log').innerHTML = c.motions.map(x => `<tr><td>${x.t}</td><td>${esc(x.name)}${x.who ? `<br><span class="muted">${esc(x.who)}${x.detail ? ' · ' + esc(x.detail) : ''}</span>` : ''}</td><td>${x.result}</td></tr>`).join('');
}
$('vbox').onclick = e => {
  const list = sortedFloor(); if (!list.length) return;
  const it = list[0], m = M[it.idx], a = m[1], f = it.f;
  if (e.target.id === 'fail') {
    logEntry(m, it.proposer, detail(m, f), 'Failed');
    c.floor = c.floor.filter(x => x !== c.floor.find(y => y.seq === it.seq));
    save(); render();
  } else if (e.target.id === 'pass') {
    const base = { proposer: it.proposer, topic: f.topic, spoken: [], queue: [], perSec: 0, last: null };
    if (a === 'mod') c.caucus = Object.assign(base, { type: 'mod', totalSec: f.min * 60, perSec: f.per, queue: f.pos === 'first' ? [it.proposer] : [], last: f.pos === 'last' ? it.proposer : null });
    else if (a === 'unmod' || a === 'party' || a === 'consult') c.caucus = Object.assign(base, { type: a, totalSec: f.min * 60 });
    else if (a === 'speaktime') c.speakingTime = f.sec;
    logEntry(m, it.proposer, detail(m, f), 'Passed');
    list.slice(1).reverse().forEach(o => logEntry(M[o.idx], o.proposer, detail(M[o.idx], o.f), 'Not reached'));
    c.floor = []; save();
    if (c.caucus && ['mod', 'unmod', 'party', 'consult'].includes(a)) location.href = 'caucus.html';
    else if (a === 'bill') location.href = 'vote.html?type=bill&title=' + encodeURIComponent(f.title);
    else if (a === 'noconf') location.href = 'vote.html?type=noconf';
    else render();
  }
};
$('floor').onclick = e => {
  const s = e.target.dataset.rm; if (!s) return;
  c.floor = c.floor.filter(x => String(x.seq) !== s); save(); render();
};
$('clear').onclick = () => { c.floor = []; save(); render(); };
render();
