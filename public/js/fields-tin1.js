// TIN 1 (Non-Individual / Enterprise) fields and rules, in the order of the
// paper form 2016-03-17-TIN1 and the Taxpayer Guide 2016-TPG-TIN1-03.
// Used by the browser (enterprise.js) and by the server, so both apply the
// same checks. The CSV columns are built from TIN1_FIELDS.

import { POI, checkPoiRule, pngDate, META_FIELDS, FILE_FIELDS, AUDIT_FIELDS } from './fields.js';
import { placeOf, PNG } from './png-places.js';

export const TIN1_FIELDS = [
  // Reason for completing this form
  'reason', 'existing_tin', 'modification_details',
  // Enterprise information
  'main_enterprise', 'registered_name', 'trading_name', 'enterprise_type',
  'business_reg_date', 'activity_start_date', 'close_date',
  // Contact information
  'main_contact_name', 'main_contact_title', 'main_contact_email',
  'main_contact_phone1', 'main_contact_phone2', 'main_contact_fax',
  'second_contact_name', 'second_contact_email', 'second_contact_title', 'second_contact_title_other',
  'second_contact_phone1', 'second_contact_phone2', 'second_contact_fax',
  // Tax agent
  'has_tax_agent', 'agent_name', 'agent_number', 'agent_contact_name', 'agent_email', 'agent_phone',
  'agent_tax_types', 'agent_tax_types_other',
  // Enterprise identification
  'extract_number', 'extract_issue_date', 'extract_expiry_date', 'extract_place_of_issue', 'extract_issuing_authority',
  'cert_number', 'cert_issue_date', 'cert_expiry_date', 'cert_place_of_issue', 'cert_issuing_authority',
  // Principal place of business
  'ppb_section', 'ppb_lot', 'ppb_street', 'ppb_suburb', 'ppb_city', 'ppb_province', 'ppb_district', 'ppb_country',
  'ppb_po_box', 'ppb_care_of',
  'ppb_contact_same', 'ppb_contact_name', 'ppb_contact_email', 'ppb_contact_title', 'ppb_contact_title_other',
  'ppb_contact_phone1', 'ppb_contact_phone2', 'ppb_contact_fax',
  // Additional places of business
  'has_additional_places', 'additional_place_count', 'additional_places',
  // Enterprise activities
  'main_activity', 'sub_activity', 'number_of_employees',
  // Investment licence
  'has_investment_licence', 'licence_number', 'licence_trade_type', 'licence_start_date', 'licence_end_date',
  // Bank information
  'has_bank_account', 'bank_account_name', 'bank_account_number', 'bank_name', 'bank_branch',
  'bank_address', 'bank_city', 'bank_province',
  // Shareholders / partners / trustees, and directors
  'public_company', 'shareholder_count', 'shareholders', 'director_count', 'directors',
  // Authorised person and identification
  'auth_name', 'auth_role', 'auth_png_citizen',
  'auth_passport_number', 'auth_passport_expiry_date', 'auth_passport_nationality',
  'auth_nid_number', 'auth_nid_expiry_date',
  'auth_dl_number', 'auth_dl_place_of_issue',
  'auth_bc_number', 'auth_bc_place_of_issue',
  'auth_other_doc_type', 'auth_other_doc_number',
  // Declaration
  'declaration_agreed',
];

export const TIN1_COLUMNS = [...META_FIELDS, ...TIN1_FIELDS, ...FILE_FIELDS, ...AUDIT_FIELDS];
export const TIN1_FORM_TYPE = 'TIN1 - Non-Individual';

export const TIN1_REASONS = [
  'Register an enterprise as a taxpayer',
  'Change contact or other registration details for an enterprise',
  'Close an enterprise taxpayer file (e.g. winding up)',
  'Request a re-print of TIN certificate',
];

