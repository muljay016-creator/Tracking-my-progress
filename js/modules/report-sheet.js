// Bagian bersama laporan: format, label, data grafik, dan lembar A4 (untuk pratinjau & cetak).
import { barChart } from '../components/charts.js';
import { esc } from '../utils/helpers.js';
import { dayNumber } from '../utils/date.js';

export const num = v => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v);
export const duration = min => (min < 60 ? `${Math.round(min)} mnt` : `${num(min / 60)} jam`);
const fmtUTC = (key, o) => new Intl.DateTimeFormat('id-ID', { ...o, timeZone: 'UTC' }).format(new Date(key + 'T00:00:00Z'));

export const TYPE_LABEL = { day: 'Harian', week: 'Mingguan', month: 'Bulanan', year: 'Tahunan', custom: 'Kustom' };
export const reportTitle = type => (type === 'custom' ? 'Laporan Periode' : `Laporan ${TYPE_LABEL[type]}`);

export function periodLabel(type, r) {
  if (type === 'day') return fmtUTC(r.startKey, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (type === 'month') return fmtUTC(r.startKey, { month: 'long', year: 'numeric' });
  if (type === 'year') return r.startKey.slice(0, 4);
  return `${fmtUTC(r.startKey, { day: 'numeric', month: 'short' })} – ${fmtUTC(r.endKey, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export const changeText = (c, suffix = '') => (c == null ? 'Belum ada pembanding' : `${c >= 0 ? '↑' : '↓'} ${Math.abs(c)}%${suffix}`);

export function chartItems(rep, metric, type, today) {
  const minutes = metric === 'minutes', many = rep.series.length;
  return {
    items: rep.series.map(b => ({
      label: rep.unit === 'month' ? fmtUTC(b.startKey, { month: 'short' }) : rep.unit === 'week' ? fmtUTC(b.startKey, { day: 'numeric', month: 'short' }) : type === 'week' ? fmtUTC(b.startKey, { weekday: 'short' }) : String(dayNumber(b.startKey)),
      title: rep.unit === 'day' ? fmtUTC(b.startKey, { weekday: 'long', day: 'numeric', month: 'short' }) : `${fmtUTC(b.startKey, { day: 'numeric', month: 'short' })} – ${fmtUTC(b.endKey, { day: 'numeric', month: 'short' })}`,
      value: minutes ? Math.round((b.minutes / 60) * 100) / 100 : b.count, highlight: today >= b.startKey && today <= b.endKey
    })),
    labelEvery: rep.unit === 'day' && many > 10 ? 5 : rep.unit === 'week' && many > 8 ? 2 : 1
  };
}

export function chartHtml(rep, metric, type, today, label) {
  const { items, labelEvery } = chartItems(rep, metric, type, today), m = metric === 'minutes';
  return barChart({ items, labelEvery, minMax: m ? 1 : 4, fmt: v => (m ? `${num(v)} j` : num(v)), ariaLabel: label });
}

export function achievements(rep) {
  const t = rep.totals, a = [`${t.done} tugas selesai${rep.change.done != null ? ` (${changeText(rep.change.done)} dibanding periode sebelumnya)` : ''}`];
  if (t.minutes) a.push(`${duration(t.minutes)} waktu belajar/kerja tercatat`);
  if (rep.goals?.moved) a.push(`${rep.goals.moved} target bergerak maju`);
  if (rep.goals?.endedCompleted) a.push(`${rep.goals.endedCompleted} target tercapai`);
  if (rep.projects.moved) a.push(`${rep.projects.moved} proyek bergerak maju`);
  if (rep.habits?.total) a.push(`Konsistensi kebiasaan ${rep.habits.pct}% (${rep.habits.done} dari ${rep.habits.total} jadwal)`);
  return a;
}

// Lembar laporan statis (tanpa tombol) — dipakai pratinjau A4 dan cetak.
export function reportSheet({ rep, type, range, userName, today, catName }) {
  const t = rep.totals, kp = (l, v, s) => `<div class="sk-kpi"><span>${esc(l)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`;
  const maxC = Math.max(1, ...rep.categories.map(c => (rep.categories.some(x => x.minutes) ? c.minutes : c.count)));
  const byMin = rep.categories.some(c => c.minutes);
  const row = (l, cur, prev, ch) => `<tr><th>${esc(l)}</th><td>${esc(cur)}</td><td>${esc(prev)}</td><td>${esc(ch)}</td></tr>`;
  return `<header class="sheet-head"><div class="sheet-brand">LEARNING TRACKER</div><p class="sheet-eyebrow">LAPORAN PERKEMBANGAN PRIBADI</p>
      <h1>${esc(reportTitle(type))}</h1><p class="sheet-sub">${esc(userName)} · ${esc(periodLabel(type, range))}</p></header>
    <div class="sheet-kpis">${kp('Tugas selesai', String(t.done), changeText(rep.change.done, ' vs sebelumnya'))}${kp('Tingkat penyelesaian', t.rate == null ? '—' : t.rate + '%', `${t.openDue} belum selesai bertenggat`)}
      ${kp('Waktu tercatat', t.minutes ? duration(t.minutes) : '—', changeText(rep.change.minutes, ' vs sebelumnya'))}
      ${rep.habits ? kp('Konsistensi kebiasaan', rep.habits.pct == null ? '—' : rep.habits.pct + '%', rep.habits.total ? `${rep.habits.done} dari ${rep.habits.total} jadwal` : 'Belum ada jadwal') : kp('Target bergerak', String(rep.goals?.moved ?? 0), 'dengan tugas selesai')}</div>
    ${rep.unit !== 'none' ? `<section class="sheet-sec"><h2>Aktivitas ${esc(periodLabel(type, range).toLowerCase())}</h2>${chartHtml(rep, t.minutes ? 'minutes' : 'count', type, today, 'Grafik aktivitas')}
      <p class="sheet-note">${t.minutes ? 'Jam tercatat per periode.' : 'Tugas selesai per periode.'}</p></section>` : ''}
    <section class="sheet-sec"><h2>Ringkasan periode</h2><table class="sheet-table"><thead><tr><th>Metrik</th><td>Periode ini</td><td>Sebelumnya</td><td>Perubahan</td></tr></thead><tbody>
      ${row('Tugas selesai', String(t.done), String(rep.prev.done), changeText(rep.change.done))}${row('Waktu tercatat', t.minutes ? duration(t.minutes) : '—', rep.prev.minutes ? duration(rep.prev.minutes) : '—', changeText(rep.change.minutes))}
      ${row('Tugas belum selesai (bertenggat di periode)', String(t.openDue), '—', '—')}
      ${rep.goals ? row('Target bergerak / berakhir / tercapai', `${rep.goals.moved} / ${rep.goals.ended} / ${rep.goals.endedCompleted}`, '—', '—') : ''}
      ${rep.habits ? row('Jadwal kebiasaan terpenuhi', rep.habits.total ? `${rep.habits.done} / ${rep.habits.total}` : '—', '—', rep.habits.partial ? 'sebagian data' : '—') : ''}</tbody></table></section>
    <div class="sheet-two"><section class="sheet-sec"><h2>Berdasarkan kategori</h2>${rep.categories.length ? rep.categories.map(c => `<div class="sheet-bar"><span>${esc(c.name)}</span>
        <div class="sheet-track"><i style="width:${Math.max(3, ((byMin ? c.minutes : c.count) / maxC) * 100)}%;background:${esc(c.color || '#6B7090')}"></i></div><b>${c.count} tugas${c.minutes ? ' · ' + duration(c.minutes) : ''}</b></div>`).join('') : '<p class="sheet-note">Belum ada tugas selesai.</p>'}</section>
      <section class="sheet-sec"><h2>Ringkasan pencapaian</h2><ul class="sheet-ach">${achievements(rep).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
        ${rep.insight ? `<p class="sheet-insight">Hari paling produktif: <b>${esc(rep.insight.weekday)}</b> (${rep.insight.count} tugas selesai).</p>` : ''}</section></div>
    ${rep.highlights.length ? `<section class="sheet-sec"><h2>Tugas yang diselesaikan</h2><ul class="sheet-list">${rep.highlights.map(h => `<li><span>${esc(h.title)}</span><small>${esc(catName(h.categoryId))} · ${esc(fmtUTC(h.key, { day: 'numeric', month: 'short' }))}${h.minutes ? ' · ' + duration(h.minutes) : ''}</small></li>`).join('')}</ul></section>` : ''}
    <footer class="sheet-foot"><span>Dibuat ${esc(new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date()))}</span><span>Laporan pribadi</span></footer>`;
}
