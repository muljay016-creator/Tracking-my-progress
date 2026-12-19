// Grafik batang ringan (HTML/CSS, tanpa library): ikut tema, bisa dicetak, dan dibaca pembaca layar.
import { esc } from '../utils/helpers.js';
import { niceMax } from '../utils/stats.js';

// items: [{ label, value, title, highlight }]; fmt(value) → teks; minMax: batas atas minimum sumbu-Y
export function barChart({ items, fmt = v => String(v), minMax = 1, ariaLabel = 'Grafik batang', labelEvery = 1 }) {
  const max = niceMax(Math.max(0, ...items.map(i => i.value)), minMax);
  const bars = items.map((i, n) => {
    const h = i.value > 0 ? Math.max(3, (i.value / max) * 100) : 0;
    return `<div class="bar-col" data-tip="${esc(i.title || i.label)}: ${esc(fmt(i.value))}"><i class="bar ${i.highlight ? 'bar-hi' : ''}" style="height:${h}%;--n:${n}" data-v="${i.value}"></i></div>`;
  }).join('');
  const labels = items.map((i, n) => `<span class="${i.highlight ? 'x-hi' : ''}">${n % labelEvery === 0 ? esc(i.label) : ''}</span>`).join('');
  const table = `<table class="sr-only"><caption>${esc(ariaLabel)}</caption><tbody>${items.map(i => `<tr><th>${esc(i.title || i.label)}</th><td>${esc(fmt(i.value))}</td></tr>`).join('')}</tbody></table>`;
  return `<div class="chart" role="group" aria-label="${esc(ariaLabel)}" style="--gap:${items.length > 10 ? 3 : 8}px">
    <div class="chart-y" aria-hidden="true"><span>${esc(fmt(max))}</span><span>${esc(fmt(max / 2))}</span><span>0</span></div>
    <div class="chart-plot" aria-hidden="true"><div class="chart-grid"><i></i><i></i><i></i></div><div class="chart-bars">${bars}</div></div>
    <div></div><div class="chart-x" aria-hidden="true">${labels}</div>${table}</div>`;
}