// The form's 12 types plus the three the Taxpayer Guide adds.
export const ENTERPRISE_TYPES = [
  'Association (including Clubs)', 'Authorised Superannuation Fund', 'Business Group',
  'Church / Religious Organisation', 'Company', 'Co-operative Society',
  'Foreign Aid Organisation / NGO', 'Foreign Govt Body (incl. Embassy)',
  'Government Department (including Public Authority)', 'Incorporated Land Group',
  'Joint Venture', 'Partnership', 'Savings & Loan Society', 'Trust', 'Unit Trust',
];

// Only these five may be the main contact or sign the form (Taxpayer Guide).
export const AUTHORISED_ROLES = ['Public Officer', 'Director', 'General Manager', 'Trustee', 'Partner'];
export const CONTACT_TITLES = [
  'Accountant', 'Administrative Manager', 'C.E.O.', 'C.F.O.', 'Financial Officer', 'General Manager',
  'Lawyer', 'Manager', 'Managing Director', 'Owner', 'President', 'Principal Partner', 'Other',
];
// Major business activity categories: the major divisions of the PNG Standard
// Industrial Classification (PNGSIC), as listed in "Major Business Activity Categories".
export const BUSINESS_ACTIVITIES = [
  'A - AGRICULTURE, HUNTING AND FORESTRY',
  'B - FISHING',
  'C - MINING AND QUARRYING',
  'D - MANUFACTURING',
  'E - ELECTRICITY, GAS AND WATER SUPPLY',
  'F - CONSTRUCTION',
  'G - WHOLESALE and RETAIL TRADE, SALE and REPAIR of MOTOR VEHICLES, MOTOR CYCLES, PERSONAL AND HOUSEHOLD GOODS',
  'H - HOTELS AND RESTAURANTS',
  'I - TRANSPORT, STORAGE AND COMMUNICATIONS',
  'J - FINANCIAL INTERMEDIATION',
  'K - REAL ESTATE, RENTING AND BUSINESS SERVICE ACTIVITIES',
  'L - PUBLIC ADMINISTRATION AND DEFENCE, COMPULSORY SOCIAL SECURITY',
  'M - EDUCATION',
  'N - HEALTH AND SOCIAL WORK',
  'O - OTHER COMMUNITY, SOCIAL AND PERSONAL SERVICE ACTIVITIES',
  'P - PRIVATE HOUSEHOLDS WITH EMPLOYED PERSONS',
  'Q - EXTRA-TERRITORIAL ORGANIZATIONS AND BODIES',
];
// Sub-major groups (2-digit divisions) of each category, from PNGSIC-2000 Part I
// "Broad structure by major divisions and sub-major groups" (spelling corrected).
export const SUB_ACTIVITIES = {
  A: ['01 - AGRICULTURE, HUNTING AND RELATED SERVICE ACTIVITIES', '02 - FORESTRY, LOGGING AND RELATED SERVICE ACTIVITIES'],
  B: ['05 - AQUATIC'],
  C: ['10 - MINING OF COAL', '11 - EXTRACTION OF CRUDE PETROLEUM AND NATURAL GAS AND RELATED SERVICES',
    '12 - MINING OF URANIUM AND THORIUM ORES', '13 - MINING OF METALS', '14 - OTHER MINING AND QUARRYING'],
  D: ['15 - MANUFACTURE OF FOOD PRODUCTS AND BEVERAGES', '16 - MANUFACTURE OF TOBACCO PRODUCTS',
    '17 - MANUFACTURE OF TEXTILES', '18 - MANUFACTURE OF WEARING APPAREL, DRESSING AND DYEING OF FUR',
    '19 - TANNING AND DRESSING OF LEATHER, MANUFACTURE OF LUGGAGE, HANDBAGS, SADDLERY, HARNESS AND FOOTWEAR',
    '20 - MANUFACTURE OF WOOD AND OF PRODUCTS OF WOOD AND CORK, EXCEPT FURNITURE; MANUFACTURE OF ARTICLES OF STRAW AND PLAITING MATERIALS',
    '21 - MANUFACTURE OF PAPER AND PAPER PRODUCTS', '22 - PUBLISHING, PRINTING AND REPRODUCTION OF RECORDED MEDIA',
    '23 - MANUFACTURE OF COKE, REFINED PETROLEUM PRODUCTS AND NUCLEAR FUEL', '24 - MANUFACTURE OF CHEMICALS AND CHEMICAL PRODUCTS',
    '25 - MANUFACTURE OF RUBBER AND PLASTICS', '26 - MANUFACTURE OF OTHER NON-METALLIC MINERAL PRODUCTS',
    '27 - MANUFACTURE OF BASIC METALS', '28 - MANUFACTURE OF FABRICATED METAL PRODUCTS, EXCEPT MACHINERY AND EQUIPMENT',
    '29 - MANUFACTURE OF MACHINERY AND EQUIPMENT N.E.C.', '30 - MANUFACTURE OF OFFICE, ACCOUNTING AND COMPUTING MACHINERY',
    '31 - MANUFACTURE OF ELECTRICAL MACHINERY AND APPARATUS N.E.C.',
    '32 - MANUFACTURE OF RADIO, TELEVISION AND COMMUNICATION EQUIPMENT AND APPARATUS',
    '33 - MANUFACTURE OF MEDICAL, PRECISION AND OPTICAL INSTRUMENTS, WATCHES AND CLOCKS',
    '34 - MANUFACTURE OF MOTOR VEHICLES, TRAILERS AND SEMI-TRAILERS', '35 - MANUFACTURE OF OTHER TRANSPORT EQUIPMENT',
    '36 - MANUFACTURE OF FURNITURE; MANUFACTURING N.E.C.', '37 - RECYCLING'],
  E: ['40 - ELECTRICITY, GAS, STEAM AND HOT WATER SUPPLY', '41 - COLLECTION, PURIFICATION AND DISTRIBUTION OF WATER'],
  F: ['45 - CONSTRUCTION'],
  G: ['50 - SALE, MAINTENANCE AND REPAIR OF MOTOR VEHICLES AND MOTORCYCLES; RETAIL SALE OF AUTOMOTIVE FUEL',
    '51 - WHOLESALE TRADE AND COMMISSION TRADE, EXCEPT OF MOTOR VEHICLES AND MOTORCYCLES',
    '52 - RETAIL TRADE, EXCEPT OF MOTOR VEHICLES AND MOTORCYCLES; REPAIR OF PERSONAL AND HOUSEHOLD GOODS'],
  H: ['55 - HOTELS AND RESTAURANTS'],
  I: ['60 - LAND TRANSPORT; TRANSPORT VIA PIPELINES', '61 - WATER TRANSPORT', '62 - AIR TRANSPORT',
    '63 - SUPPORTING AND AUXILIARY TRANSPORT ACTIVITIES; ACTIVITIES OF TRAVEL AGENTS', '64 - POST AND TELECOMMUNICATIONS'],
  J: ['65 - FINANCIAL INTERMEDIATION, EXCEPT INSURANCE AND PENSION FUNDING',
    '66 - INSURANCE AND PENSION FUNDING, EXCEPT COMPULSORY SOCIAL SECURITY', '67 - ACTIVITIES AUXILIARY TO FINANCIAL INTERMEDIATION'],
  K: ['70 - REAL ESTATE ACTIVITIES',
    '71 - RENTING OF MACHINERY AND EQUIPMENT WITHOUT OPERATOR AND OF PERSONAL AND HOUSEHOLD GOODS',
    '72 - COMPUTER AND RELATED ACTIVITIES', '73 - RESEARCH AND DEVELOPMENT', '74 - OTHER BUSINESS ACTIVITIES'],
  L: ['75 - PUBLIC ADMINISTRATION AND DEFENCE; COMPULSORY SOCIAL SECURITY'],
  M: ['80 - EDUCATION'],
  N: ['85 - HEALTH AND SOCIAL WORK'],
  O: ['90 - SEWAGE AND REFUSE DISPOSAL, SANITATION AND SIMILAR ACTIVITIES', '91 - ACTIVITIES OF MEMBERSHIP ORGANIZATIONS N.E.C.',
    '92 - RECREATIONAL, CULTURAL AND SPORTING ACTIVITIES', '93 - OTHER SERVICES'],
  P: ['95 - PRIVATE HOUSEHOLDS WITH EMPLOYED PERSONS'],
  Q: ['99 - EXTRA-TERRITORIAL ORGANIZATIONS AND BODIES'],
};
// The sub-activities for a business activity ("I - TRANSPORT…" → the I list).
export function subActivitiesOf(activity) { return SUB_ACTIVITIES[String(activity || '').charAt(0)] || []; }

