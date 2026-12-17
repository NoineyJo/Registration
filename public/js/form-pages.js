// Shows a long form one section at a time, with PREV and NEXT buttons.
//
// Each top-level <fieldset class="card"> with a data-page="Title" attribute
// starts a new section; fieldsets without it join the section before them.
// NEXT checks only the fields of the current section. On the last section,
// NEXT submits the form, so the page's own submit handler (full checks, then
// the Documents step) still runs exactly as before.
//
// Options:
//   onBackFromFirst()  what PREV does on the first section (e.g. back a step)
//   checkSection(fieldsets) extra checks; return an element to show, or null
//                      (return the #form-error box after filling it in to show your own message)
//   nextLabel          label of NEXT on the last section

const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initFormPages(form, { onBackFromFirst, checkSection = () => null, nextLabel = 'Next →' } = {}) {
  const pages = [];
  for (const fs of $$(':scope > fieldset.card', form)) {
    if (fs.dataset.page || !pages.length) pages.push({ title: fs.dataset.page || 'Details', sets: [] });
    pages.at(-1).sets.push(fs);
  }
  let current = 0;
  let furthest = 0;

  // Section list at the top of the form.
  const nav = document.createElement('nav');
  nav.className = 'form-pages';
  nav.setAttribute('aria-label', 'Form sections');
  form.prepend(nav);

  // PREV / NEXT at the bottom.
  const actions = form.querySelector('[data-pager]');
  actions.innerHTML = `
    <button class="btn" type="button" data-prev>← Prev</button>
    <span class="pager-count" aria-live="polite"></span>
    <button class="btn btn-primary" type="button" data-next>Next →</button>`;
  const prevBtn = actions.querySelector('[data-prev]');
  const nextBtn = actions.querySelector('[data-next]');
  const errorBox = form.querySelector('#form-error');

  function render() {
    // Folder-style tabs: the current section is highlighted; sections already
    // reached can be clicked; later ones are greyed until the taxpayer gets there.
    nav.innerHTML = `<div class="form-tabs" role="tablist">${pages.map((p, i) => `<button type="button" role="tab"
        class="form-tab${i === current ? ' active' : ''}" data-page-go="${i}"
        aria-selected="${i === current}"${i > furthest ? ' disabled title="Complete the earlier sections first"' : ''}>${esc(p.title)}</button>`).join('')}</div>`;
    nav.querySelector('.form-tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    pages.forEach((p, i) => p.sets.forEach((fs) => { fs.hidden = i !== current; }));
    actions.querySelector('.pager-count').textContent = `${current + 1} / ${pages.length}`;
    nextBtn.textContent = current === pages.length - 1 ? nextLabel : 'Next →';
    prevBtn.hidden = current === 0 && !onBackFromFirst;
  }

  function go(i, focus = true) {
    current = Math.max(0, Math.min(pages.length - 1, i));
    furthest = Math.max(furthest, current);
    if (errorBox) errorBox.hidden = true;
    render();
    if (focus) {
      form.closest('.step')?.scrollIntoView({ block: 'start' });
      window.scrollTo({ top: 0, behavior: 'instant' });
      const legend = pages[current].sets[0].querySelector('legend');
      if (legend) { legend.tabIndex = -1; legend.focus({ preventScroll: true }); }
    }
  }

  // Checks the visible, enabled fields of the current section.
  function sectionValid() {
    form.classList.add('validated');
    const sets = pages[current].sets;
    for (const fs of sets) {
      for (const el of $$('input, select, textarea', fs)) {
        if (el.disabled || el.closest('[hidden]')) continue;
        if (!el.checkValidity()) {
          showError('Please complete the highlighted fields in this section.');
          el.reportValidity();
          return false;
        }
      }
    }
    const extra = checkSection(sets);
    if (extra) {
      // checkSection may fill in the error box itself and return it.
      if (extra !== errorBox) showError('Please complete the highlighted fields in this section.');
      extra.scrollIntoView({ block: 'center' });
      return false;
    }
    return true;
  }
  function showError(msg) { if (errorBox) { errorBox.textContent = msg; errorBox.hidden = false; } }

  function next() {
    if (!sectionValid()) return;
    if (current < pages.length - 1) go(current + 1);
    else form.requestSubmit();
  }

  nextBtn.addEventListener('click', next);
  prevBtn.addEventListener('click', () => (current === 0 ? onBackFromFirst?.() : go(current - 1)));
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page-go]');
    if (b && !b.disabled && Number(b.dataset.pageGo) !== current) go(Number(b.dataset.pageGo));
  });
  // Enter in a text box moves to the next section instead of submitting early.
  form.addEventListener('submit', (e) => {
    if (current < pages.length - 1) { e.preventDefault(); e.stopImmediatePropagation(); next(); }
  });
  // Shows the section that holds a field (used when the full check finds a problem).
  function showField(el) {
    const i = pages.findIndex((p) => p.sets.some((fs) => fs.contains(el)));
    if (i >= 0 && i !== current) go(i, false);
    return i;
  }
  // The first field of the whole form that fails the browser's checks.
  function firstInvalid() {
    return $$('input, select, textarea', form).find((el) => !el.disabled
      && !(el.closest('[hidden]') && !pages.some((p) => p.sets.includes(el.closest('[hidden]')))) && !el.checkValidity());
  }

  render();
  return { go, showField, firstInvalid, get current() { return current; }, pages };
}
