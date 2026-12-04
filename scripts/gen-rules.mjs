// Membangun fungsi validAppRules() di firestore.rules dari js/config/rules-schema.js.
// Jalankan SETIAP kali skema aturan berubah:   node scripts/gen-rules.mjs
// (opsional; butuh Node. Tanpa ini, tempel ulang bagian antara penanda BEGIN/END secara manual.)
import { readFileSync, writeFileSync } from 'node:fs';
import { RULES } from '../js/config/rules-schema.js';

const items = RULES.filter(r => r.store !== 'prefs');
const q = v => `'${v}'`;
const lines = items.map(r => {
  const g = `a.get('${r.key}', null) == null`;
  if (r.type === 'bool') return `        && (${g} || a.${r.key} is bool)`;
  if (r.type === 'number') return `        && (${g} || (a.${r.key} is number && a.${r.key} >= ${r.min} && a.${r.key} <= ${r.max}))`;
  return `        && (${g} || a.${r.key} in [${r.options.map(([v]) => q(v)).join(', ')}])`;
});
const block = `    // BEGIN appRules (dibangkitkan oleh scripts/gen-rules.mjs dari js/config/rules-schema.js — jangan edit manual)
    function validAppRules(a) {
      return a is map
        && a.keys().hasOnly([${items.map(r => q(r.key)).join(', ')}])
${lines.join('\n')};
    }
    // END appRules`;

const path = new URL('../firestore.rules', import.meta.url);
let s = readFileSync(path, 'utf8');
const re = /    \/\/ BEGIN appRules[\s\S]*?\/\/ END appRules/;
if (!re.test(s)) { console.error('Penanda BEGIN/END appRules tidak ditemukan di firestore.rules'); process.exit(1); }
writeFileSync(path, s.replace(re, block));
console.log(`firestore.rules diperbarui: ${items.length} aturan divalidasi.`);