export const LICENCE_TRADE_TYPES = ['Gas', 'Mining - Non-Precious Metals', 'Mining - Precious Metals', 'Oil'];
export const AGENT_TAX_TYPES = ['Income Tax', 'G.S.T.', 'Salary or Wages Tax', 'Other'];

const isTrust = (t) => t === 'Trust' || t === 'Unit Trust';
// Trustee only for trusts, Partner only for partnerships (Taxpayer Guide).
export function roleAllowed(role, type) {
  if (role === 'Trustee') return isTrust(type);
  if (role === 'Partner') return type === 'Partnership';
  return AUTHORISED_ROLES.includes(role);
}

// What the shareholder table is called for each type.
export function ownersLabel(type) {
  if (type === 'Partnership') return 'partners';
  if (isTrust(type)) return 'trustees';
  return 'shareholders';
}

// ---------- documents ----------

// Enterprise documents (Taxpayer Guide, "POI requirements for non-individuals").
export const ENTITY_DOCS = [
  'Company Extract (IPA)',
  'Certificate of Incorporation (IPA or DCI)',
  'Certificate of Incorporation – foreign country',
  'Certificate of Incorporation of Association',
  'Certificate of Registration & Incorporation',
  'Certificate of Incorporation of Business',
  'Business Name Extract',
  'Certificate of Registration of Business Name',
  'Partnership Agreement',
  'Trust Deed',
  'Joint Venture Agreement',
  'Articles of Incorporation / Association (constitution)',
  'Previous TFN document',
  'Investment licence',
];

