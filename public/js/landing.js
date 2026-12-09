// Landing page: the Start button stays inactive until every checklist item is ticked.
const boxes = [...document.querySelectorAll('#checklist input[type=checkbox]')];
const btn = document.getElementById('start-btn');
const hint = document.getElementById('start-hint');

function update() {
  const ready = boxes.every((b) => b.checked);
  btn.classList.toggle('is-disabled', !ready);
  btn.setAttribute('aria-disabled', String(!ready));
  hint.textContent = ready ? 'You are ready to start.' : `Tick all items above to start (${boxes.filter((b) => b.checked).length} of ${boxes.length}).`;
}

btn.addEventListener('click', (e) => {
  if (btn.getAttribute('aria-disabled') === 'true') {
    e.preventDefault();
    const first = boxes.find((b) => !b.checked);
    if (first) first.focus();
  }
});
boxes.forEach((b) => b.addEventListener('change', update));
update();
