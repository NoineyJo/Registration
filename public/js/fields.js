// TIN 2 (Individual) fields, in the order they appear on the paper form.
// The CSV columns are built from this list, so the server only ever stores
// fields that are named here.

export const TIN2_FIELDS = [
  // Reason for completing this form
  'reason',
  // Full name and details of applicant
  'title', 'title_other', 'last_name', 'first_name', 'middle_name', 'sex',
  'date_of_birth', 'dob_approximate', 'place_of_birth', 'province_of_birth',
  'nationality', 'occupation', 'marital_status', 'maiden_name',
  'mother_last_name', 'father_first_name', 'father_last_name', 'deceased_date',
  'phone1', 'phone2', 'fax', 'work_phone', 'work_ext', 'email',
  // Identification
  'passport_number', 'passport_issue_date', 'passport_expiry_date',
  'passport_place_of_issue', 'passport_nationality', 'passport_issuing_authority',
  'nid_number', 'nid_issue_date', 'nid_expiry_date', 'nid_place_of_issue',
  'dl_number', 'dl_expiry_date', 'dl_place_of_issue', 'dl_issuing_authority',
  'bc_number', 'bc_issue_date', 'bc_place_of_issue', 'bc_issuing_authority',
  'other_doc_type', 'other_doc_number',
  // Residency and addresses
  'resident',
  'home_section', 'home_lot', 'home_street', 'home_city', 'home_province', 'home_country',
  'mail_po_box', 'mail_city', 'mail_province', 'mail_country', 'mail_care_of',
  'foreign_address', 'foreign_city', 'foreign_country',
  // Bank information
  'has_bank_account', 'bank_account_name', 'bank_account_number', 'bank_name',
  'bank_branch', 'bank_city',
  // Fiscal year
  'fiscal_year_type', 'fiscal_start', 'fiscal_end',
  // Representative
  'has_representative', 'rep_name', 'rep_type', 'rep_tax_agent_number', 'rep_reason',
  'rep_phone', 'rep_email', 'rep_send_correspondence', 'rep_comments',
  // Business / activity
  'individual_situation', 'main_activity', 'sole_trader_employees',
  'business_name', 'business_address', 'business_start_date', 'importer', 'exporter',
  // Declaration
  'declaration_name', 'declaration_agreed',
];

// Columns the server adds to every row.
export const META_FIELDS = [
  'reference', 'submitted_at', 'form_type', 'status',
];
export const FILE_FIELDS = [
  'document_count', 'documents', 'selfie_file', 'upload_folder',
];
export const AUDIT_FIELDS = ['client_ip', 'user_agent'];

export const TIN2_COLUMNS = [...META_FIELDS, ...TIN2_FIELDS, ...FILE_FIELDS, ...AUDIT_FIELDS];

// Proof of Identity lists from the IRC Taxpayer Guide (2016-TPG-TIN1-03).
export const POI = {
  A: ['Passport', 'National ID Card', "Driver's Licence (with photograph)"],
  B: [
    'Birth Certificate', 'Employment identification', 'Bank Card', 'Credit Card',
    'Motor Vehicle Registration', 'Bank Statement', 'Credit Card Statement',
    'Superannuation Statement', 'IBD Term Deposit Statement',
    'Receipt for Electoral Registration', 'Land Title', 'School Fee Bank Deposit Slip',
    'IPA Certificate - Business Name Extract',
  ],
  C: [
    'Payslip from Employer', 'Contract of Employment', 'Letter of confirmation of employment',
    'Professional Membership', 'Statement of Earnings', 'Termination Payout Statement',
    'P7 - Prescribed Royalty Payments Statement', 'Statutory Declaration',
    'School invoice / receipt / enrolment form', 'Loan agreement', 'Residential Lease',
    'Vehicle lease agreement', 'Dividend Withholding Tax statement / slip',
    'Political Party membership form / receipt', 'Bill of Lading', 'Purchasing agreement',
    'Import contract / agreement / receipt', 'Purchase invoice (for imports)',
    'Customs Declaration', 'PNG Telikom bill / receipt', 'Cable TV agreement / receipt',
    'Club membership form / receipt', 'Western Union Statement / Receipt',
    'Receipt for significant capital equipment', 'Certificate of registration of a business',
    "Shareholder's certificate", 'Trust Deed', 'Partnership Agreement',
    'Qualification (certificate, degree, etc.)',
  ],
  PHOTO: ['Certified photograph (Commissioner of Oaths)'],
  OTHER: ['Bank account details (additional accounts)', 'Other supporting document'],
};