// For each type, the groups of documents that are mandatory: at least one
// document from every group. "Conditional" items (Company) form one group of
// alternatives. Types not listed have no mandatory enterprise document.
export const REQUIRED_ENTITY_DOCS = {
  'Association (including Clubs)': [['Certificate of Incorporation of Association'], ['Company Extract (IPA)']],
  'Authorised Superannuation Fund': [['Certificate of Incorporation (IPA or DCI)'], ['Certificate of Registration & Incorporation'], ['Company Extract (IPA)']],
  'Business Group': [['Certificate of Incorporation of Business'], ['Company Extract (IPA)']],
  'Company': [['Certificate of Incorporation (IPA or DCI)', 'Certificate of Incorporation – foreign country']],
  'Co-operative Society': [['Certificate of Incorporation (IPA or DCI)']],
  'Incorporated Land Group': [['Certificate of Incorporation of Business'], ['Company Extract (IPA)']],
  'Joint Venture': [['Joint Venture Agreement']],
  'Partnership': [['Partnership Agreement']],
  'Trust': [['Trust Deed']],
  'Unit Trust': [['Trust Deed']],
};

// Documents the Guide accepts for each type (shown as suggestions).
export const ACCEPTED_ENTITY_DOCS = {
  'Company': ['Company Extract (IPA)', 'Certificate of Incorporation (IPA or DCI)', 'Certificate of Incorporation – foreign country', 'Previous TFN document'],
  'Church / Religious Organisation': ['Certificate of Incorporation of Association', 'Previous TFN document'],
  'Foreign Aid Organisation / NGO': ['Certificate of Incorporation of Association', 'Previous TFN document'],
  'Foreign Govt Body (incl. Embassy)': ['Previous TFN document'],
  'Government Department (including Public Authority)': ['Certificate of Incorporation (IPA or DCI)', 'Company Extract (IPA)', 'Previous TFN document'],
  'Joint Venture': ['Joint Venture Agreement', 'Certificate of Incorporation (IPA or DCI)'],
  'Partnership': ['Partnership Agreement', 'Business Name Extract', 'Certificate of Registration of Business Name', 'Previous TFN document'],
  'Savings & Loan Society': ['Certificate of Incorporation (IPA or DCI)', 'Company Extract (IPA)', 'Previous TFN document'],
};
export function acceptedEntityDocs(type) {
  const req = (REQUIRED_ENTITY_DOCS[type] || []).flat();
  return [...new Set([...req, ...(ACCEPTED_ENTITY_DOCS[type] || [])])];
}

