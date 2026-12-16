// Officer view for demo mode: lists applications saved in this browser,
// shows each one with its documents and selfie, and exports the CSV.

import { TIN2_FIELDS, pngDate } from './fields.js';
import { TIN1_FIELDS, TIN1_FORM_TYPE } from './fields-tin1.js';
import { listApplications, getApplication, clearApplications, exportCsv, exportRegisterCsv, siteMode } from './demo-store.js';
import { CONFIG } from './config.js';
import { REGISTER_LIST, registerViewUrl, tin1FieldLabel } from './register.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let objectUrls = [];

const PREFIX = { nid: 'National ID', dl: "Driver's licence", bc: 'Birth certificate', rep: 'Representative', dob: 'Date of birth', mail: 'Mailing', home: 'Home', foreign: 'Foreign', bank: 'Bank', passport: 'Passport' };
function label(name) {
  const parts = name.split('_');
  const first = PREFIX[parts[0]] ?? parts[0][0].toUpperCase() + parts[0].slice(1);
  return [first, ...parts.slice(1)].join(' ').replace(/(\D)(\d)$/, '$1 $2');
}

function fmtDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString('en-AU', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const isTin1 = (r) => r.form_type === TIN1_FORM_TYPE;
function nameOf(r) {
  if (isTin1(r)) return r.registered_name;
  return [r.title === 'Other' ? r.title_other : r.title, r.first_name, r.middle_name, r.last_name].filter(Boolean).join(' ');
}
function idSummary(r) {
  if (isTin1(r)) {
    return [['Extract', r.extract_number], ['Cert.', r.cert_number], ['Signed by', `${r.auth_name} (${r.auth_role})`]]
      .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(', ');
  }
  return [['Passport', r.passport_number], ['NID', r.nid_number], ['DL', r.dl_number], ['Birth cert.', r.bc_number], [r.other_doc_type || 'Other', r.other_doc_number]]
    .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(', ');
}

async function render() {
  const apps = await listApplications();
  $('#count').textContent = `(${apps.length})`;
  $('#empty').hidden = apps.length > 0;
  $('#rows').innerHTML = apps.map(({ row: r }) => `
    <tr>
      <td><strong>${esc(r.reference)}</strong></td>
      <td>${esc(fmtDate(r.submitted_at))}</td>
      <td><span class="pill ${isTin1(r) ? 'pill-ent' : ''}">${isTin1(r) ? 'TIN 1' : 'TIN 2'}</span></td>
      <td>${esc(nameOf(r))}</td>
      <td>${esc(isTin1(r) ? r.enterprise_type : r.date_of_birth)}</td>
      <td>${esc(idSummary(r))}</td>
      <td>${esc(r.document_count)}</td>
      <td><span class="pill">${esc(r.status)}</span></td>
      <td><button class="btn btn-small" type="button" data-ref="${esc(r.reference)}">View</button></td>
    </tr>`).join('');
}

async function showDetail(ref) {
  const app = await getApplication(ref);
  if (!app) return;
  objectUrls.forEach(URL.revokeObjectURL); objectUrls = [];
  const url = (blob) => { const u = URL.createObjectURL(blob); objectUrls.push(u); return u; };
  const r = app.row;
  $('#detail-title').textContent = `${r.reference} · ${nameOf(r)}`;
  $('#detail-selfie-label').textContent = isTin1(r) ? `Selfie of ${r.auth_name} (authorised person)` : 'Selfie';
  $('#detail-selfie').src = url(app.selfie);
  $('#detail-docs').innerHTML = app.documents.map((d) =>
    `<li><a href="${url(d.blob)}" target="_blank" rel="noopener" title="${esc(d.storedName)}">${esc(d.type)}</a><small>${esc(d.name)}</small></li>`).join('');
  const lbl = isTin1(r) ? (f) => (['reference', 'submitted_at', 'status'].includes(f) ? label(f) : tin1FieldLabel(f)) : label;
  $('#detail-fields').innerHTML = ['reference', 'submitted_at', 'status', ...(isTin1(r) ? TIN1_FIELDS : TIN2_FIELDS)]
    .filter((f) => r[f]).map((f) => `<dt>${esc(lbl(f))}</dt><dd class="pre">${esc(r[f])}</dd>`).join('');
  $('#detail').hidden = false;
  $('#detail').scrollIntoView({ behavior: 'smooth' });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ref]');
  if (b) showDetail(b.dataset.ref);
});
$('#detail-close').addEventListener('click', () => { $('#detail').hidden = true; });

function download(text, name) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('#csv-btn').addEventListener('click', async () => download(await exportCsv('TIN2'), 'tin2_individual.csv'));
$('#csv1-btn').addEventListener('click', async () => download(await exportCsv('TIN1'), 'tin1_non_individual.csv'));
$('#register-csv-btn').addEventListener('click', async () => {
  const stamp = pngDate();
  download(await exportRegisterCsv(), `register_import_${stamp}.csv`);
});

// Two clicks to clear, so a slip of the mouse doesn't delete the demo data.
let armed = null;
$('#clear-btn').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  if (!armed) {
    btn.textContent = 'Click again to delete all';
    btn.classList.add('danger');
    armed = setTimeout(() => { armed = null; btn.textContent = 'Clear demo data'; btn.classList.remove('danger'); }, 4000);
    return;
  }
  clearTimeout(armed); armed = null;
  btn.textContent = 'Clear demo data'; btn.classList.remove('danger');
  await clearApplications();
  $('#detail').hidden = true;
  render();
});

// Links to the SharePoint register, when the site has been set up for it.
if (CONFIG.sharePointSiteUrl) {
  const site = CONFIG.sharePointSiteUrl.replace(/\/+$/, '');
  const list = `${site}/Lists/TINRegister`;
  $('#register-link').href = `${list}/AllItems.aspx`;
  $('#my-link').href = `${list}/MyApplications.aspx`;
  $('#register-link').title = REGISTER_LIST;
}
siteMode().then((m) => {
  $('#server-note').hidden = m !== 'server';
  $('#register-note').hidden = !(m === 'register' && CONFIG.sharePointSiteUrl);
  // Officers work in the SharePoint register now: send them straight there.
  // Add ?stay to the address to see this page instead (e.g. for old demo data).
  const target = registerViewUrl(CONFIG.sharePointSiteUrl);
  if (m === 'register' && target && !new URLSearchParams(location.search).has('stay')) {
    $('#redirect-note').hidden = false;
    $('#redirect-link').href = target;
    location.replace(target);
  }
});
render();
