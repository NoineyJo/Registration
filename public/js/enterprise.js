// TIN Registration – Enterprise (Form TIN 1) wizard.
// Flow: TIN 1 form → documents → selfie of the authorised person → thank you.
// Nothing is sent until the authorised person selects "Submit application".
// The same three modes as the individual form: server (CSV), register
// (SharePoint through Power Automate) or demo (this browser only).

import { initFormPages } from './form-pages.js';
import { POI, makeReference, storedDocName, pngDate } from './fields.js';
import {
  TIN1_FORM_TYPE, TIN1_REASONS, ENTERPRISE_TYPES, AUTHORISED_ROLES, CONTACT_TITLES, LICENCE_TRADE_TYPES,
  AGENT_TAX_TYPES, BUSINESS_ACTIVITIES, subActivitiesOf, REQUIRED_ENTITY_DOCS, DOC_GROUPS, OFFICIAL_DOCS, acceptedEntityDocs, roleAllowed, ownersLabel,
  needsExtract, needsCertificate, docKey, parseDocKey, docLabel, docShortName, checkTin1Documents,
  validateTin1, packRows, SHAREHOLDER_COLS, DIRECTOR_COLS, MAX_PEOPLE, PLACE_COLS, MAX_PLACES,
} from './fields-tin1.js';
import { placeOf, townsByProvince, OTHER_TOWN, PNG } from './png-places.js';
import { saveApplication, siteMode } from './demo-store.js';
import { buildRegisterItemTin1, registerViewUrl } from './register.js';
import { CONFIG } from './config.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opt = (v, t = v, sel = false) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`;

let mode = 'demo';
const modeReady = siteMode().then((m) => {
  mode = m;
  $$(`.${m}-only`).forEach((el) => { el.hidden = false; });
});

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_DOCS = 12;
const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const STEP_ORDER = ['check', 'form', 'documents', 'selfie', 'done'];

const state = { checked: false, fields: null, docs: [], selfie: null, submitted: false };

// ---------------- navigation ----------------

function showStep(name, push = true) {
  $$('.step').forEach((s) => { s.hidden = s.id !== `step-${name}`; });
  const idx = STEP_ORDER.indexOf(name);
  $$('#stepper li').forEach((li, i) => {
    li.classList.toggle('active', i === idx);
    li.classList.toggle('complete', i < idx);
  });
  if (name !== 'selfie') stopCamera();
  if (push) history.pushState({ step: name }, '', `#${name}`);
  window.scrollTo({ top: 0, behavior: 'instant' });
  const h = $(`#step-${name} h1`);
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

window.addEventListener('popstate', (e) => {
  const step = e.state?.step || 'check';
  if (state.submitted && step !== 'done') return showStep('done');
  if (step !== 'check' && !state.checked) return showStep('check', false);
  if (step === 'documents' && !state.fields) return showStep('form', false);
  if (step === 'selfie' && !state.docs.some((d) => d.file)) return showStep('documents', false);
  showStep(step, false);
});
document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) showStep(go.dataset.go);
});
window.addEventListener('beforeunload', (e) => {
  if (state.fields && !state.submitted) { e.preventDefault(); e.returnValue = ''; }
});

// ---------------- step 0: enterprise checklist ----------------
// Every director must have a TIN. A director without one must submit Form
// TIN 2 first, so "No" blocks the enterprise application until they have.

const checkForm = $('#check-form');
function updateDirectorCheck() {
  const v = checkForm.elements.directors_tin.value;
  $('#directors-stop').hidden = v !== 'no';
  $('#check-next').disabled = v === 'no';
  if (v) $('#check-error').hidden = true;
}
checkForm.addEventListener('change', updateDirectorCheck);
checkForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = checkForm.elements.directors_tin.value;
  $('#check-error').hidden = !!v;
  if (!v || v === 'no') return;
  state.checked = true;
  showStep('form');
});

// ---------------- step 1: the form ----------------