// Identification of a director / owner / partner / trustee other than the signer.
export const OFFICIAL_DOCS = [
  'Director or owner – ID (Passport, NID or Driver\'s Licence)',
  'Partner – ID (Passport, NID or Driver\'s Licence)',
  'Trustee – ID (Passport, NID or Driver\'s Licence)',
  'Public Officer – ID (Passport, NID or Driver\'s Licence)',
  'Director – TIN 2 application or statutory declaration',
];
const OWNER_IDS = OFFICIAL_DOCS.slice(0, 3);
// Types with no owners or directors to identify.
const NO_OWNERS = ['Government Department (including Public Authority)', 'Foreign Govt Body (incl. Embassy)'];

// Document groups: the value saved for each document is "group::type".
export const DOC_GROUPS = {
  entity: { label: 'Enterprise document', short: 'ENT', types: ENTITY_DOCS },
  person: { label: 'Authorised person\'s ID', short: 'AUTH', types: [...POI.A, ...POI.B, ...POI.C, ...POI.PHOTO] },
  official: { label: 'Directors / owners', short: 'OFF', types: OFFICIAL_DOCS },
  other: { label: 'Other', short: 'OTH', types: ['Bank account details (additional accounts)', 'Shareholder / director list (extra names)', 'Other supporting document'] },
};

export function docKey(group, type) { return `${group}::${type}`; }
export function parseDocKey(key) {
  const i = String(key || '').indexOf('::');
  if (i < 0) return null;
  const group = key.slice(0, i); const type = key.slice(i + 2);
  return DOC_GROUPS[group]?.types.includes(type) ? { group, type } : null;
}
// Readable label, e.g. "Authorised person's ID: Passport".
export function docLabel(key) {
  const d = parseDocKey(key);
  if (!d) return String(key);
  return d.group === 'official' || d.group === 'other' ? d.type : `${DOC_GROUPS[d.group].label}: ${d.type}`;
}
export function docShortName(key) {
  const d = parseDocKey(key);
  return d ? `${DOC_GROUPS[d.group].short} ${d.type}` : 'Document';
}

// Returns a list of what is missing (empty when the documents are complete).
export function checkTin1Documents(fields, keys) {
  const docs = keys.map(parseDocKey);
  const problems = [];
  if (docs.some((d) => !d)) problems.push('Choose a document type for every upload.');
  const ok = docs.filter(Boolean);
  const entity = ok.filter((d) => d.group === 'entity').map((d) => d.type);
  for (const group of REQUIRED_ENTITY_DOCS[fields.enterprise_type] || []) {
    if (!group.some((t) => entity.includes(t))) {
      problems.push(`For a ${fields.enterprise_type}, upload the ${group.join(' or the ')}.`);
    }
  }
  const poi = checkPoiRule(ok.filter((d) => d.group === 'person').map((d) => d.type));
  if (poi) problems.push(`Authorised person: ${poi}`);
  const signerIsOwner = ['Director', 'Trustee', 'Partner'].includes(fields.auth_role);
  if (!signerIsOwner && !NO_OWNERS.includes(fields.enterprise_type)
      && !ok.some((d) => d.group === 'official' && OWNER_IDS.includes(d.type))) {
    problems.push('Upload the identification of at least one director or owner (or partner / trustee), as the authorised person is not one.');
  }
  return problems;
}

