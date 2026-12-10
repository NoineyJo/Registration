// The SharePoint register: how an application becomes one row of the
// "TIN Applications Register" list. Column names here are the lists' internal
// names, created by sharepoint/setup-register.js. Keep the two in step.

import { TIN2_FIELDS } from './fields.js';

export const REGISTER_LIST = 'TIN Applications Register';
export const DOCUMENTS_LIBRARY = 'TINDocuments'; // URL name of "TIN Application Documents"

// Address of a view of the register list, or '' when no SharePoint site is set.
export function registerViewUrl(siteUrl, view = 'AllItems') {
  if (!siteUrl) return '';
  return `${siteUrl.replace(/\/+$/, '')}/Lists/TINRegister/${view}.aspx`;
}

// Workflow statuses, in order. Officers change these in SharePoint.
export const STATUSES = [
  'Submitted', 'Under Review', 'Information Requested', 'Verified', 'Approved', 'TIN Issued', 'Rejected',
];

// Readable labels for the application summary.
const LABELS = {
  reason: 'Reason for application', title: 'Title', title_other: 'Title (other)',
  last_name: 'Last name', first_name: 'First name', middle_name: 'Middle name', sex: 'Sex',
  date_of_birth: 'Date of birth', dob_approximate: 'Date of birth is approximate',
  place_of_birth: 'Place of birth', province_of_birth: 'Province of birth', nationality: 'Nationality',
  occupation: 'Occupation', marital_status: 'Marital status', maiden_name: 'Maiden name',
  mother_last_name: "Mother's last name", father_first_name: "Father's first name",
  father_last_name: "Father's last name", deceased_date: 'Date of death',
  phone1: 'Phone 1', phone2: 'Phone 2', fax: 'Fax', work_phone: 'Work phone', work_ext: 'Work extension',
  email: 'E-mail', resident: 'PNG resident', fiscal_year_type: 'Fiscal year',
  fiscal_start: 'Fiscal year start (DD/MM)', fiscal_end: 'Fiscal year end (DD/MM)',
  individual_situation: 'Individual situation', main_activity: 'Main activity',
  sole_trader_employees: 'Sole trader employees', declaration_name: 'Declaration signed by',
  declaration_agreed: 'Declaration agreed',
};
const PREFIX = {
  passport: 'Passport', nid: 'National ID', dl: "Driver's licence", bc: 'Birth certificate',
  other: 'Other ID', home: 'Home', mail: 'Mailing', foreign: 'Foreign address', bank: 'Bank',
  rep: 'Representative', business: 'Business', has: 'Has', importer: 'Importer', exporter: 'Exporter',
};
const SECTION_BREAKS = {
  reason: 'REASON', title: 'APPLICANT', phone1: 'CONTACT', passport_number: 'IDENTIFICATION',
  resident: 'RESIDENCY AND ADDRESSES', has_bank_account: 'BANK', fiscal_year_type: 'FISCAL YEAR',
  has_representative: 'REPRESENTATIVE', individual_situation: 'BUSINESS / ACTIVITY',
  declaration_name: 'DECLARATION',
};

export function fieldLabel(name) {
  if (LABELS[name]) return LABELS[name];
  const [first, ...rest] = name.split('_');
  const head = PREFIX[first] ?? first[0].toUpperCase() + first.slice(1);
  return [head, ...rest].join(' ');
}

// Every answer as "Label: value" lines, grouped by form section.
export function applicationSummary(fields) {
  const sections = [];
  for (const f of TIN2_FIELDS) {
    if (SECTION_BREAKS[f] || !sections.length) sections.push({ title: SECTION_BREAKS[f] || 'OTHER', lines: [] });
    const v = fields[f];
    if (v !== undefined && v !== null && String(v).trim() !== '') sections.at(-1).lines.push(`${fieldLabel(f)}: ${v}`);
  }
  return sections.filter((s) => s.lines.length) // empty sections are left out
    .map((s) => [`== ${s.title} ==`, ...s.lines].join('\n')).join('\n\n');
}

