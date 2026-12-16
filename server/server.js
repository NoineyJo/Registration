// TIN Registration Portal – web server.
// Zero dependencies: needs Node.js 20 or later only.
//
//   node server/server.js            (listens on PORT, default 3000)
//
// Applications are appended to data/tin2_individual.csv (individuals)
// and data/tin1_non_individual.csv (enterprises).
// Uploaded documents and the selfie go to data/uploads/<reference>/.
// The data folder is never served to the public.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  TIN2_FIELDS, TIN2_COLUMNS, POI, poiCategory, checkPoiRule,
  csvLine, csvHeader, makeReference, storedDocName, pngDate, PNG_PROVINCES, OUTSIDE_PNG,
} from '../public/js/fields.js';
import {
  TIN1_COLUMNS, TIN1_FORM_TYPE, validateTin1, checkTin1Documents, docLabel, docShortName,
} from '../public/js/fields-tin1.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const CSV_TIN2 = path.join(DATA_DIR, 'tin2_individual.csv');
const CSV_TIN1 = path.join(DATA_DIR, 'tin1_non_individual.csv');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MAX_FILE_BYTES = 5 * 1024 * 1024;     // 5 MB per document
const MAX_DOCUMENTS = 12;
const MAX_BODY_BYTES = 90 * 1024 * 1024;    // whole request (base64 adds ~33%)
const MAX_FIELD_LEN = 500;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---------- helpers ----------

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; " +
    "style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'self'",
};

function send(res, status, body, type = 'application/json') {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
  res.end(data);
}

// Detect the real file type from its first bytes; the browser's claim is not trusted.
function sniff(buf) {
  if (buf.length > 4 && buf.subarray(0, 4).toString('latin1') === '%PDF') return { ext: 'pdf', mime: 'application/pdf' };
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  return null;
}

function decodeFile(f, label) {
  if (!f || typeof f.data !== 'string') throw new UserError(`${label} is missing.`);
  const buf = Buffer.from(f.data, 'base64');
  if (!buf.length) throw new UserError(`${label} is empty.`);
  if (buf.length > MAX_FILE_BYTES) throw new UserError(`${label} is larger than 5 MB.`);
  const kind = sniff(buf);
  if (!kind) throw new UserError(`${label} must be a PDF, JPG or PNG file.`);
  return { buf, ...kind };
}

function appendCsv(file, columns, row) {
  // UTF-8 BOM so Excel opens names with accents correctly.
  if (!fs.existsSync(file)) fs.writeFileSync(file, '\uFEFF' + csvHeader(columns));
  fs.appendFileSync(file, csvLine(columns, row));
}

class UserError extends Error {}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) { reject(new UserError('The upload is too large. Each file must be 5 MB or less.')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new UserError('The request could not be read.')); }
    });
    req.on('error', reject);
  });
}

// Very small in-memory rate limit: 10 submissions per IP per 10 minutes.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now(); const windowMs = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(ip, list);
  return list.length > 10;
}

// ---------- validation for TIN 2 ----------

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_FIELDS = TIN2_FIELDS.filter((f) => /date|_date$/.test(f) && f !== 'dob_approximate');

