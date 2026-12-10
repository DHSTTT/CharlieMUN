const isNew = new URLSearchParams(location.search).has('new');
if (Store.load() && !isNew) location.replace('gsl.html');
const warn = document.getElementById('warn');
if (isNew && Store.load()) warn.textContent = 'Creating a new council replaces the saved one, including all speaker counts.';
document.getElementById('f').addEventListener('submit', e => {
  e.preventDefault();
  const c = Store.create(document.getElementById('name').value, document.getElementById('del').value);
  if (!c.delegates.length) { warn.textContent = 'Add at least one delegation.'; return; }
  location.href = 'gsl.html';
});
