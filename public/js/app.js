// TIN Registration – public wizard.
// Flow: question (Individual / Enterprise) → TIN 2 form → documents → selfie → thank you.
// Enterprise opens enterprise.html (Form TIN 1, js/enterprise.js).
// Nothing is sent to the server until the taxpayer selects Next on the selfie step.

import { initFormPages } from './form-pages.js';
import { POI, poiCategory, checkPoiRule, makeReference, storedDocName, PNG_PROVINCES, OUTSIDE_PNG, provinceOfTown, OCCUPATIONS, pngDate } from './fields.js';
import { saveApplication, siteMode } from './demo-store.js';
import { buildRegisterItem, registerViewUrl } from './register.js';
import { CONFIG } from './config.js';

// Where applications go: 'server' (CSV on the server), 'register' (SharePoint
// register through Power Automate) or 'demo' (this browser only).
let mode = 'demo';
const modeReady = siteMode().then((m) => {
  mode = m;
  $$(`.${m}-only`).forEach((el) => { el.hidden = false; });
});

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const MAX_BYTES = 5 * 1024 * 1024;
const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const STEP_ORDER = ['form', 'documents', 'selfie', 'done'];

const state = {
  fields: null,          // TIN 2 answers
  docs: [],              // { id, type, file }
  selfie: null,          // { mime, data (base64) }
  submitted: false,
};

// ---------------- navigation ----------------

function showStep(name, push = true) {
  $$('.step').forEach((s) => { s.hidden = s.id !== `step-${name}`; });
  const stepper = $('#stepper');
  const idx = STEP_ORDER.indexOf(name);
  stepper.hidden = idx < 0;
  $$('li', stepper).forEach((li, i) => {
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
  const step = e.state?.step || 'type';
  if (state.submitted && step !== 'done') return showStep('done');
  // Do not allow jumping forward past an unfinished step.
  if (step === 'documents' && !state.fields) return showStep('form', false);
  if (step === 'selfie' && !state.docs.length) return showStep('documents', false);
  showStep(step, false);
});

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) showStep(go.dataset.go);
});

window.addEventListener('beforeunload', (e) => {
  if (state.fields && !state.submitted) { e.preventDefault(); e.returnValue = ''; }
});

// ---------------- step 0: question ----------------

$('#type-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const choice = $('input[name="taxpayer_type"]:checked')?.value;
  $('#type-error').hidden = !!choice;
  if (!choice) return;
  if (choice === 'enterprise') { location.href = 'enterprise.html'; return; }
  showStep('form');
});

// ---------------- step 1: TIN 2 form ----------------

const form = $('#tin2-form');
// One section at a time, with PREV / NEXT (js/form-pages.js).
const pager = initFormPages(form, {
  onBackFromFirst: () => showStep('type'),
  checkSection: (sets) => {
    applyConditions();
    if (sets.some((fs) => fs.contains($('#id-error')))) {
      const e = idProblem(); if (e) return e;
    }
    if (sets.some((fs) => fs.contains($('#situation-error')))) {
      const ok = fieldValue('individual_situation').length > 0;
      $('#situation-error').hidden = ok;
      if (!ok) return $('#situation-error');
    }
    return null;
  },
});
// Identification: at least one ID; non-PNG citizens must give a passport.
function idProblem() {
  const idError = $('#id-error');
  const nat = form.elements.nationality.value.trim();
  const needsPassport = !/^papua new guinea$|^png$/i.test(nat) && !fieldValue('id_types').includes('passport');
  idError.textContent = needsPassport
    ? 'Non-PNG citizens must provide passport details: tick Passport and enter the passport number.'
    : 'Tick at least one type of identification and enter its number.';
  idError.hidden = fieldValue('id_types').length > 0 && !needsPassport;
  return idError.hidden ? null : idError;
}

