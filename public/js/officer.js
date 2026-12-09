// Officer view for demo mode: lists applications saved in this browser,
// shows each one with its documents and selfie, and exports the CSV.

import { TIN2_FIELDS } from './fields.js';
import { listApplications, getApplication, clearApplications, exportCsv, serverAvailable } from './demo-store.js';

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

function idSummary(r) {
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
      <td>${esc([r.title === 'Other' ? r.title_other : r.title, r.first_name, r.middle_name, r.last_name].filter(Boolean).join(' '))}</td>
      <td>${esc(r.date_of_birth)}</td>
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
  $('#detail-title').textContent = `${r.reference} · ${r.first_name} ${r.last_name}`;
  $('#detail-selfie').src = url(app.selfie);
  $('#detail-docs').innerHTML = app.documents.map((d) =>
    `<li><a href="${url(d.blob)}" target="_blank" rel="noopener" title="${esc(d.storedName)}">${esc(d.type)}</a><small>${esc(d.name)}</small></li>`).join('');
  $('#detail-fields').innerHTML = ['reference', 'submitted_at', 'status', ...TIN2_FIELDS]
    .filter((f) => r[f]).map((f) => `<dt>${esc(label(f))}</dt><dd>${esc(r[f])}</dd>`).join('');
  $('#detail').hidden = false;
  $('#detail').scrollIntoView({ behavior: 'smooth' });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ref]');
  if (b) showDetail(b.dataset.ref);
});
$('#detail-close').addEventListener('click', () => { $('#detail').hidden = true; });

$('#csv-btn').addEventListener('click', async () => {
  const blob = new Blob([await exportCsv()], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'tin2_individual.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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

serverAvailable().then((ok) => { $('#server-note').hidden = !ok; });
render();