function validateTin2(input) {
  const f = {};
  for (const name of TIN2_FIELDS) {
    let v = input[name];
    if (Array.isArray(v)) v = v.join(' | ');
    v = v == null ? '' : String(v).trim();
    if (v.length > MAX_FIELD_LEN) throw new UserError(`The field "${name}" is too long.`);
    f[name] = v;
  }
  const errors = [];
  const need = (name, label) => { if (!f[name]) errors.push(`${label} is required.`); };

  need('reason', 'Reason for completing this form');
  need('title', 'Title');
  if (f.title === 'Other') need('title_other', 'Title (other)');
  need('last_name', 'Last name');
  need('first_name', 'First name');
  need('sex', 'Sex');
  need('date_of_birth', 'Date of birth');
  need('place_of_birth', 'Place of birth');
  need('province_of_birth', 'Province of birth');
  if (f.province_of_birth && !(f.province_of_birth in PNG_PROVINCES) && f.province_of_birth !== OUTSIDE_PNG) {
    errors.push('Province of birth is not valid.');
  }
  need('nationality', 'Nationality');
  need('marital_status', 'Marital status');
  need('phone1', 'Phone number 1');
  need('email', 'E-mail address');
  need('resident', 'Residency');
  need('individual_situation', 'Individual situation');
  need('declaration_name', 'Declaration name');
  if (f.declaration_agreed !== 'yes') errors.push('You must accept the declaration.');

  if (f.reason.startsWith('Close')) need('deceased_date', 'Deceased date');
  if (!(f.passport_number || f.nid_number || f.dl_number || f.bc_number || f.other_doc_number)) {
    errors.push('Provide at least one form of identification.');
  }
  const pngCitizen = /^papua new guinea$|^png$/i.test(f.nationality);
  if (!pngCitizen && !f.passport_number) errors.push('Non-PNG citizens must provide passport details.');

  if (f.resident === 'Yes') {
    need('home_street', 'Home address (street / suburb / district)');
    need('home_city', 'Home address city');
  } else if (f.resident === 'No') {
    need('foreign_country', 'Foreign address country');
  }
  if (f.has_bank_account === 'Yes') {
    need('bank_account_name', 'Bank account name');
    need('bank_account_number', 'Bank account number');
    need('bank_name', 'Bank');
  }
  need('fiscal_year_type', 'Fiscal year');
  if (f.fiscal_year_type === 'Different to calendar year') {
    const ddmm = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])$/;
    if (!ddmm.test(f.fiscal_start)) errors.push('Fiscal year start (day and month) is required.');
    if (!ddmm.test(f.fiscal_end)) errors.push('Fiscal year end (day and month) is required.');
  } else {
    f.fiscal_start = ''; f.fiscal_end = '';
  }
  if (f.has_representative === 'Yes') {
    need('rep_name', 'Representative name');
    need('rep_type', 'Representative type');
  }
  if (/Sole Trader/.test(f.individual_situation)) need('business_name', 'Business name');

  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errors.push('E-mail address is not valid.');
  if (f.rep_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.rep_email)) errors.push('Representative e-mail is not valid.');
  for (const d of DATE_FIELDS) {
    if (f[d] && (!ISO_DATE.test(f[d]) || isNaN(Date.parse(f[d])))) errors.push(`${d.replace(/_/g, ' ')} is not a valid date.`);
  }
  if (f.date_of_birth && f.date_of_birth > pngDate()) errors.push('Date of birth cannot be in the future.');

  return { fields: f, errors, pngCitizen };
}

async function handleTin2(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return send(res, 429, { ok: false, errors: ['Too many submissions. Please try again later.'] });

  const body = await readJson(req);
  const { fields, errors, pngCitizen } = validateTin2(body.fields || {});

  // Documents
  const docs = Array.isArray(body.documents) ? body.documents : [];
  if (!docs.length) errors.push('Upload at least one supporting document.');
  if (docs.length > MAX_DOCUMENTS) errors.push(`Upload no more than ${MAX_DOCUMENTS} documents.`);
  const types = docs.map((d) => String(d.type || ''));
  if (types.some((t) => !poiCategory(t))) errors.push('Choose a document type for every upload.');
  const poiProblem = checkPoiRule(types);
  if (docs.length && poiProblem) errors.push(poiProblem);
  if (!pngCitizen && !types.includes('Passport')) errors.push('Non-PNG citizens must upload a copy of their passport.');
  if (!body.selfie) errors.push('A selfie is required.');

  if (errors.length) return send(res, 422, { ok: false, errors });

  // Decode every file before writing anything, so a bad file stores nothing.
  const decoded = docs.map((d, i) => ({ type: types[i], ...decodeFile(d, `Document ${i + 1} (${types[i]})`) }));
  const selfie = decodeFile(body.selfie, 'Selfie');
  if (selfie.ext === 'pdf') throw new UserError('The selfie must be a photo.');

  const reference = makeReference('TIN2', crypto.randomBytes(3).toString('hex'));
  const folder = path.join(UPLOAD_DIR, reference);
  fs.mkdirSync(folder, { recursive: true });

  const stored = decoded.map((d, i) => {
    const name = storedDocName(i, d.type, d.ext);
    fs.writeFileSync(path.join(folder, name), d.buf);
    return `${d.type}: ${name}`;
  });
  const selfieName = `selfie.${selfie.ext}`;
  fs.writeFileSync(path.join(folder, selfieName), selfie.buf);

  const row = {
    reference,
    submitted_at: new Date().toISOString(),
    form_type: 'TIN2 - Individual',
    status: 'Submitted',
    ...fields,
    document_count: stored.length,
    documents: stored.join('; '),
    selfie_file: selfieName,
    upload_folder: `uploads/${reference}`,
    client_ip: ip,
    user_agent: String(req.headers['user-agent'] || '').slice(0, 200),
  };
  appendCsv(CSV_TIN2, TIN2_COLUMNS, row);
  console.log(`[${row.submitted_at}] TIN2 application ${reference} saved (${stored.length} documents)`);

  return send(res, 201, { ok: true, reference, firstName: fields.first_name });
}