const form = $('#tin1-form');
// One section at a time, with PREV / NEXT (js/form-pages.js).
// The same checks the server runs that involve several fields at once are
// shown on the section they belong to (e.g. a missing director TIN on
// "Owners & directors"), not only at the end. Anything else is shown at the end.
const SECTION_RULES = {
  'Contacts & tax agent': /^(Main contact|Second contact|The main contact|Tax agent)/,
  'Places of business': /^(Principal place of business|Additional place|Add the additional places|List at most \d+ additional)/,
  'Activities & bank': /^(Choose the (business activity|sub-activity|investment)|Number of employees|Investment licence|Bank)/,
  'Owners & directors': /^(Director |For director |Give the surname and given names of every director|List the |The TIN for |% ownership|Number of shares|The % ownership|List at most \d+ people)/,
  'Authorised person': /^(The authorised person (must be|cannot)|Name of the authorised|Give at least one identification|Type of the other identification)/,
};
const pager = initFormPages(form, {
  onBackFromFirst: () => showStep('check'),
  checkSection: (sets) => {
    applyConditions();
    const idError = $('#id-error');
    if (sets.some((fs) => fs.contains(idError))) {
      idError.hidden = fieldValue('auth_id_types').length > 0;
      if (!idError.hidden) return idError;
    }
    const rule = SECTION_RULES[sets[0].dataset.page];
    if (rule) {
      const errs = validateTin1(collectForm()).errors.filter((x) => rule.test(x));
      if (errs.length) {
        const box = $('#form-error');
        box.innerHTML = `Please fix the following before continuing:<ul>${errs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
        box.hidden = false;
        return box;
      }
    }
    return null;
  },
});

(function fillLists() {
  $('#reason-list').innerHTML = TIN1_REASONS.map((r, i) =>
    `<label><input type="radio" name="reason" value="${esc(r)}" required${i === 0 ? ' checked' : ''}> ${esc(r)}</label>`).join('');
  $('#enterprise-type').insertAdjacentHTML('beforeend', ENTERPRISE_TYPES.map((t) => opt(t)).join(''));
  $$('[data-titles]').forEach((s) => s.insertAdjacentHTML('beforeend', CONTACT_TITLES.map((t) => opt(t)).join('')));
  $('#business-activity').insertAdjacentHTML('beforeend', BUSINESS_ACTIVITIES.map((t) => opt(t)).join(''));
  $('#trade-type').insertAdjacentHTML('beforeend', LICENCE_TRADE_TYPES.map((t) => opt(t)).join(''));
  $('#agent-types').innerHTML = AGENT_TAX_TYPES.map((t) =>
    `<label><input type="checkbox" name="agent_tax_types" value="${esc(t)}"> ${esc(t)}</label>`).join('');
})();

// Main contact and authorised person: only the five authorised roles, and
// Trustee / Partner only for trusts / partnerships.
function fillRoles() {
  const type = form.elements.enterprise_type.value;
  $$('[data-roles]').forEach((sel) => {
    const keep = sel.value;
    sel.innerHTML = opt('', 'Select…') + AUTHORISED_ROLES.filter((r) => !type || roleAllowed(r, type))
      .map((r) => opt(r, r, r === keep)).join('');
  });
}
fillRoles();

function fieldValue(name) {
  const els = $$(`[name="${CSS.escape(name)}"]`, form);
  if (!els.length) return [];
  if (els[0].type === 'radio' || els[0].type === 'checkbox') return els.filter((x) => x.checked).map((x) => x.value);
  return [els[0].value];
}

// data-when="field=value" shows a block when the field has that value,
// data-when="field!=value" when it doesn't. Hidden inputs are disabled.
// Investment licences: only for extractive industries (business activity C).
const isExtractive = () => form.elements.main_activity.value.startsWith('C');
// Bank information: not needed for a new registration, required otherwise.
const isNewRegistration = () => fieldValue('reason')[0] === TIN1_REASONS[0];

function applyConditions() {
  if (!isExtractive()) $('input[name="has_investment_licence"][value="No"]', form).checked = true;
  $$('[data-when]', form).forEach((el) => {
    const m = el.dataset.when.match(/^([^!=]+)(!?=)(.*)$/);
    const has = fieldValue(m[1]).includes(m[3]);
    el.hidden = m[2] === '=' ? !has : has;
  });
  const type = form.elements.enterprise_type.value;
  // Which identification numbers the enterprise type needs.
  const ext = needsExtract(type); const cert = needsCertificate(type);
  form.elements.extract_number.required = ext;
  form.elements.cert_number.required = cert;
  $('[data-req-extract]').hidden = !ext;
  $('[data-req-cert]').hidden = !cert;
  // Owners table: shareholders, partners or trustees.
  const owners = ownersLabel(type);
  $$('[data-owners]').forEach((el) => { el.textContent = owners; });
  $('#public-company-wrap').hidden = type !== 'Company';
  if (type !== 'Company') form.elements.public_company.checked = false;
  const publicCo = form.elements.public_company.checked;
  $('#owners-req').textContent = owners === 'shareholders' ? '(if applicable)' : '(required: at least one)';
  $('#directors-req').textContent = type === 'Company' ? '(required: at least one)' : '(if the enterprise has directors)';
  $('#owners-table').hidden = publicCo; $('#add-owner').hidden = publicCo; $('#owners-total').hidden = publicCo;
  const docs = REQUIRED_ENTITY_DOCS[type];
  $('#type-help').textContent = !type ? ''
    : docs ? `You will need to upload: ${docs.map((g) => g.join(' or ')).join('; ')}.`
    : 'No enterprise document is mandatory for this type, but please upload any you have.';
  $$('input, select, textarea', form).forEach((inp) => {
    if (inp.closest('.people, .addr')) return; // managed by their own code
    inp.disabled = !!inp.closest('[data-when][hidden]');
  });
  // Greyed-out sections: shown but switched off.
  for (const [box, off] of [['#licence-box', !isExtractive()], ['#bank-box', isNewRegistration()]]) {
    $(box).classList.toggle('greyed', off);
    $(`${box} .greyed-note`).hidden = !off;
    if (off) $$('input, select, textarea', $(box)).forEach((inp) => { inp.disabled = true; });
  }
}
form.addEventListener('change', (e) => {
  if (e.target.name === 'enterprise_type') fillRoles();
  if (e.target.name === 'auth_id_types') $('#id-error').hidden = true;
  applyConditions();
});
form.addEventListener('input', applyConditions);
for (const n of ['business_reg_date', 'extract_issue_date', 'cert_issue_date']) form.elements[n].max = pngDate();

// "Same as main contact": show whose details will be used.
form.addEventListener('input', () => {
  const n = form.elements.main_contact_name.value.trim();
  $('#ppb-same-note').textContent = n ? `The main contact's details (${n}) will be used.` : "The main contact's details will be used.";
});

// Sub-activity: the PNGSIC classes of the business activity chosen, numbered
// 1001, 1002 … (listed under their division names).
function fillSubActivities() {
  const sel = $('#sub-activity');
  const divs = subActivitiesOf(form.elements.main_activity.value);
  const keep = sel.value;
  const n = divs.reduce((k, d) => k + d.items.length, 0);
  sel.innerHTML = !n ? opt('', 'Select the business activity first…')
    : (n > 1 ? opt('', 'Select sub-activity…') : '') + divs.map((d) =>
      `<optgroup label="${esc(d.division)}">${d.items.map((i) => opt(i.label, i.label, i.label === keep)).join('')}</optgroup>`).join('');
}
form.elements.main_activity.addEventListener('change', fillSubActivities);
fillSubActivities();

// The main contact is usually the authorised person: copy name and role until edited.
const touched = new Set();
['auth_name', 'auth_role'].forEach((n) => form.elements[n].addEventListener('input', () => touched.add(n)));
form.addEventListener('input', (e) => {
  if (e.target.name === 'main_contact_name' && !touched.has('auth_name')) form.elements.auth_name.value = e.target.value;
});
form.addEventListener('change', (e) => {
  if (e.target.name === 'main_contact_title' && !touched.has('auth_role')) form.elements.auth_role.value = e.target.value;
});

// ---------- shareholders and directors tables ----------

const PEOPLE = {
  owners: {
    table: '#owners-table', cols: [
      ['surname', 'Surname / trading name', ''], ['given', 'Given names / registered name', ''],
      ['shares', 'Number of shares', 'numeric'], ['percent', '% ownership', 'decimal'], ['tin', 'TIN', 'numeric'],
    ], rows: [],
  },
  directors: {
    table: '#directors-table', cols: [
      ['surname', 'Surname', ''], ['given', 'Given names', ''], ['tin', 'TIN or TIN 2 reference *', ''],
    ], rows: [],
  },
};

function renderPeople(kind) {
  const p = PEOPLE[kind];
  const box = $(p.table);
  box.className = 'people';
  box.innerHTML = p.rows.map((r, i) => `
    <div class="person-row" data-i="${i}">
      <div class="doc-num">${i + 1}</div>
      ${p.cols.map(([c, label, im]) => `<label>${esc(label)}<input data-col="${c}" value="${esc(r[c])}"${im ? ` inputmode="${im}"` : ''}${c === 'tin' ? (kind === 'directors' ? ' maxlength="20" placeholder="123456789 or TIN2-…" autocapitalize="characters"' : ' maxlength="9"') : ''}></label>`).join('')}
      ${kind === 'directors' ? `<label>Resident of PNG?<select data-col="resident">${['', 'Yes', 'No'].map((v) => opt(v, v || 'Select…', r.resident === v)).join('')}</select></label>` : ''}
      <button type="button" class="btn btn-small btn-ghost" data-remove aria-label="Remove row ${i + 1}">Remove</button>
    </div>`).join('') || '<p class="hint">No one listed yet.</p>';
  $$('.person-row', box).forEach((row) => {
    const r = p.rows[Number(row.dataset.i)];
    $$('[data-col]', row).forEach((inp) => inp.addEventListener('input', () => { r[inp.dataset.col] = inp.value.trim(); updateOwnersTotal(); }));
    $('[data-remove]', row).addEventListener('click', () => { p.rows.splice(Number(row.dataset.i), 1); renderPeople(kind); });
  });
  $(kind === 'owners' ? '#add-owner' : '#add-director').disabled = p.rows.length >= MAX_PEOPLE;
  updateOwnersTotal();
}
function updateOwnersTotal() {
  const total = PEOPLE.owners.rows.reduce((s, r) => s + (Number(r.percent) || 0), 0);
  const el = $('#owners-total');
  el.textContent = PEOPLE.owners.rows.length ? `Total % ownership listed: ${Math.round(total * 100) / 100}%` : '';
  el.className = `status-line ${total > 100.001 ? 'error' : 'pending'}`;
}
$('#add-owner').addEventListener('click', () => { PEOPLE.owners.rows.push({}); renderPeople('owners'); });
$('#add-director').addEventListener('click', () => { PEOPLE.directors.rows.push({}); renderPeople('directors'); });
renderPeople('owners'); renderPeople('directors');
applyConditions();

// ---------- addresses: city / town drives district, province and country ----------

const CITY_OPTIONS = opt('', 'Select city / town…') + townsByProvince().map(([prov, towns]) =>
  `<optgroup label="${esc(prov)}">${towns.map((t) => opt(t)).join('')}</optgroup>`).join('') +
  `<optgroup label="Not listed">${opt(OTHER_TOWN, 'Other – town not listed, or outside PNG')}</optgroup>`;

// A greyed-out field that the taxpayer cannot change (still submitted, unlike disabled).
function lock(el, locked) {
  el.classList.toggle('locked', locked);
  el.readOnly = locked;
  el.tabIndex = locked ? -1 : 0;
  el.setAttribute('aria-readonly', String(locked));
}
const blockLocked = (e) => { if (e.target.classList?.contains('locked') && e.key !== 'Tab') e.preventDefault(); };
form.addEventListener('mousedown', blockLocked);
form.addEventListener('keydown', blockLocked);

// box: an element holding [data-a] fields and [data-a-wrap] wrappers.
function wireAddress(box) {
  const a = (k) => $(`[data-a="${k}"]`, box);
  const wrap = (k) => $(`[data-a-wrap="${k}"]`, box);
  const show = (k, on) => { wrap(k).hidden = !on; $$('input, select', wrap(k)).forEach((x) => { x.disabled = !on; }); };
  a('city').innerHTML = CITY_OPTIONS;
  function sync() {
    const city = a('city').value;
    const other = city === OTHER_TOWN;
    const place = placeOf(city);
    show('city_other', other);
    show('district_txt', other);
    show('district_sel', !other);
    const sel = a('district_sel');
    if (place) {
      const keep = sel.value;
      sel.innerHTML = (place.districts.length > 1 ? opt('', 'Select district…') : '') +
        place.districts.map((d) => opt(d, d, d === keep)).join('');
      a('province').value = place.province;
      a('country').value = place.country;
    } else if (!other) {
      sel.innerHTML = opt('', 'Filled in from the city / town');
      a('province').value = ''; a('country').value = '';
    } else if (!a('country').value) {
      a('country').value = PNG;
    }
    lock(sel, !place || place.districts.length === 1);
    lock(a('province'), !other);
    lock(a('country'), !other);
    // Outside PNG: province (state) and district are optional.
    const inPng = !other || /^(papua new guinea|png)$/i.test(a('country').value.trim());
    a('province').required = inPng; a('district_txt').required = inPng;
    $$('.req', a('province').parentElement).concat($$('.req', wrap('district_txt'))).forEach((r) => { r.hidden = !inPng; });
  }
  a('city').addEventListener('change', sync);
  a('country').addEventListener('input', sync);
  sync();
}
// The address of an address box, as { section, lot, street, suburb, city, district, province, country }.
function readAddress(box) {
  const v = (k) => ($(`[data-a="${k}"]`, box)?.value || '').trim();
  const other = v('city') === OTHER_TOWN;
  return {
    section: v('section'), lot: v('lot'), street: v('street'), suburb: v('suburb'),
    city: other ? v('city_other') : v('city'), district: other ? v('district_txt') : v('district_sel'),
    province: v('province'), country: v('country'),
  };
}
wireAddress($('#ppb-addr'));

const PLACE_HTML = `
  <div class="addr-grid">
    <label class="row-full">Name or description <small>(e.g. Lae branch, warehouse)</small><input data-a="name"></label>
    <label class="row-start">Section No.<input data-a="section"></label>
    <label>Lot No.<input data-a="lot"></label>
    <label>Street<input data-a="street"></label>
    <label class="row-start">Suburb<input data-a="suburb"></label>
    <label data-a-wrap="district_sel">District <span class="req">*</span><select data-a="district_sel" required></select></label>
    <label data-a-wrap="district_txt" hidden>District <span class="req">*</span><input data-a="district_txt" required></label>
    <label>City / town <span class="req">*</span><select data-a="city" required></select></label>
    <label class="row-start" data-a-wrap="city_other" hidden>City / town (not listed) <span class="req">*</span><input data-a="city_other" required></label>
    <label class="row-start">Province <span class="req">*</span><input data-a="province" list="provinces" required></label>
    <label>Country <span class="req">*</span><input data-a="country" list="countries" required></label>
  </div>`;

function renumberPlaces() {
  $$('#places-list .place').forEach((p, i) => { $('.place-title', p).textContent = `Place of business ${i + 2}`; });
  $('#add-place').disabled = $$('#places-list .place').length >= MAX_PLACES;
}
function addPlace() {
  const box = document.createElement('div');
  box.className = 'place card';
  box.innerHTML = `<div class="toolbar"><h3 class="place-title"></h3>
    <button type="button" class="btn btn-small btn-ghost" data-remove>Remove</button></div>${PLACE_HTML}`;
  $('[data-remove]', box).addEventListener('click', () => { box.remove(); renumberPlaces(); });
  $('#places-list').appendChild(box);
  wireAddress(box);
  renumberPlaces();
  return box;
}
$('#add-place').addEventListener('click', () => { $('[data-a="city"]', addPlace()).focus(); });
// Answering Yes opens the first place; No leaves the list out of the form.
form.addEventListener('change', (e) => {
  if (e.target.name !== 'has_additional_places') return;
  const yes = e.target.value === 'Yes';
  if (yes && !$$('#places-list .place').length) addPlace();
  $$('#places-list input, #places-list select').forEach((x) => {
    if (!yes) x.disabled = true;
    else if (!x.closest('[data-a-wrap][hidden]')) x.disabled = false;
  });
});

function collectForm() {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled || el.closest('.people')) continue;
    if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; continue; }
    if (el.type === 'checkbox') {
      if (el.name === 'agent_tax_types' || el.name === 'auth_id_types') {
        out[el.name] = out[el.name] || [];
        if (el.checked) out[el.name].push(el.value);
      } else out[el.name] = el.checked ? el.value : '';
      continue;
    }
    out[el.name] = el.value.trim();
  }
  out.agent_tax_types = (out.agent_tax_types || []).join(' | ');
  const ppb = readAddress($('#ppb-addr'));
  for (const [k, v] of Object.entries(ppb)) out[`ppb_${k}`] = v;
  delete out.ppb_city_other;
  out.additional_places = out.has_additional_places === 'Yes'
    ? packRows($$('#places-list .place').map((p) => ({ name: ($('[data-a="name"]', p).value || '').trim(), ...readAddress(p) })), PLACE_COLS)
    : '';
  delete out.auth_id_types; // the tick boxes only open the fields; the numbers are saved
  const filled = (r) => Object.values(r).some((v) => v);
  out.shareholders = out.public_company === 'Yes' ? '' : packRows(PEOPLE.owners.rows.filter(filled), SHAREHOLDER_COLS);
  out.directors = packRows(PEOPLE.directors.rows.filter(filled), DIRECTOR_COLS);
  return out;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  applyConditions();
  form.classList.add('validated');
  const idError = $('#id-error');
  idError.hidden = fieldValue('auth_id_types').length > 0;
  const box = $('#form-error');
  const bad = pager.firstInvalid();
  if (bad || !idError.hidden) {
    pager.showField(bad || idError);
    box.textContent = 'Please fix the highlighted fields before continuing.';
    box.hidden = false;
    if (bad) bad.reportValidity(); else idError.scrollIntoView({ block: 'center' });
    return;
  }
  // The same checks the server runs (roles, tables, totals, dates…).
  const { fields, errors } = validateTin1(collectForm());
  if (errors.length) {
    box.innerHTML = `Please fix the following before continuing:<ul>${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    box.hidden = false;
    box.scrollIntoView({ block: 'center' });
    return;
  }
  box.hidden = true;
  state.fields = fields;
  prepareDocumentsStep();
  showStep('documents');
});

// ---------------- step 2: documents ----------------

let nextDocId = 1;

function typeOptions(selectedKey) {
  const type = state.fields?.enterprise_type;
  const suggested = acceptedEntityDocs(type);
  const entityOrder = [...suggested, ...DOC_GROUPS.entity.types.filter((t) => !suggested.includes(t))];
  const groups = [
    ['Enterprise documents', 'entity', entityOrder],
    ['Authorised person – List A (one is enough)', 'person', DOC_GROUPS.person.types.slice(0, 3)],
    ['Authorised person – certified photograph', 'person', POI.PHOTO],
    ['Authorised person – List B', 'person', [...B]],
    ['Authorised person – List C', 'person', [...C]],
    ['Directors, owners and officers', 'official', OFFICIAL_DOCS],
    ['Other', 'other', DOC_GROUPS.other.types],
  ];
  return opt('', 'Choose document type…') + groups.map(([label, g, list]) =>
    `<optgroup label="${esc(label)}">${list.map((t) => opt(docKey(g, t), t, docKey(g, t) === selectedKey)).join('')}</optgroup>`).join('');
}
const B = new Set(POI.B); const C = new Set(POI.C);

function addDocRow(key = '') {
  state.docs.push({ id: nextDocId++, key, file: null });
  renderDocs();
}
const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function renderDocs() {
  const list = $('#doc-list');
  list.innerHTML = '';
  state.docs.forEach((d, i) => {
    const row = document.createElement('div');
    row.className = 'card doc-row';
    row.innerHTML = `
      <div class="doc-num">${i + 1}</div>
      <label>Document type<select class="doc-type">${typeOptions(d.key)}</select></label>
      <label class="file-pick">
        <span class="btn btn-small">${d.file ? 'Change file' : 'Choose file'}</span>
        <input type="file" class="doc-file" accept="application/pdf,image/jpeg,image/png">
        <span class="file-name">${d.file ? `${esc(d.file.name)} · ${fmtSize(d.file.size)}` : 'No file chosen'}</span>
      </label>
      <button type="button" class="btn btn-small btn-ghost doc-remove" aria-label="Remove document ${i + 1}">Remove</button>`;
    $('.doc-type', row).addEventListener('change', (e) => { d.key = e.target.value; updateDocStatus(); });
    $('.doc-file', row).addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const problem = !OK_TYPES.includes(f.type) ? `"${f.name}" is not a PDF, JPG or PNG file.`
        : f.size > MAX_BYTES ? `"${f.name}" is ${fmtSize(f.size)}. Each file must be 5 MB or less.`
        : !f.size ? `"${f.name}" is empty.` : null;
      if (problem) { showDocError(problem); e.target.value = ''; return; }
      $('#doc-error').hidden = true;
      d.file = f;
      renderDocs();
    });
    $('.doc-remove', row).addEventListener('click', () => {
      state.docs = state.docs.filter((x) => x.id !== d.id);
      if (!state.docs.length) addDocRow(); else renderDocs();
    });
    list.appendChild(row);
  });
  $('#add-doc').disabled = state.docs.length >= MAX_DOCS;
  updateDocStatus();
}

function showDocError(msg) { const b = $('#doc-error'); b.innerHTML = msg; b.hidden = false; }

// Checklist: one line per requirement, ticked as documents are added.
function updateDocStatus() {
  const f = state.fields;
  if (!f) return;
  const keys = state.docs.filter((d) => d.key && d.file).map((d) => d.key);
  const types = (g) => keys.map(parseDocKey).filter((d) => d && d.group === g).map((d) => d.type);
  const items = [];
  for (const g of REQUIRED_ENTITY_DOCS[f.enterprise_type] || []) {
    items.push([g.some((t) => types('entity').includes(t)), `<strong>Enterprise:</strong> ${g.map(esc).join(' <em>or</em> ')}`]);
  }
  if (!(REQUIRED_ENTITY_DOCS[f.enterprise_type])) {
    items.push([null, `<strong>Enterprise:</strong> no document is mandatory for a ${esc(f.enterprise_type)}, but upload any you have (e.g. ${acceptedEntityDocs(f.enterprise_type).map(esc).join(', ') || 'a letter of establishment'}).`]);
  }
  const poiProblems = checkTin1Documents(f, keys);
  const poiOk = !poiProblems.some((p) => p.startsWith('Authorised person'));
  items.push([poiOk, `<strong>${esc(f.auth_name)} (authorised person):</strong> a Passport, National ID Card or Driver's Licence; or a certified photograph with 2 List B and 3 List C documents; or a certified photograph with 1 List B and 5 List C documents.`]);
  if (!['Director', 'Trustee', 'Partner'].includes(f.auth_role) && !/^Government|^Foreign Govt/.test(f.enterprise_type)) {
    items.push([!poiProblems.some((p) => p.includes('director or owner')), '<strong>A director or owner</strong> (or partner / trustee): a copy of their Passport, National ID Card or Driver\'s Licence.']);
  }
  items.push([null, 'Optional: Articles of Incorporation / Association, extra bank accounts, or a list of extra shareholders or directors.']);
  $('#doc-checklist').innerHTML = items.map(([ok, html]) =>
    `<li class="${ok === true ? 'met' : ok === false ? 'unmet' : ''}">${ok === true ? '✓ ' : ''}${html}</li>`).join('');
  const s = $('#doc-status');
  const done = !poiProblems.length;
  s.className = `status-line ${done ? 'ok' : 'pending'}`;
  s.textContent = done ? '✓ All required documents added.' : `${keys.length} document(s) added so far.`;
}

function prepareDocumentsStep() {
  if (state.docs.length) return renderDocs();
  // Suggest the first rows from what the form says.
  const f = state.fields;
  const first = (REQUIRED_ENTITY_DOCS[f.enterprise_type] || [])[0]?.[0];
  if (first) addDocRow(docKey('entity', first));
  const id = f.auth_nid_number ? 'National ID Card' : f.auth_passport_number ? 'Passport'
    : f.auth_dl_number ? "Driver's Licence (with photograph)" : '';
  addDocRow(id ? docKey('person', id) : '');
}

$('#add-doc').addEventListener('click', () => addDocRow());

$('#docs-next').addEventListener('click', () => {
  const filled = state.docs.filter((d) => d.file || d.key);
  if (!filled.some((d) => d.file)) return showDocError('Upload at least one supporting document.');
  const noType = filled.find((d) => d.file && !d.key);
  if (noType) return showDocError(`Choose a document type for "${esc(noType.file.name)}".`);
  const noFile = filled.find((d) => d.key && !d.file);
  if (noFile) return showDocError(`Choose a file for "${esc(docLabel(noFile.key))}", or remove that row.`);
  if (filled.length > MAX_DOCS) return showDocError(`Upload no more than ${MAX_DOCS} documents.`);
  const problems = checkTin1Documents(state.fields, filled.map((d) => d.key));
  if (problems.length) return showDocError(`Some documents are still needed:<ul>${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`);
  state.docs = filled;
  $('#doc-error').hidden = true;
  $('#selfie-name').textContent = state.fields.auth_name;
  showStep('selfie');
});

// ---------------- step 3: selfie ----------------

let stream = null;
const video = $('#video');
const preview = $('#selfie-preview');

function stopCamera() {
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  video.hidden = true; $('#oval').hidden = true;
  $('#cam-capture').hidden = true;
  if (!state.selfie) { $('#cam-start').hidden = false; $('#camera-empty').hidden = false; }
}
function showSelfieError(msg) { const b = $('#selfie-error'); b.textContent = msg; b.hidden = !msg; }

$('#cam-start').addEventListener('click', async () => {
  showSelfieError('');
  if (!navigator.mediaDevices?.getUserMedia) return showSelfieError('This browser cannot open the camera. Use "Take or choose a photo instead".');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    video.srcObject = stream;
    video.hidden = false; $('#oval').hidden = false;
    preview.hidden = true; $('#camera-empty').hidden = true;
    $('#cam-start').hidden = true; $('#cam-capture').hidden = false; $('#cam-retake').hidden = true;
  } catch (err) {
    showSelfieError(err.name === 'NotAllowedError'
      ? 'Camera permission was refused. Allow camera access in your browser, or use "Take or choose a photo instead".'
      : 'The camera could not be started. Use "Take or choose a photo instead".');
  }
});