function fullName(f) {
  const title = f.title === 'Other' ? f.title_other : f.title;
  return [title, f.first_name, f.middle_name, f.last_name].filter(Boolean).join(' ');
}

// Dates go to SharePoint as midnight UTC, which shows as the same day in PNG.
const isoDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? `${d}T00:00:00Z` : null);
const text = (v, max = 255) => (v == null ? '' : String(v).slice(0, max));

// One register row (applicant columns only). The flow adds the status and
// received date itself and ignores any workflow column sent by a browser.
export function buildRegisterItem({ reference, fields: f, documents, siteUrl }) {
  const folderUrl = siteUrl ? `${siteUrl.replace(/\/+$/, '')}/${DOCUMENTS_LIBRARY}/${reference}` : '';
  return {
    Title: reference,
    TinType: 'TIN2 - Individual',
    Channel: 'Web portal',
    ApplicationReason: text(f.reason),
    ApplicantName: text(fullName(f)),
    LastName: text(f.last_name),
    FirstName: text(f.first_name),
    Sex: text(f.sex),
    DateOfBirth: isoDate(f.date_of_birth),
    Nationality: text(f.nationality),
    Resident: text(f.resident),
    Occupation: text(f.occupation),
    HomeProvince: text(f.home_province),
    HomeCity: text(f.home_city),
    Phone: text(f.phone1),
    Email: text(f.email),
    NIDNumber: text(f.nid_number),
    PassportNumber: text(f.passport_number),
    DLNumber: text(f.dl_number),
    BirthCertNumber: text(f.bc_number),
    IndividualSituation: text(f.individual_situation),
    BusinessName: text(f.business_name),
    DocumentCount: documents.length,
    DocumentList: documents.map((d) => `${d.type}: ${d.storedName}`).join('\n'),
    ...(folderUrl ? { DocumentsFolder: { Description: 'Open documents', Url: folderUrl } } : {}),
    ApplicationDetails: applicationSummary(f).slice(0, 60000),
  };
}

// Columns of the fallback "Register import" CSV, in the order of the list's
// "Import (paste here)" view, so rows can be pasted in grid view.
export const IMPORT_COLUMNS = [
  ['Title', 'Reference'], ['DateReceived', 'Date received'], ['TinType', 'TIN type'], ['Channel', 'Channel'],
  ['ApplicationReason', 'Reason'], ['ApplicantName', 'Applicant name'], ['LastName', 'Last name'],
  ['FirstName', 'First name'], ['Sex', 'Sex'], ['DateOfBirth', 'Date of birth'], ['Nationality', 'Nationality'],
  ['Resident', 'Resident'], ['Occupation', 'Occupation'], ['HomeProvince', 'Home province'],
  ['HomeCity', 'Home city'], ['Phone', 'Phone'], ['Email', 'E-mail'], ['NIDNumber', 'NID number'],
  ['PassportNumber', 'Passport number'], ['DLNumber', "Driver's licence number"],
  ['BirthCertNumber', 'Birth certificate number'], ['IndividualSituation', 'Individual situation'],
  ['BusinessName', 'Business name'], ['DocumentCount', 'Document count'],
];

// One CSV row for the fallback import: dates as YYYY-MM-DD.
export function importRow(row) {
  const item = buildRegisterItem({ reference: row.reference, fields: row, documents: [] });
  item.DateReceived = row.submitted_at;
  item.DocumentCount = row.document_count;
  const out = {};
  for (const [key] of IMPORT_COLUMNS) {
    let v = item[key];
    if (key === 'DateOfBirth' && v) v = v.slice(0, 10);
    if (key === 'DateReceived' && v) {
      // PNG local time, as SharePoint shows it.
      const d = new Date(new Date(v).getTime() + 10 * 3600 * 1000);
      v = d.toISOString().slice(0, 16).replace('T', ' ');
    }
    out[key] = v ?? '';
  }
  return out;
}