// ---------- shareholders and directors ----------
// Kept as text, one line per person, so they fit one CSV cell and one register field:
//   shareholders: "Surname / trading name | Given names / registered name | shares | % | TIN"
//   directors:    "Surname | Given names | TIN | Resident"
export const MAX_PEOPLE = 20;
export function packRows(rows, cols) {
  return rows.map((r, i) => `${i + 1}. ${cols.map((c) => String(r[c] ?? '').replace(/[|\r\n]+/g, ' ').trim()).join(' | ')}`).join('\n');
}
export function unpackRows(text, cols) {
  return String(text || '').split('\n').filter((l) => l.trim()).map((l) => {
    const parts = l.replace(/^\d+\.\s*/, '').split('|').map((s) => s.trim());
    return Object.fromEntries(cols.map((c, i) => [c, parts[i] ?? '']));
  });
}
export const SHAREHOLDER_COLS = ['surname', 'given', 'shares', 'percent', 'tin'];
export const DIRECTOR_COLS = ['surname', 'given', 'tin', 'resident'];

// ---------- validation (browser and server) ----------

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIN = /^\d{9}$/;
const LONG_FIELDS = new Set(['shareholders', 'directors', 'modification_details', 'additional_places']);

// ---------- addresses ----------
// Additional places of business, one line each:
//   "Name / description | Section No. | Lot No. | Street | Suburb | City | District | Province | Country"
export const PLACE_COLS = ['name', 'section', 'lot', 'street', 'suburb', 'city', 'district', 'province', 'country'];
export const MAX_PLACES = 10;

// Checks one address (principal or additional) and fixes the district,
// province and country of a listed town from the town list.
// a: { section, lot, street, suburb, city, district, province, country }
export function checkAddress(a, label) {
  const errors = [];
  if (!a.street && !a.suburb) errors.push(`${label}: give the street or the suburb.`);
  if (!a.city) { errors.push(`${label}: choose the city or town.`); return errors; }
  const place = placeOf(a.city);
  if (place) {
    a.province = place.province; a.country = place.country;
    if (place.districts.length === 1) a.district = place.districts[0];
    else if (!place.districts.includes(a.district)) errors.push(`${label}: choose the district (${place.districts.join(', ')}).`);
  } else {
    if (!a.country) errors.push(`${label}: give the country.`);
    if (/^(papua new guinea|png)$/i.test(a.country)) {
      a.country = PNG;
      if (!a.province) errors.push(`${label}: give the province.`);
      if (!a.district) errors.push(`${label}: give the district.`);
    }
  }
  return errors;
}

export function needsExtract(type) { return (REQUIRED_ENTITY_DOCS[type] || []).some((g) => g.includes('Company Extract (IPA)')); }
export function needsCertificate(type) {
  return (REQUIRED_ENTITY_DOCS[type] || []).some((g) => g.some((t) => /^Certificate of/.test(t)));
}

