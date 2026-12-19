// Palet perintah / pencarian cepat (Ctrl/⌘ + K): lompat ke halaman, buat sesuatu, cari tugas/target/proyek/kebiasaan.
// Pola ARIA combobox + listbox; navigasi penuh dengan keyboard (↑ ↓ Enter Esc).
import { esc, refreshIcons } from '../utils/helpers.js';
import { routes } from '../nav.js';
import { t } from '../i18n/id.js';
import { getOpenTasks, getRecentCompleted } from '../services/task-service.js';
import { getGoals } from '../services/goal-service.js';
import { getProjects } from '../services/project-service.js';
import { getHabits } from '../services/habit-service.js';
import { getCategories } from '../services/category-service.js';
import { setTheme } from '../utils/theme.js';
import { quickCreate, openDetail } from '../quick-actions.js';
import { dateLabel } from '../utils/date.js';

let active = null;
const norm = s => String(s || '').toLowerCase();
const rank = (label, q) => { const l = norm(label); if (l.startsWith(q)) return 0; if (l.split(/\s+/).some(w => w.startsWith(q))) return 1; return l.includes(q) ? 2 : -1; };

function build(q) {
  const go = path => () => { location.hash = `#/${path}`; };
  const actions = [
    { icon: 'check-square', label: 'Buat tugas baru', hint: 'Aksi', run: () => quickCreate('task') },
    { icon: 'target', label: 'Buat target baru', hint: 'Aksi', run: () => quickCreate('goal') },
    { icon: 'zap', label: 'Buat kebiasaan baru', hint: 'Aksi', run: () => quickCreate('habit') },
    { icon: 'folder', label: 'Buat proyek baru', hint: 'Aksi', run: () => quickCreate('project') },
    { icon: 'printer', label: 'Buka laporan & pratinjau cetak', hint: 'Aksi', run: go('reports') },
    { icon: 'sun-moon', label: 'Ganti tema (terang ⇄ gelap)', hint: 'Aksi', run: () => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark') },
    { icon: 'sliders-horizontal', label: 'Buka Aturan Aplikasi', hint: 'Aksi', run: go('rules') }
  ];
  const pages = Object.entries(routes).filter(([, r]) => r.sidebar || r.more).map(([p, r]) => ({ icon: r.icon, label: t(r.title), hint: 'Halaman', run: go(p) }));
  const cat = id => getCategories().find(c => c.id === id)?.name || '';
  const seen = new Set(), tasks = [...getOpenTasks(), ...getRecentCompleted()].filter(x => !seen.has(x.id) && seen.add(x.id))
    .map(x => ({ icon: x.status === 'completed' ? 'circle-check' : 'square', label: x.title, sub: [cat(x.categoryId), x.dueDateKey ? dateLabel(x.dueDateKey) : ''].filter(Boolean).join(' · '), hint: 'Tugas', run: () => openDetail('task', x.id) }));
  const goals = getGoals().map(g => ({ icon: 'target', label: g.title, sub: 'Target', hint: 'Target', run: () => openDetail('goal', g.id) }));
  const projects = getProjects().map(p => ({ icon: 'folder', label: p.title, sub: 'Proyek', hint: 'Proyek', run: () => openDetail('project', p.id) }));
  const habits = getHabits().map(h => ({ icon: 'zap', label: h.title, sub: 'Kebiasaan', hint: 'Kebiasaan', run: go('habits') }));
  if (!q) return [['Aksi cepat', actions], ['Pindah ke halaman', pages.slice(0, 8)], ['Tugas aktif terdekat', tasks.filter(x => x.icon === 'square').slice(0, 5)]].filter(g => g[1].length);
  const pick = list => list.map(x => ({ x, r: rank(x.label, q) })).filter(o => o.r >= 0).sort((a, b) => a.r - b.r).slice(0, 6).map(o => o.x);
  return [['Aksi', pick(actions)], ['Halaman', pick(pages)], ['Tugas', pick(tasks)], ['Target', pick(goals)], ['Proyek', pick(projects)], ['Kebiasaan', pick(habits)]].filter(g => g[1].length);
}

export function openPalette() {
  if (active || document.querySelector('.modal-backdrop')) return;            // tidak menumpuk di atas modal/dialog
  const prev = document.activeElement;
  const bd = document.createElement('div');
  bd.className = 'palette-bd';
  bd.innerHTML = `<div class="palette" role="dialog" aria-modal="true" aria-label="Pencarian cepat">
      <div class="palette-in"><i data-lucide="search"></i>
        <input id="pal-input" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-activedescendant="" placeholder="Cari tugas, target, proyek — atau ketik perintah…" autocomplete="off" spellcheck="false" aria-label="Cari atau jalankan perintah"><kbd>Esc</kbd></div>
      <div id="pal-list" class="pal-list" role="listbox" aria-label="Hasil"></div>
      <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span><kbd>Esc</kbd> tutup</span></div></div>`;
  document.body.append(bd); document.body.classList.add('modal-open');
  const input = bd.querySelector('#pal-input'), list = bd.querySelector('#pal-list');
  let items = [], idx = 0;

  const close = () => { if (!active) return; active = null; bd.remove(); document.body.classList.remove('modal-open'); window.removeEventListener('hashchange', close); prev?.focus?.(); };
  const run = i => { const it = items[i]; if (!it) return; close(); setTimeout(() => it.run(), 0); };
  const mark = () => {
    list.querySelectorAll('.pal-item').forEach(el => el.setAttribute('aria-selected', String(Number(el.dataset.i) === idx)));
    const cur = list.querySelector(`[data-i="${idx}"]`);
    input.setAttribute('aria-activedescendant', cur ? cur.id : '');
    cur?.scrollIntoView({ block: 'nearest' });
  };
  function draw() {
    const groups = build(norm(input.value).trim()); items = []; idx = 0;
    list.innerHTML = groups.length ? groups.map(([title, arr]) => `<div class="pal-group" role="presentation">${esc(title)}</div>${arr.map(it => { const i = items.push(it) - 1;
      return `<div class="pal-item" role="option" id="pal-o${i}" data-i="${i}" aria-selected="false"><i data-lucide="${esc(it.icon)}"></i><span class="pal-label">${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span><span class="pal-hint">${esc(it.hint)}</span></div>`; }).join('')}`).join('')
      : `<div class="pal-empty">Tidak ada hasil untuk “${esc(input.value)}”.</div>`;
    refreshIcons(); mark();
  }
  input.addEventListener('input', draw);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); idx = items.length ? (idx + 1) % items.length : 0; mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); idx = items.length ? (idx - 1 + items.length) % items.length : 0; mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(idx); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') e.preventDefault();                          // fokus tetap di kolom pencarian (pola combobox)
  });
  list.addEventListener('mousemove', e => { const it = e.target.closest('.pal-item'); if (it && Number(it.dataset.i) !== idx) { idx = Number(it.dataset.i); mark(); } });
  list.addEventListener('click', e => { const it = e.target.closest('.pal-item'); if (it) run(Number(it.dataset.i)); });
  bd.addEventListener('mousedown', e => { if (e.target === bd) close(); });
  window.addEventListener('hashchange', close);
  active = { close };
  draw(); input.focus();
}
export const isPaletteOpen = () => !!active;