// ---------- TIN 1 (enterprise) ----------

async function handleTin1(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return send(res, 429, { ok: false, errors: ['Too many submissions. Please try again later.'] });

  const body = await readJson(req);
  const { fields, errors } = validateTin1(body.fields || {});

  const docs = Array.isArray(body.documents) ? body.documents : [];
  if (!docs.length) errors.push('Upload at least one supporting document.');
  if (docs.length > MAX_DOCUMENTS) errors.push(`Upload no more than ${MAX_DOCUMENTS} documents.`);
  const keys = docs.map((d) => String(d.type || ''));
  if (!errors.length) errors.push(...checkTin1Documents(fields, keys));
  if (!body.selfie) errors.push('A selfie of the authorised person is required.');
  if (errors.length) return send(res, 422, { ok: false, errors });

  const decoded = docs.map((d, i) => ({ key: keys[i], ...decodeFile(d, `Document ${i + 1} (${docLabel(keys[i])})`) }));
  const selfie = decodeFile(body.selfie, 'Selfie');
  if (selfie.ext === 'pdf') throw new UserError('The selfie must be a photo.');

  const reference = makeReference('TIN1', crypto.randomBytes(3).toString('hex'));
  const folder = path.join(UPLOAD_DIR, reference);
  fs.mkdirSync(folder, { recursive: true });
  const stored = decoded.map((d, i) => {
    const name = storedDocName(i, docShortName(d.key), d.ext);
    fs.writeFileSync(path.join(folder, name), d.buf);
    return `${docLabel(d.key)}: ${name}`;
  });
  const selfieName = `selfie.${selfie.ext}`;
  fs.writeFileSync(path.join(folder, selfieName), selfie.buf);

  const row = {
    reference,
    submitted_at: new Date().toISOString(),
    form_type: TIN1_FORM_TYPE,
    status: 'Submitted',
    ...fields,
    document_count: stored.length,
    documents: stored.join('; '),
    selfie_file: selfieName,
    upload_folder: `uploads/${reference}`,
    client_ip: ip,
    user_agent: String(req.headers['user-agent'] || '').slice(0, 200),
  };
  appendCsv(CSV_TIN1, TIN1_COLUMNS, row);
  console.log(`[${row.submitted_at}] TIN1 application ${reference} saved (${stored.length} documents)`);
  return send(res, 201, { ok: true, reference, registeredName: fields.registered_name });
}

// ---------- static files ----------

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, urlPath));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found', 'text/plain');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache', ...SECURITY_HEADERS,
    });
    fs.createReadStream(file).pipe(res);
  });
}

// ---------- router ----------

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/api/applications/individual' && req.method === 'POST') return await handleTin2(req, res);
    if (pathname === '/api/applications/enterprise' && req.method === 'POST') return await handleTin1(req, res);
    if (pathname === '/api/health') return send(res, 200, { ok: true });
    if (pathname === '/api/poi-lists') return send(res, 200, POI);
    if (pathname.startsWith('/api/')) return send(res, 404, { ok: false, errors: ['Not found'] });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain');
    return serveStatic(req, res);
  } catch (e) {
    if (e instanceof UserError) return send(res, 400, { ok: false, errors: [e.message] });
    console.error(e);
    return send(res, 500, { ok: false, errors: ['Something went wrong on our side. Please try again.'] });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`TIN Registration Portal running at http://localhost:${PORT}`);
  console.log(`Applications CSV: ${CSV_TIN2} (individuals), ${CSV_TIN1} (enterprises)`);
});