export function poiCategory(type) {
  for (const [cat, list] of Object.entries(POI)) if (list.includes(type)) return cat;
  return null;
}

// Returns null when the documents meet the Taxpayer Guide's POI rule,
// otherwise a message saying what is missing.
export function checkPoiRule(types) {
  const n = { A: 0, B: 0, C: 0, PHOTO: 0 };
  for (const t of types) { const c = poiCategory(t); if (c in n) n[c]++; }
  if (n.A >= 1) return null;
  if (n.PHOTO >= 1 && ((n.B >= 2 && n.C >= 3) || (n.B >= 1 && n.C >= 5))) return null;
  return 'Proof of identity is incomplete. Upload a Passport, National ID Card or Driver\'s Licence; ' +
    'or a certified photograph with 2 List B and 3 List C documents; ' +
    'or a certified photograph with 1 List B and 5 List C documents.';
}

// ---------- CSV helpers (used by the server and by the browser demo) ----------

// Quote every cell. Stop spreadsheet formula injection (=, +, -, @) but leave
// plain phone numbers such as +675 7123 4567 untouched.
export function csvCell(v) {
  let s = v == null ? '' : String(v);
  s = s.replace(/\r\n|\r|\n/g, ' ');
  if (/^[=+\-@\t]/.test(s) && !/^\+?[\d\s()-]+$/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

export function csvLine(columns, row) {
  return columns.map((c) => csvCell(row[c])).join(',') + '\r\n';
}

export function csvHeader(columns) {
  return columns.map(csvCell).join(',') + '\r\n';
}

// Today's date in Papua New Guinea time (UTC+10, no daylight saving) as YYYY-MM-DD,
// whatever time zone the browser or server is set to.
export function pngDate(when = Date.now()) {
  return new Date(when + 10 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function makeReference(prefix, randomHex) {
  const ymd = pngDate().replace(/-/g, '');
  return `${prefix}-${ymd}-${randomHex.toUpperCase()}`;
}

// Stored file name for the n-th document, e.g. 01_National_ID_Card.pdf
export function storedDocName(index, type, ext) {
  const safe = type.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  return `${String(index + 1).padStart(2, '0')}_${safe}.${ext}`;
}

// ---------- PNG provinces and main towns (place / province of birth) ----------

// The 22 provincial-level divisions: 20 provinces, the National Capital District
// and the Autonomous Region of Bougainville. Each lists its main towns.
export const PNG_PROVINCES = {
  'Autonomous Region of Bougainville': ['Arawa', 'Buin', 'Buka', 'Panguna'],
  'Central': ['Bereina', 'Kupiano', 'Kwikila', 'Tapini'],
  'Chimbu (Simbu)': ['Gembogl', 'Gumine', 'Kerowagi', 'Kundiawa'],
  'East New Britain': ['Kokopo', 'Kerevat', 'Pomio', 'Rabaul'],
  'East Sepik': ['Ambunti', 'Angoram', 'Maprik', 'Wewak'],
  'Eastern Highlands': ['Goroka', 'Henganofi', 'Kainantu', 'Okapa'],
  'Enga': ['Laiagam', 'Porgera', 'Wabag', 'Wapenamanda'],
  'Gulf': ['Ihu', 'Kerema', 'Kikori', 'Malalaua'],
  'Hela': ['Koroba', 'Komo', 'Margarima', 'Tari'],
  'Jiwaka': ['Banz', 'Kudjip', 'Minj'],
  'Madang': ['Bogia', 'Karkar', 'Madang', 'Ramu (Walium)', 'Saidor'],
  'Manus': ['Lorengau', 'Lombrum', 'Momote'],
  'Milne Bay': ['Alotau', 'Esa\'ala', 'Losuia', 'Samarai'],
  'Morobe': ['Bulolo', 'Finschhafen', 'Kaiapit', 'Lae', 'Menyamya', 'Wau'],
  'National Capital District': ['Port Moresby'],
  'New Ireland': ['Kavieng', 'Lihir', 'Namatanai'],
  'Northern (Oro)': ['Kokoda', 'Popondetta', 'Tufi'],
  'Southern Highlands': ['Ialibu', 'Kagua', 'Mendi', 'Nipa'],
  'West New Britain': ['Bialla', 'Hoskins', 'Kandrian', 'Kimbe'],
  'West Sepik (Sandaun)': ['Aitape', 'Lumi', 'Telefomin', 'Vanimo'],
  'Western': ['Balimo', 'Daru', 'Kiunga', 'Tabubil'],
  'Western Highlands': ['Mount Hagen', 'Baiyer', 'Tambul-Nebilyer'],
};

export const OUTSIDE_PNG = 'Born outside Papua New Guinea';

export function provinceOfTown(town) {
  for (const [prov, towns] of Object.entries(PNG_PROVINCES)) if (towns.includes(town)) return prov;
  return null;
}

// ---------- Occupations (grouped for the occupation dropdown) ----------
export const OCCUPATIONS = {
  'Government & public service': [
    'Public servant', 'Local-level government officer', 'Police officer', 'Correctional services officer',
    'Defence force member (PNGDF)', 'Customs / immigration officer', 'Elected official / politician',
  ],
  'Education': [
    'Teacher – elementary / primary', 'Teacher – secondary', 'Lecturer / tutor', 'School administrator',
  ],
  'Health': [
    'Doctor', 'Nurse', 'Midwife', 'Health extension officer', 'Community health worker',
    'Pharmacist', 'Dentist', 'Laboratory technician',
  ],
  'Business, finance & administration': [
    'Business owner', 'Manager / executive', 'Accountant', 'Bank officer', 'Insurance officer',
    'Clerk / administration officer', 'Secretary / receptionist', 'Human resources officer',
    'Sales / marketing officer',
  ],
  'Legal': ['Lawyer', 'Magistrate / judge', 'Paralegal / legal officer'],
  'Engineering, ICT & science': [
    'Engineer – civil', 'Engineer – mechanical', 'Engineer – electrical', 'ICT / IT officer',
    'Surveyor', 'Architect / draftsperson', 'Scientist / researcher', 'Environmental officer',
  ],
  'Mining, oil & gas': [
    'Mine worker', 'Geologist', 'Plant / heavy equipment operator', 'Driller', 'Process / plant technician',
  ],
  'Construction & trades': [
    'Builder / carpenter', 'Electrician', 'Plumber', 'Mechanic', 'Welder / boilermaker',
    'Painter', 'Labourer',
  ],
  'Agriculture, fishing & forestry': [
    'Farmer / grower', 'Coffee / cocoa / copra grower', 'Oil palm grower', 'Livestock farmer',
    'Fisher', 'Forestry worker', 'Agricultural extension officer',
  ],
  'Transport & logistics': [
    'Driver (PMV / truck / taxi)', 'Pilot', 'Seafarer / ship crew', 'Storeman / warehouse worker',
    'Logistics / freight officer',
  ],
  'Hospitality, retail & services': [
    'Shop assistant / retail worker', 'Market vendor', 'Cook / chef', 'Hotel / hospitality worker',
    'Security guard', 'Cleaner', 'Hairdresser / beautician', 'Tour guide',
  ],
  'Church, community & media': [
    'Pastor / church worker', 'NGO / community worker', 'Journalist / media worker',
    'Artist / carver / musician',
  ],
  'Not in paid work': ['Student', 'Homemaker', 'Retired', 'Unemployed'],
};
