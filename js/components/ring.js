// Cincin progres (SVG). pct = null → "—" (belum ada aktivitas, bukan 0%).
export function ring({ pct, size = 88, stroke = 9, label = 'Progres', light = false }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = pct == null ? 0 : Math.max(0, Math.min(100, pct)), mid = size / 2;
  return `<div class="ring ${light ? 'ring-light' : ''}" style="width:${size}px;height:${size}px" role="img" aria-label="${label}: ${pct == null ? 'belum ada aktivitas' : Math.round(v) + ' persen'}">
    <svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="ring-bg" cx="${mid}" cy="${mid}" r="${r}" stroke-width="${stroke}"/>
      <circle class="ring-fg" cx="${mid}" cy="${mid}" r="${r}" stroke-width="${stroke}" transform="rotate(-90 ${mid} ${mid})" style="stroke-dasharray:${c.toFixed(2)};stroke-dashoffset:${(c * (1 - v / 100)).toFixed(2)};--c:${c.toFixed(2)}"/></svg>
    <span class="ring-t">${pct == null ? '—' : Math.round(v) + '%'}</span></div>`;
}
