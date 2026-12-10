const c = Store.load();
if (!c) location.replace('index.html');
header('motions');
c.votes = c.votes || [];
const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search), type = q.get('type');
const noconf = type === 'noconf';
const question = noconf ? 'Whether the House retains confidence in the Prime Minister' : (q.get('title') || 'Draft bill');
$('title').textContent = noconf ? 'Vote of no confidence' : 'Vote on: ' + question;
document.title = 'MUN Control – ' + (noconf ? 'No confidence' : 'Bill vote');
const votes = {};
const show = id => ['voice', 'div', 'res'].forEach(x => $(x).classList.toggle('hide', x !== id));
function record(method, result) {
  c.votes.unshift({ t: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), question, method, result });
  Store.save(c); hist();
}
function hist() {
  $('hempty').style.display = c.votes.length ? 'none' : '';
  $('hist').innerHTML = c.votes.map(v => `<tr><td>${v.t}</td><td>${esc(v.question)}</td><td>${v.method}</td><td>${esc(v.result)}</td></tr>`).join('');
}
function counts() {
  const v = Object.values(votes);
  return { a: v.filter(x => x === 'aye').length, n: v.filter(x => x === 'nay').length };
}
function drawDiv() {
  const { a, n } = counts();
  $('tally').textContent = `Aye ${a}  ·  Nay ${n}  ·  Voted ${a + n} of ${c.delegates.length}`;
  $('rows').innerHTML = c.delegates.map(d => `<div class="vrow"><span>${esc(d.name)}</span>
    <button class="ghost ${votes[d.id] === 'aye' ? 'sel-aye' : ''}" data-id="${d.id}" data-v="aye">Aye</button>
    <button class="ghost ${votes[d.id] === 'nay' ? 'sel-nay' : ''}" data-id="${d.id}" data-v="nay">Nay</button></div>`).join('');
}
function result(method) {
  const { a, n } = counts(), tot = a + n;
  const passed = tot > 0 && ($('thr').value === 'two' ? a >= Math.ceil(tot * 2 / 3) : a > n);
  const summary = `${passed ? 'Passed' : 'Failed'} (Aye ${a}, Nay ${n})`;
  record(method, summary);
  $('rtext').textContent = noconf ? (passed ? 'The House retains confidence. ' : 'The House has lost confidence in the Prime Minister. ') + `Aye ${a}, Nay ${n}.` : summary;
  $('ract').innerHTML = (noconf && !passed ? '<button id="pm">Start 15-minute unmoderated caucus for a new Prime Minister</button>' : '') + '<a href="gsl.html"><button class="ghost">Back to GSL</button></a>';
  show('res');
}
function voiceResult(ayes) {
  record('Voice', ayes ? 'The Ayes have it' : 'The Noes have it');
  $('rtext').textContent = ayes ? 'The Ayes have it.' : 'The Noes have it.';
  $('ract').innerHTML = '<a href="gsl.html"><button class="ghost">Back to GSL</button></a>';
  show('res');
}
$('vaye').onclick = () => voiceResult(true);
$('vnay').onclick = () => voiceResult(false);
$('vdiv').onclick = () => { show('div'); drawDiv(); };
$('rows').onclick = e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  const id = b.dataset.id;
  votes[id] === b.dataset.v ? delete votes[id] : votes[id] = b.dataset.v;
  drawDiv();
};
$('decl').onclick = () => result('Division');
$('ract').onclick = e => {
  if (e.target.id !== 'pm') return;
  c.caucus = { type: 'unmod', topic: 'Selecting a new Prime Minister', totalSec: 900, perSec: 0, spoken: [] };
  Store.save(c); location.href = 'caucus.html';
};
if (noconf) { show('div'); drawDiv(); } else show('voice');
hist();