// Place of birth: towns grouped by province, plus "Other". Province of birth: the 22 provinces.
(function fillBirthPlaceLists() {
  const opt = (v, t = v) => `<option value="${v.replace(/"/g, '&quot;')}">${t}</option>`;
  $('#place-of-birth').insertAdjacentHTML('beforeend',
    Object.entries(PNG_PROVINCES).map(([prov, towns]) =>
      `<optgroup label="${prov}">${[...towns].sort().map((t) => opt(t)).join('')}</optgroup>`).join('') +
    `<optgroup label="Not listed">${opt('__other', 'Other – village, town not listed, or overseas')}</optgroup>`);
  $('#province-of-birth').insertAdjacentHTML('beforeend',
    Object.keys(PNG_PROVINCES).map((p) => opt(p)).join('') + opt(OUTSIDE_PNG));
  $('#occupation').insertAdjacentHTML('beforeend',
    Object.entries(OCCUPATIONS).map(([group, jobs]) =>
      `<optgroup label="${group}">${jobs.map((j) => opt(j)).join('')}</optgroup>`).join('') +
    `<optgroup label="Not listed">${opt('__other', 'Other – please specify')}</optgroup>`);
  // Fiscal year day / month pickers.
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  $$('[data-days]').forEach((sel) => sel.insertAdjacentHTML('beforeend', '<option value="">Day</option>' +
    Array.from({ length: 31 }, (_, i) => opt(String(i + 1).padStart(2, '0'), String(i + 1))).join('')));
  $$('[data-months]').forEach((sel) => sel.insertAdjacentHTML('beforeend', '<option value="">Month</option>' +
    MONTHS.map((m, i) => opt(String(i + 1).padStart(2, '0'), m)).join('')));
  // Province of birth is greyed out and filled in from the town chosen.
  // Only "Other" (village, unlisted town or overseas) lets the taxpayer pick it.
  const place = $('#place-of-birth');
  const prov = $('#province-of-birth');
  const blockWhenLocked = (e) => { if (prov.classList.contains('locked') && e.key !== 'Tab') e.preventDefault(); };
  prov.addEventListener('mousedown', blockWhenLocked);
  prov.addEventListener('keydown', blockWhenLocked);
  function syncProvince() {
    const other = place.value === '__other';
    const fromTown = provinceOfTown(place.value);
    if (!other) prov.value = fromTown || '';
    prov.classList.toggle('locked', !other);
    prov.tabIndex = other ? 0 : -1;
    prov.setAttribute('aria-readonly', String(!other));
    prov.options[0].textContent = other ? 'Select province…' : 'Filled in from place of birth';
    $('#province-hint').textContent = other
      ? 'Choose the province, or "Born outside Papua New Guinea".'
      : 'Filled in automatically when you choose your place of birth.';
  }
  place.addEventListener('change', syncProvince);
  syncProvince();
})();
form.elements.date_of_birth.max = pngDate();

function fieldValue(name) {
  const els = $$(`[name="${CSS.escape(name)}"]`, form);
  if (!els.length) return [];
  if (els[0].type === 'radio') return els.filter((x) => x.checked).map((x) => x.value);
  if (els[0].type === 'checkbox') return els.filter((x) => x.checked).map((x) => x.value);
  return [els[0].value];
}

// Show/hide blocks marked data-when="field=value". Hidden inputs are disabled,
// so they are not required and are not submitted.
function applyConditions() {
  $$('[data-when]', form).forEach((el) => {
    const [name, want] = el.dataset.when.split('=');
    el.hidden = !fieldValue(name).includes(want);
  });
  $$('input, select, textarea', form).forEach((inp) => {
    inp.disabled = !!inp.closest('[data-when][hidden]');
  });
  // Non-PNG citizens must give passport details.
  const nat = form.elements.nationality.value.trim();
  const pngCitizen = /^papua new guinea$|^png$/i.test(nat);
  const passportBox = $('input[name="id_types"][value="passport"]', form);
  passportBox.closest('label').classList.toggle('must-tick', !pngCitizen && nat !== '' && !passportBox.checked);
}
form.addEventListener('input', applyConditions);
form.addEventListener('change', () => {
  if (fieldValue('id_types').length) $('#id-error').hidden = true;
  if (fieldValue('individual_situation').length) $('#situation-error').hidden = true;
});
form.addEventListener('change', applyConditions);
applyConditions();

// Pre-fill the declaration name from the applicant's name (until the user edits it).
let declarationTouched = false;
form.elements.declaration_name.addEventListener('input', () => { declarationTouched = true; });
form.addEventListener('input', (e) => {
  if (declarationTouched || !['first_name', 'middle_name', 'last_name'].includes(e.target.name)) return;
  const f = form.elements;
  form.elements.declaration_name.value = [f.first_name.value, f.middle_name.value, f.last_name.value]
    .map((s) => s.trim()).filter(Boolean).join(' ');
});