// Cleans the answers to the known fields and returns { fields, errors }.
export function validateTin1(input) {
  const f = {};
  for (const name of TIN1_FIELDS) {
    let v = input[name];
    if (Array.isArray(v)) v = v.join(' | ');
    v = v == null ? '' : String(v).trim();
    if (v.length > (LONG_FIELDS.has(name) ? 6000 : 500)) v = v.slice(0, LONG_FIELDS.has(name) ? 6000 : 500);
    f[name] = v;
  }
  const errors = [];
  const need = (name, label) => { if (!f[name]) errors.push(`${label} is required.`); };
  const t = f.enterprise_type;

  if (!TIN1_REASONS.includes(f.reason)) errors.push('Choose the reason for completing this form.');
  const isNew = f.reason === TIN1_REASONS[0];
  if (f.reason && !isNew) {
    need('existing_tin', 'The enterprise\'s existing TIN');
    if (f.reason === TIN1_REASONS[1]) need('modification_details', 'The type of modification');
  }
  if (f.existing_tin && !TIN.test(f.existing_tin)) errors.push('The existing TIN must be 9 digits.');
  if (f.reason === TIN1_REASONS[2]) need('close_date', 'Close date');

  need('main_enterprise', 'Main enterprise (Yes or No)');
  need('registered_name', 'Registered name');
  if (!ENTERPRISE_TYPES.includes(t)) errors.push('Choose the enterprise type.');
  need('activity_start_date', 'Business activity start date');

  need('main_contact_name', 'Main contact name');
  if (!AUTHORISED_ROLES.includes(f.main_contact_title)) errors.push('Main contact title must be Public Officer, Director, General Manager, Trustee or Partner.');
  else if (t && !roleAllowed(f.main_contact_title, t)) errors.push(`The main contact cannot be a ${f.main_contact_title} for a ${t}.`);
  need('main_contact_email', 'Main contact e-mail address');
  need('main_contact_phone1', 'Main contact phone number 1');
  if (f.second_contact_title === 'Other') need('second_contact_title_other', 'Second contact title (other)');
  // Contact at the principal place of business: "same as main contact" copies the main contact.
  if (f.ppb_contact_same !== 'No') {
    f.ppb_contact_same = 'Yes';
    f.ppb_contact_name = f.main_contact_name; f.ppb_contact_email = f.main_contact_email;
    f.ppb_contact_title = f.main_contact_title; f.ppb_contact_title_other = '';
    f.ppb_contact_phone1 = f.main_contact_phone1; f.ppb_contact_phone2 = f.main_contact_phone2;
    f.ppb_contact_fax = f.main_contact_fax;
  } else {
    need('ppb_contact_name', 'Principal place of business contact name');
    need('ppb_contact_phone1', 'Principal place of business contact phone number 1');
    if (f.ppb_contact_title === 'Other') need('ppb_contact_title_other', 'Principal place of business contact title (other)');
  }

  if (f.has_tax_agent === 'Yes') {
    need('agent_name', 'Tax agent');
    need('agent_number', 'Tax agent number');
  } else {
    for (const k of ['agent_name', 'agent_number', 'agent_contact_name', 'agent_email', 'agent_phone', 'agent_tax_types', 'agent_tax_types_other']) f[k] = '';
  }

  if (needsExtract(t)) need('extract_number', 'Company extract number');
  if (needsCertificate(t)) need('cert_number', 'Certificate of registration / incorporation number');

  // Principal place of business (district / province / country set from the town list)
  const ppb = {};
  for (const k of ['section', 'lot', 'street', 'suburb', 'city', 'district', 'province', 'country']) ppb[k] = f[`ppb_${k}`];
  errors.push(...checkAddress(ppb, 'Principal place of business'));
  for (const k of Object.keys(ppb)) f[`ppb_${k}`] = ppb[k];

  // Additional places of business
  const places = f.has_additional_places === 'Yes'
    ? unpackRows(f.additional_places, PLACE_COLS).filter((r) => Object.values(r).some(Boolean)) : [];
  if (f.has_additional_places === 'Yes' && !places.length) errors.push('Add the additional places of business, or answer No.');
  if (places.length > MAX_PLACES) errors.push(`List at most ${MAX_PLACES} additional places of business; attach the rest as a document.`);
  places.forEach((r, i) => errors.push(...checkAddress(r, `Additional place of business ${i + 1}`)));
  f.has_additional_places = places.length ? 'Yes' : 'No';
  f.additional_places = packRows(places, PLACE_COLS);
  f.additional_place_count = String(places.length);

  if (!BUSINESS_ACTIVITIES.includes(f.main_activity)) errors.push('Choose the business activity from the list.');
  else if (!subActivitiesOf(f.main_activity).includes(f.sub_activity)) errors.push('Choose the sub-activity from the list for the business activity chosen.');
  if (!/^\d{1,7}$/.test(f.number_of_employees)) errors.push('Number of employees must be a whole number (0 or more).');

  if (f.has_investment_licence === 'Yes') {
    need('licence_number', 'Investment licence number');
    if (!LICENCE_TRADE_TYPES.includes(f.licence_trade_type)) errors.push('Choose the investment licence trade type.');
  }
  need('has_bank_account', 'Bank account (Yes or No)');
  if (f.has_bank_account === 'Yes') {
    need('bank_account_name', 'Bank account name');
    need('bank_account_number', 'Bank account number');
    need('bank_name', 'Bank');
  }

  // Shareholders / partners / trustees
  const owners = unpackRows(f.shareholders, SHAREHOLDER_COLS).filter((r) => r.surname || r.given);
  const directors = unpackRows(f.directors, DIRECTOR_COLS).filter((r) => r.surname || r.given);
  if (owners.length > MAX_PEOPLE || directors.length > MAX_PEOPLE) errors.push(`List at most ${MAX_PEOPLE} people in each table; attach the rest as a document.`);
  f.shareholders = packRows(owners, SHAREHOLDER_COLS);
  f.directors = packRows(directors, DIRECTOR_COLS);
  f.shareholder_count = String(owners.length);
  f.director_count = String(directors.length);
  if (f.public_company === 'Yes' && t !== 'Company') f.public_company = '';
  if (t === 'Partnership' && !owners.length) errors.push('List the resident partners.');
  if (isTrust(t) && !owners.length) errors.push('List the resident trustees.');
  if (t === 'Company' && !directors.length) errors.push('List the directors of the company.');
  let pct = 0;
  for (const r of owners) {
    if (r.percent && !/^\d{1,3}(\.\d{1,2})?$/.test(r.percent)) errors.push(`% ownership for ${r.surname || r.given} must be a number.`);
    pct += Number(r.percent) || 0;
    if (r.shares && !/^\d{1,12}$/.test(r.shares)) errors.push(`Number of shares for ${r.surname || r.given} must be a whole number.`);
    if (r.tin && !TIN.test(r.tin)) errors.push(`The TIN for ${r.surname || r.given} must be 9 digits.`);
  }
  if (pct > 100.001) errors.push(`The % ownership adds up to ${Math.round(pct * 100) / 100}%, which is more than 100%.`);
  for (const r of directors) {
    if (!r.surname || !r.given) errors.push('Give the surname and given names of every director.');
    if (r.tin && !TIN.test(r.tin)) errors.push(`The TIN for director ${r.surname} must be 9 digits.`);
  }

  // Authorised person
  need('auth_name', 'Name of the authorised person');
  if (!AUTHORISED_ROLES.includes(f.auth_role)) errors.push('The authorised person must be the Public Officer, a Director, the General Manager, a Trustee or a Partner.');
  else if (t && !roleAllowed(f.auth_role, t)) errors.push(`The authorised person cannot sign as ${f.auth_role} for a ${t}.`);
  if (f.auth_png_citizen !== 'Yes') errors.push('The authorised person must be a citizen of Papua New Guinea.');
  if (!(f.auth_passport_number || f.auth_nid_number || f.auth_dl_number || f.auth_bc_number || f.auth_other_doc_number)) {
    errors.push('Give at least one identification number for the authorised person.');
  }
  if (f.auth_other_doc_number) need('auth_other_doc_type', 'Type of the other identification document');
  if (f.declaration_agreed !== 'yes') errors.push('The authorised person must accept the declaration.');

  for (const k of ['main_contact_email', 'second_contact_email', 'agent_email', 'ppb_contact_email']) {
    if (f[k] && !EMAIL.test(f[k])) errors.push(`${k.replace(/_/g, ' ')} is not a valid e-mail address.`);
  }
  const today = pngDate();
  for (const k of TIN1_FIELDS.filter((n) => /_date$/.test(n))) {
    if (f[k] && (!ISO_DATE.test(f[k]) || isNaN(Date.parse(f[k])))) errors.push(`${k.replace(/_/g, ' ')} is not a valid date.`);
  }
  for (const k of ['business_reg_date', 'extract_issue_date', 'cert_issue_date']) {
    if (f[k] && f[k] > today) errors.push(`${k.replace(/_/g, ' ')} cannot be in the future.`);
  }
  if (f.business_reg_date && f.activity_start_date && f.close_date && f.close_date < f.activity_start_date) {
    errors.push('The close date cannot be before the business activity start date.');
  }
  return { fields: f, errors: [...new Set(errors)] };
}
