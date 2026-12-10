// Membangkitkan VERSION + daftar PRECACHE di service-worker.js dari isi folder proyek.
// Jalankan SETIAP kali file aplikasi berubah (sebelum commit/deploy):   node scripts/gen-sw.mjs
// (Tanpa Node: ubah VERSION di service-worker.js secara manual agar pengguna menerima versi baru.)
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const INCLUDE = ['index.html', 'manifest.json', 'css', 'js', 'assets'];   // dokumentasi, tes, skrip, rules TIDAK di-precache
const SKIP = new Set(['LICENSE.txt']);
const rel = p => relative(root, p).split(sep).join('/');

const files = [];
const walk = dir => { for (const n of readdirSync(dir).sort()) { const p = join(dir, n); statSync(p).isDirectory() ? walk(p) : SKIP.has(n) || files.push(rel(p)); } };
for (const entry of INCLUDE) { const p = join(root, entry); statSync(p).isDirectory() ? walk(p) : files.push(entry); }

const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 12);

const block = `// BEGIN generated\nconst VERSION = '${version}';\nconst PRECACHE = ${JSON.stringify(['./', ...files], null, 2)};\n// END generated`;
const swPath = join(root, 'service-worker.js'), re = /\/\/ BEGIN generated[\s\S]*?\/\/ END generated/;
const src = readFileSync(swPath, 'utf8');
if (!re.test(src)) { console.error('Penanda BEGIN/END generated tidak ditemukan di service-worker.js'); process.exit(1); }
writeFileSync(swPath, src.replace(re, block));
console.log(`service-worker.js: VERSION ${version}, ${files.length + 1} entri di-precache`);