// Re-encode as JPEG at most 1024px wide (also removes location data from phone photos).
function keepImage(source, w, h) {
  const scale = Math.min(1, 1024 / w);
  const canvas = $('#canvas');
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/jpeg', 0.85);
  state.selfie = { mime: 'image/jpeg', data: url.split(',')[1] };
  preview.src = url; preview.hidden = false;
  $('#camera-empty').hidden = true;
  $('#cam-retake').hidden = false; $('#cam-start').hidden = true;
  $('#selfie-next').disabled = false;
  showSelfieError('');
}
$('#cam-capture').addEventListener('click', () => {
  if (!video.videoWidth) return;
  keepImage(video, video.videoWidth, video.videoHeight);
  stopCamera();
});
$('#cam-retake').addEventListener('click', () => {
  state.selfie = null; preview.hidden = true; $('#selfie-next').disabled = true;
  $('#cam-retake').hidden = true;
  $('#cam-start').click();
});
$('#selfie-file').addEventListener('change', (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (!['image/jpeg', 'image/png'].includes(f.type)) return showSelfieError('The selfie must be a JPG or PNG photo.');
  if (f.size > 15 * 1024 * 1024) return showSelfieError('That photo is too large.');
  stopCamera();
  const img = new Image();
  img.onload = () => { keepImage(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); };
  img.onerror = () => showSelfieError('That photo could not be opened.');
  img.src = URL.createObjectURL(f);
});

function readBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

$('#selfie-next').addEventListener('click', async () => {
  if (!state.selfie) return showSelfieError('Take a selfie first.');
  const btn = $('#selfie-next');
  btn.disabled = true; $('#overlay').hidden = false; showSelfieError('');
  try {
    await modeReady;
    const out = mode === 'server' ? await submitToServer()
      : mode === 'register' ? await submitToRegister() : await submitDemo();
    state.submitted = true;
    $('#done-ref').textContent = out.reference;
    $('#done-name').textContent = state.fields.registered_name;
    const regUrl = registerViewUrl(CONFIG.sharePointSiteUrl);
    if (regUrl) $('#done-register-link').href = regUrl; else $('.officer-next').hidden = true;
    showStep('done');
    history.replaceState({ step: 'done' }, '', '#done');
  } catch (err) {
    showSelfieError(`Your application was not submitted: ${err.message === 'Failed to fetch'
      ? 'we could not reach the server. Check your internet connection and try again.' : err.message}`);
    btn.disabled = false;
  } finally {
    $('#overlay').hidden = true;
  }
});

const extOf = (mime) => ({ 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[mime] || 'bin');
function newReference() {
  const hex = [...crypto.getRandomValues(new Uint8Array(3))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return makeReference('TIN1', hex);
}

async function submitToServer() {
  const documents = await Promise.all(state.docs.map(async (d) => ({
    type: d.key, name: d.file.name, mime: d.file.type, data: await readBase64(d.file),
  })));
  const res = await fetch('api/applications/enterprise', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: state.fields, documents, selfie: state.selfie }),
  });
  const out = await res.json().catch(() => ({ ok: false, errors: ['The server returned an unexpected response.'] }));
  if (!res.ok || !out.ok) throw new Error((out.errors || ['Submission failed.']).join(' '));
  return out;
}