function collectForm() {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; continue; }
    if (el.type === 'checkbox') {
      if (el.name === 'individual_situation') {
        out[el.name] = out[el.name] || [];
        if (el.checked) out[el.name].push(el.value);
      } else out[el.name] = el.checked ? el.value : '';
      continue;
    }
    out[el.name] = el.value.trim();
  }
  out.individual_situation = (out.individual_situation || []).join(' | ');
  // "Other" place of birth: store what the applicant typed in the place_of_birth column.
  if (out.place_of_birth === '__other') out.place_of_birth = out.place_of_birth_other || '';
  delete out.place_of_birth_other;
  if (out.occupation === '__other') out.occupation = out.occupation_other || '';
  delete out.occupation_other;
  delete out.id_types;
  // Fiscal year start / end saved as DD/MM, as on the paper form.
  for (const k of ['fiscal_start', 'fiscal_end']) {
    out[k] = out[`${k}_day`] && out[`${k}_month`] ? `${out[`${k}_day`]}/${out[`${k}_month`]}` : '';
    delete out[`${k}_day`]; delete out[`${k}_month`];
  } // the ID numbers themselves are saved; the tick boxes only open the fields
  return out;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  applyConditions();
  form.classList.add('validated');
  const errors = [];

  const idError = idProblem();
  if (idError) errors.push(idError.textContent);

  const hasSituation = fieldValue('individual_situation').length > 0;
  $('#situation-error').hidden = hasSituation;
  if (!hasSituation) errors.push('Tick at least one individual situation.');

  // Anything still wrong: open its section and point to it.
  const bad = pager.firstInvalid();
  const box = $('#form-error');
  if (bad || errors.length) {
    const target = bad || idError || $('#situation-error');
    pager.showField(target);
    box.textContent = 'Please fix the highlighted fields before continuing.';
    box.hidden = false;
    if (bad) bad.reportValidity(); else target.scrollIntoView({ block: 'center' });
    return;
  }
  box.hidden = true;
  state.fields = collectForm();
  prepareDocumentsStep();
  showStep('documents');
});

// ---------------- step 2: documents ----------------

let nextDocId = 1;

function typeOptions(selected) {
  const groups = [
    ['List A – primary identification', POI.A],
    ['List B', POI.B],
    ['List C', POI.C],
    ['Photograph', POI.PHOTO],
    ['Other', POI.OTHER],
  ];
  return '<option value="">Choose document type…</option>' + groups.map(([label, list]) =>
    `<optgroup label="${label}">${list.map((t) =>
      `<option${t === selected ? ' selected' : ''}>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}</optgroup>`).join('');
}

function addDocRow(type = '') {
  state.docs.push({ id: nextDocId++, type, file: null });
  renderDocs();
}

function fmtSize(b) { return b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`; }

