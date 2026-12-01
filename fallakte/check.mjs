// Consistency check for the Häuserhofer case file (fallakte.json).
// The same file is vendored into ki-in-betrieb so both repositories apply identical rules.
// Usage: node fallakte/check.mjs [path/to/fallakte.json]

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STATION_FIELDS = [
  'id', 'titel', 'phase', 'frage', 'kurz', 'lage', 'personen', 'vorgehen',
  'entscheidung', 'ergebnis', 'fehler', 'ihrBetrieb', 'belege', 'zitat', 'folge',
];

// Zahlenregel (Konzept 5.2a): no results in percent, euro or time units.
export const NUMBER_RULE = /\d[\d.,]*\s*(%|Prozent|€|EUR|Euro|Std\.?|Stunden?|Minuten?|Tagen?|Wochen?|Monaten?)(?![\p{L}])/iu;

// Wording that must never appear in connection with the case.
export const FORBIDDEN = [
  /Ein Angebot von Sinan U[cç]ar/i,
  /Referenzkunde/i,
  /unser(em|en)? Kunden? Häuserhofer/i,
  /Modellbetrieb/i,
  /Musterbetrieb/i,
];

function texts(value, path, out) {
  if (typeof value === 'string') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => texts(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) texts(v, `${path}.${k}`, out);
  }
  return out;
}

export function checkText(path, text) {
  const errors = [];
  const number = text.match(NUMBER_RULE);
  if (number) errors.push(`${path}: Zahlenregel verletzt („${number[0]}“)`);
  for (const pattern of FORBIDDEN) {
    if (pattern.test(text)) errors.push(`${path}: verbotene Formulierung (${pattern})`);
  }
  return errors;
}

export function checkFallakte(data) {
  const errors = [];
  if (!/^\d+\.\d+\.\d+$/.test(data?.version ?? '')) errors.push('version fehlt oder ist kein x.y.z');
  for (const key of ['hinweis', 'zweck', 'vorstellung']) {
    if (typeof data?.[key] !== 'string' || !data[key].trim()) errors.push(`${key} fehlt`);
  }
  if (!/fiktiv|erfunden/i.test(data?.hinweis ?? '')) errors.push('hinweis nennt den Betrieb nicht fiktiv');

  const names = new Set([
    ...(data?.personen ?? []).map((p) => p.kurz),
    ...(data?.nebenpersonen ?? []),
  ]);
  const stations = data?.stationen ?? [];
  const ids = stations.map((s) => s.id);
  if (new Set(ids).size !== ids.length) errors.push('Stations-IDs sind nicht eindeutig');
  ids.forEach((id, i) => {
    if (id !== `s${i + 1}`) errors.push(`Station ${i + 1}: id ist ${id}, erwartet s${i + 1}`);
  });

  for (const s of stations) {
    for (const field of STATION_FIELDS) {
      const v = s[field];
      const empty = v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && v.length === 0);
      if (empty) errors.push(`${s.id}: Pflichtfeld ${field} fehlt`);
    }
    for (const person of s.personen ?? []) {
      if (!names.has(person)) errors.push(`${s.id}: Person „${person}“ steht nicht in der Personenliste`);
    }
    if (s.zitat?.person && !names.has(s.zitat.person)) {
      errors.push(`${s.id}: Zitat von unbekannter Person „${s.zitat.person}“`);
    }
    if (!Number.isInteger(s.folge?.nummer)) errors.push(`${s.id}: folge.nummer fehlt`);
    if (s.folge?.url != null && !/^https:\/\/(www\.)?youtube\.com\//.test(s.folge.url)) {
      errors.push(`${s.id}: folge.url ist kein YouTube-Link`);
    }
  }

  for (const fall of data?.faelle ?? []) {
    for (const ref of fall.stationen ?? []) {
      if (!ids.includes(ref)) errors.push(`Fall ${fall.id}: Station ${ref} gibt es nicht`);
    }
  }

  for (const [path, text] of texts(data, '$', [])) errors.push(...checkText(path, text));
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ?? new URL('./fallakte.json', import.meta.url);
  const errors = checkFallakte(JSON.parse(readFileSync(file, 'utf8')));
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('Fallakte OK');
}
