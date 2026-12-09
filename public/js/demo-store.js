// Demo mode storage: used when the site runs without its server (for example
// on GitHub Pages). Applications are kept in this browser's IndexedDB, with the
// same CSV columns the server writes, so the officer page can export a CSV.
// Data never leaves the device. Clearing browser data deletes it.

import { TIN2_COLUMNS, csvHeader, csvLine } from './fields.js';

const DB_NAME = 'irc-tin-demo';
const STORE = 'applications';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'reference' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(result?.result ?? result); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error || new Error('Storage was refused. The browser may be full or in private mode.')); };
  });
}

// record: { reference, row, documents: [{ type, storedName, name, mime, blob }], selfie: Blob }
export function saveApplication(record) {
  return tx('readwrite', (s) => { s.put(record); });
}

export async function listApplications() {
  const all = await tx('readonly', (s) => s.getAll());
  return all.sort((a, b) => b.row.submitted_at.localeCompare(a.row.submitted_at));
}

export function getApplication(reference) {
  return tx('readonly', (s) => s.get(reference));
}

export function clearApplications() {
  return tx('readwrite', (s) => { s.clear(); });
}

export async function exportCsv() {
  const apps = (await listApplications()).reverse(); // oldest first, like the server file
  return '﻿' + csvHeader(TIN2_COLUMNS) + apps.map((a) => csvLine(TIN2_COLUMNS, a.row)).join('');
}

// Is the server available? If not, the site runs in demo mode.
export async function serverAvailable() {
  if (location.protocol === 'file:') return false;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch('api/health', { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) return false;
    const body = await res.json();
    return body?.ok === true;
  } catch {
    return false;
  }
}
