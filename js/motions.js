const c = Store.load();
if (!c) location.replace('index.html');
header('motions');
c.motions = c.motions || [];
const $ = id => document.getElementById(id);
// [name, action, fields, note] in the order of SROP 3.1
const M = [
 ['Point of Personal Privilege', null, [], 'A point, not a motion. Log only.'],
 ['Point of Order', null, [], 'A point, not a motion. Log only.'],
 ['Point of Parliamentary Inquiry', null, [], 'A point, not a motion. Log only.'],
 ['Right to Reply', null, [], 'A point, not a motion. Log only.'],
 ['Motion to Adjourn/Suspend Debate', null, [], 'Log only.'],
 ['Motion to Table the Question', null, [], 'Log only.'],
 ['Motion for an Unmoderated Caucus', 'unmod', ['min'], 'Maximum 20 minutes. The mover gives a 1-minute summary afterwards.'],
 ['Motion for a Consultation of the Whole', 'consult', ['topic', 'min'], 'Maximum 20 minutes, one speaker at a time.'],
 ['Motion for a Party Caucus', 'party', ['min'], 'Maximum 20 minutes. Each party gives a 1-minute address afterwards.'],
 ['Motion for a Moderated Caucus', 'mod', ['topic', 'min', 'per'], 'Maximum 20 minutes total, 2 minutes per speaker, at least two speakers.'],
 ['Motion to Introduce Draft Bill', null, ['title'], 'Log only. Debate the bill on the GSL, then use the direct voting motion.'],
 ['Motion to Introduce Unfriendly Amendment', null, [], 'Log only.'],
 ['Motion to Table Substantive Document', null, [], 'Log only.'],
 ['Motion to Move into Direct Voting Procedure', 'bill', ['title'], 'Opens voting on a draft bill: voice vote, then a division if challenged.'],
 ['Motion to Amend Speaking Time', 'speaktime', ['sec'], 'Changes the GSL speaking time.'],
 ['Motion for a Vote of No Confidence', 'noconf', [], 'Passing opens a division on whether the House retains confidence in the Prime Minister.']
];
let sel = -1;
function renderList() {
  $('mlist').innerHTML = M.map((m, i) => `<button data-i="${i}" class="${i === sel ? 'on' : ''}"><i>${i + 1}</i>${esc(m[0])}</button>`).join('');
}
function select(i) {
  sel = i; const m = M[i];
  $('mtitle').textContent = m[0]; $('mnote').textContent = m[3]; $('err').textContent = '';
  document.querySelectorAll('[data-f]').forEach(el => el.classList.toggle('hide', !m[2].includes(el.dataset.f)));
  $('pass').disabled = $('fail').disabled = false;
  $('pass').textContent = m[1] === 'noconf' ? 'Passes: enter division' : m[1] === 'bill' ? 'Passes: open voting' : 'Motion passes';
  renderList();
}
$('mlist').onclick = e => { const b = e.target.closest('[data-i]'); if (b) select(+b.dataset.i); };
function logEntry(m, detail, result) {
  c.motions.unshift({ t: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), name: m[0], detail, result });
  Store.save(c); renderLog();
}
function renderLog() {
  $('lempty').style.display = c.motions.length ? 'none' : '';
  $('log').innerHTML = c.motions.map(x => `<tr><td>${x.t}</td><td>${esc(x.name)}${x.detail ? `<br><span class="muted">${esc(x.detail)}</span>` : ''}</td><td>${x.result}</td></tr>`).join('');
}
const num = (id, lo, hi) => Math.min(hi, Math.max(lo, parseInt($(id).value, 10) || lo));
function detail(m) {
  const f = m[2], d = [];
  if (f.includes('title') && $('p-title').value.trim()) d.push($('p-title').value.trim());
  if (f.includes('topic') && $('p-topic').value.trim()) d.push($('p-topic').value.trim());
  if (f.includes('min')) d.push(num('p-min', 1, 20) + ' min');
  if (f.includes('per')) d.push(num('p-per', 10, 120) + ' s per speaker');
  if (f.includes('sec')) d.push(num('p-sec', 10, 600) + ' s');
  return d.join(', ');
}
$('fail').onclick = () => { if (sel < 0) return; logEntry(M[sel], detail(M[sel]), 'Failed'); };
$('pass').onclick = () => {
  const m = M[sel], a = m[1], topic = $('p-topic').value.trim(), title = $('p-title').value.trim();
  const caucus = o => { c.caucus = Object.assign({ spoken: [], perSec: 0, topic: '' }, o); };
  if (a === 'mod') {
    const tot = num('p-min', 1, 20) * 60, per = num('p-per', 10, 120);
    if (tot < 2 * per) { $('err').textContent = 'Total time must allow at least two speakers.'; return; }
    caucus({ type: 'mod', topic, totalSec: tot, perSec: per });
  } else if (a === 'unmod' || a === 'party') caucus({ type: a, totalSec: num('p-min', 1, 20) * 60 });
  else if (a === 'consult') caucus({ type: 'consult', topic, totalSec: num('p-min', 1, 20) * 60 });
  else if (a === 'speaktime') c.speakingTime = num('p-sec', 10, 600);
  logEntry(m, detail(m), 'Passed');
  if (c.caucus && ['mod', 'unmod', 'party', 'consult'].includes(a)) { Store.save(c); location.href = 'caucus.html'; }
  else if (a === 'bill') location.href = 'vote.html?type=bill&title=' + encodeURIComponent(title);
  else if (a === 'noconf') location.href = 'vote.html?type=noconf';
  else if (a === 'speaktime') $('err').textContent = 'GSL speaking time is now ' + c.speakingTime + ' seconds.';
};
renderList(); renderLog();
