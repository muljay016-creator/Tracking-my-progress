// Ilustrasi state kosong (SVG inline, mengikuti warna tema lewat kelas CSS .a-*). Dekoratif → aria-hidden.
const W = (inner) => `<svg class="art" viewBox="0 0 160 120" aria-hidden="true" focusable="false">${inner}</svg>`;
const ARTS = {
  tasks: W(`<ellipse class="a-soft" cx="80" cy="108" rx="52" ry="7" opacity=".6"/><rect class="a-surf" x="44" y="16" width="72" height="90" rx="10"/><rect class="a-main" x="62" y="9" width="36" height="14" rx="6"/>
    <circle class="a-ok" cx="60" cy="46" r="7"/><path class="a-tick" d="M56.5 46l2.6 2.6 4.6-5"/><rect class="a-line" x="73" y="41" width="30" height="5" rx="2.5"/><rect class="a-line" x="73" y="49" width="20" height="4" rx="2"/>
    <circle class="a-soft" cx="60" cy="68" r="7"/><rect class="a-line" x="73" y="63" width="30" height="5" rx="2.5"/><rect class="a-line" x="73" y="71" width="22" height="4" rx="2"/>
    <circle class="a-soft" cx="60" cy="90" r="7"/><rect class="a-line" x="73" y="85" width="26" height="5" rx="2.5"/>
    <circle class="a-warn" cx="124" cy="30" r="5" opacity=".9"/><circle class="a-main" cx="30" cy="60" r="3.5" opacity=".7"/>`),
  goals: W(`<ellipse class="a-soft" cx="80" cy="108" rx="46" ry="6" opacity=".6"/><circle class="a-soft" cx="80" cy="62" r="42"/><circle class="a-surf" cx="80" cy="62" r="32"/><circle class="a-soft" cx="80" cy="62" r="22"/><circle class="a-main" cx="80" cy="62" r="11"/><circle class="a-surf" cx="80" cy="62" r="4"/>
    <path class="a-stroke" d="M80 62L118 24"/><path class="a-stroke" d="M118 24l1-9m-1 9l9-1"/><circle class="a-warn" cx="30" cy="30" r="4" opacity=".9"/>`),
  habits: W(`<ellipse class="a-soft" cx="80" cy="108" rx="52" ry="7" opacity=".6"/><rect class="a-surf" x="34" y="24" width="92" height="80" rx="12"/><path class="a-main" d="M34 36a12 12 0 0 1 12-12h68a12 12 0 0 1 12 12v8H34z"/>
    <rect class="a-main" x="54" y="14" width="6" height="16" rx="3"/><rect class="a-main" x="100" y="14" width="6" height="16" rx="3"/>
    ${[0,1,2,3].map(c=>[0,1].map(r=>`<circle class="${(c+r)%3===0?'a-soft':'a-ok'}" cx="${54+c*17}" cy="${62+r*20}" r="6"/>`).join('')).join('')}<circle class="a-warn" cx="130" cy="34" r="5"/>`),
  projects: W(`<ellipse class="a-soft" cx="80" cy="108" rx="54" ry="7" opacity=".6"/><path class="a-main" d="M30 40a8 8 0 0 1 8-8h26l9 10h49a8 8 0 0 1 8 8v8H30z" opacity=".85"/><rect class="a-surf" x="30" y="50" width="100" height="54" rx="10"/>
    <rect class="a-soft" x="44" y="62" width="44" height="6" rx="3"/><rect class="a-line" x="44" y="74" width="72" height="5" rx="2.5"/><rect class="a-line" x="44" y="84" width="56" height="5" rx="2.5"/><circle class="a-ok" cx="118" cy="68" r="6"/>`),
  reports: W(`<ellipse class="a-soft" cx="80" cy="108" rx="54" ry="7" opacity=".6"/><rect class="a-surf" x="30" y="22" width="100" height="82" rx="12"/><rect class="a-soft" x="46" y="66" width="14" height="28" rx="4"/><rect class="a-main" x="68" y="50" width="14" height="44" rx="4" opacity=".85"/><rect class="a-main" x="90" y="36" width="14" height="58"  rx="4"/>
    <path class="a-stroke" d="M44 56l22-14 20 8 28-20" opacity=".55"/><circle class="a-warn" cx="116" cy="30" r="4"/>`),
  generic: W(`<ellipse class="a-soft" cx="80" cy="108" rx="48" ry="6" opacity=".6"/><circle class="a-soft" cx="80" cy="58" r="40"/><path class="a-main" d="M80 26l7 19 20 1-16 12 6 20-17-11-17 11 6-20-16-12 20-1z"/><circle class="a-warn" cx="124" cy="36" r="4"/><circle class="a-ok" cx="34" cy="76" r="3.5"/><circle class="a-main" cx="126" cy="84" r="2.5" opacity=".7"/>`)
};
export const art = name => ARTS[name] || '';