// SharePoint register: one request to the Power Automate flow.
async function submitToRegister() {
  const reference = newReference();
  const documents = await Promise.all(state.docs.map(async (d, i) => ({
    type: docLabel(d.key), name: d.file.name, mime: d.file.type,
    storedName: storedDocName(i, docShortName(d.key), extOf(d.file.type)), data: await readBase64(d.file),
  })));
  const item = buildRegisterItemTin1({ reference, fields: state.fields, documents, siteUrl: CONFIG.sharePointSiteUrl });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 180000);
  let res;
  try {
    res = await fetch(CONFIG.registerFlowUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference, item,
        documents: documents.map(({ storedName, mime, data }) => ({ storedName, mime, data })),
        selfie: { storedName: 'selfie.jpg', mime: state.selfie.mime, data: state.selfie.data },
      }),
      signal: ctrl.signal,
    });
  } catch (err) {
    throw new Error(err.name === 'AbortError'
      ? 'the register took too long to answer. Please try again in a few minutes.'
      : 'we could not reach the IRC register. Check your internet connection and try again.');
  } finally {
    clearTimeout(timer);
  }
  const out = await res.json().catch(() => ({}));
  if (!res.ok || out.ok === false) {
    const e = out.error;
    const detail = typeof e === 'string' ? e
      : e && (e.message || e.code) ? `the register did not accept it (error ${res.status}: ${e.code ? `${e.code} – ` : ''}${e.message || ''}).`
      : `the register did not accept it (error ${res.status}). Please try again.`;
    console.error('Register flow replied', res.status, out);
    throw new Error(detail);
  }
  return { ok: true, reference: out.reference || reference };
}

async function submitDemo() {
  const reference = newReference();
  const documents = state.docs.map((d, i) => ({
    type: docLabel(d.key), name: d.file.name, mime: d.file.type,
    storedName: storedDocName(i, docShortName(d.key), extOf(d.file.type)), blob: d.file,
  }));
  const selfieBytes = Uint8Array.from(atob(state.selfie.data), (c) => c.charCodeAt(0));
  const row = {
    reference,
    submitted_at: new Date().toISOString(),
    form_type: TIN1_FORM_TYPE,
    status: 'Submitted',
    ...state.fields,
    document_count: documents.length,
    documents: documents.map((d) => `${d.type}: ${d.storedName}`).join('; '),
    selfie_file: 'selfie.jpg',
    upload_folder: 'browser (demo mode)',
    client_ip: '',
    user_agent: navigator.userAgent.slice(0, 200),
  };
  await saveApplication({ reference, row, documents, selfie: new Blob([selfieBytes], { type: 'image/jpeg' }) });
  return { ok: true, reference };
}

$('#print-btn').addEventListener('click', () => window.print());

history.replaceState({ step: 'check' }, '', location.pathname);
showStep('check', false);