function renderDocs() {
  const list = $('#doc-list');
  list.innerHTML = '';
  state.docs.forEach((d, i) => {
    const row = document.createElement('div');
    row.className = 'card doc-row';
    row.innerHTML = `
      <div class="doc-num">${i + 1}</div>
      <label>Document type<select class="doc-type">${typeOptions(d.type)}</select></label>
      <label class="file-pick">
        <span class="btn btn-small">${d.file ? 'Change file' : 'Choose file'}</span>
        <input type="file" class="doc-file" accept="application/pdf,image/jpeg,image/png">
        <span class="file-name">${d.file ? `${escapeHtml(d.file.name)} · ${fmtSize(d.file.size)}` : 'No file chosen'}</span>
      </label>
      <button type="button" class="btn btn-small btn-ghost doc-remove" aria-label="Remove document ${i + 1}">Remove</button>`;
    $('.doc-type', row).addEventListener('change', (e) => { d.type = e.target.value; updatePoiStatus(); });
    $('.doc-file', row).addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const problem = fileProblem(f);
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
  updatePoiStatus();
}

function escapeHtml(s) { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function fileProblem(f) {
  if (!OK_TYPES.includes(f.type)) return `"${f.name}" is not a PDF, JPG or PNG file.`;
  if (f.size > MAX_BYTES) return `"${f.name}" is ${fmtSize(f.size)}. Each file must be 5 MB or less.`;
  if (!f.size) return `"${f.name}" is empty.`;
  return null;
}

function showDocError(msg) { const b = $('#doc-error'); b.textContent = msg; b.hidden = false; }

function isPngCitizen() { return /^papua new guinea$|^png$/i.test(state.fields?.nationality || ''); }

function updatePoiStatus() {
  const types = state.docs.filter((d) => d.type && d.file).map((d) => d.type);
  const n = { A: 0, B: 0, C: 0, PHOTO: 0 };
  types.forEach((t) => { const c = poiCategory(t); if (c in n) n[c]++; });
  const ok = !checkPoiRule(types);
  const s = $('#poi-status');
  s.className = 'status-line ' + (ok ? 'ok' : 'pending');
  s.textContent = ok
    ? '✓ Proof of identity requirement met.'
    : `So far: ${n.A} List A, ${n.B} List B, ${n.C} List C, ${n.PHOTO} certified photograph.`;
}

function prepareDocumentsStep() {
  $('#passport-note').hidden = isPngCitizen();
  if (state.docs.length) return renderDocs();
  // Suggest a first row based on the ID numbers the applicant entered.
  const f = state.fields;
  const guess = !isPngCitizen() || f.passport_number ? 'Passport'
    : f.nid_number ? 'National ID Card'
    : f.dl_number ? "Driver's Licence (with photograph)"
    : f.bc_number ? 'Birth Certificate' : '';
  addDocRow(guess);
}

$('#add-doc').addEventListener('click', () => addDocRow());

$('#docs-next').addEventListener('click', () => {
  const filled = state.docs.filter((d) => d.file || d.type);
  if (!filled.some((d) => d.file)) return showDocError('Upload at least one supporting document.');
  const missingType = filled.find((d) => d.file && !d.type);
  if (missingType) return showDocError(`Choose a document type for "${missingType.file.name}".`);
  const missingFile = filled.find((d) => d.type && !d.file);
  if (missingFile) return showDocError(`Choose a file for "${missingFile.type}", or remove that row.`);
  const types = filled.map((d) => d.type);
  const poi = checkPoiRule(types);
  if (poi) return showDocError(poi);
  if (!isPngCitizen() && !types.includes('Passport')) return showDocError('As a non-PNG citizen you must upload a copy of your passport.');
  state.docs = filled;
  $('#doc-error').hidden = true;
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
  if (!navigator.mediaDevices?.getUserMedia) {
    return showSelfieError('This browser cannot open the camera. Use "Take or choose a photo instead".');
  }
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

// Draw a source (video or image) to a canvas at most 1024px wide and keep it as JPEG.
// Re-encoding also removes location data (EXIF) from phone photos.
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
    const regUrl = registerViewUrl(CONFIG.sharePointSiteUrl);
    if (regUrl) $('#done-register-link').href = regUrl;
    else $('.officer-next').hidden = true;
    $('#done-name').textContent = out.firstName ? `, ${out.firstName}` : '';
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

async function submitToServer() {
  const documents = await Promise.all(state.docs.map(async (d) => ({
    type: d.type, name: d.file.name, mime: d.file.type, data: await readBase64(d.file),
  })));
  const res = await fetch('api/applications/individual', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: state.fields, documents, selfie: state.selfie }),
  });
  const out = await res.json().catch(() => ({ ok: false, errors: ['The server returned an unexpected response.'] }));
  if (!res.ok || !out.ok) throw new Error((out.errors || ['Submission failed.']).join(' '));
  return out;
}

function newReference() {
  const hex = [...crypto.getRandomValues(new Uint8Array(3))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return makeReference('TIN2', hex);
}
const extOf = (mime) => ({ 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[mime] || 'bin');

// SharePoint register: one request to the Power Automate flow, which creates the
// register row and saves the documents in a folder named after the reference.
async function submitToRegister() {
  const reference = newReference();
  const documents = await Promise.all(state.docs.map(async (d, i) => ({
    type: d.type, name: d.file.name, mime: d.file.type,
    storedName: storedDocName(i, d.type, extOf(d.file.type)), data: await readBase64(d.file),
  })));
  const item = buildRegisterItem({ reference, fields: state.fields, documents, siteUrl: CONFIG.sharePointSiteUrl });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 180000);
  let res;
  try {
    res = await fetch(CONFIG.registerFlowUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference,
        item,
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
    // Our flow replies {error: "text"}; Power Automate itself replies {error: {code, message}}.
    const e = out.error;
    const detail = typeof e === 'string' ? e
      : e && (e.message || e.code) ? `the register did not accept it (error ${res.status}: ${e.code ? `${e.code} – ` : ''}${e.message || ''}).`
      : `the register did not accept it (error ${res.status}). Please try again.`;
    console.error('Register flow replied', res.status, out);
    throw new Error(detail);
  }
  return { ok: true, reference: out.reference || reference, firstName: state.fields.first_name };
}

// Same record the server would write, kept in this browser instead.
async function submitDemo() {
  const reference = newReference();
  const documents = state.docs.map((d, i) => ({
    type: d.type, name: d.file.name, mime: d.file.type,
    storedName: storedDocName(i, d.type, extOf(d.file.type)), blob: d.file,
  }));
  const selfieBytes = Uint8Array.from(atob(state.selfie.data), (c) => c.charCodeAt(0));
  const row = {
    reference,
    submitted_at: new Date().toISOString(),
    form_type: 'TIN2 - Individual',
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
  return { ok: true, reference, firstName: state.fields.first_name };
}

$('#print-btn').addEventListener('click', () => window.print());

// ---------------- start ----------------
// register.html?director comes from the enterprise checklist: a director
// without a TIN submits TIN 2 first, so skip the Individual/Enterprise question.
const directorMode = new URLSearchParams(location.search).has('director');
$('#director-note').hidden = !directorMode;
$('#done-director').hidden = !directorMode;
if (directorMode) {
  history.replaceState({ step: 'type' }, '', location.pathname + location.search);
  showStep('form');
} else {
  history.replaceState({ step: 'type' }, '', location.pathname);
  showStep('type', false);
}
