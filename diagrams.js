/* Austin Flashcards — Crisp Offline Educational SVG Diagrams */
(() => {
  'use strict';

  const svgWrap = (w, h, inner) =>
    `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg" style="display:block;max-width:520px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Rounded','PingFang SC',sans-serif;">${inner}</svg>`;

  const DIAGRAMS = {
    /* ==================== MATH ==================== */
    make_ten: svgWrap(460, 140, `
      <rect x="8" y="8" width="444" height="124" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#1e40af">Make a Ten: 8 + 5 = 13</text>
      <circle cx="88" cy="70" r="22" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="88" y="76" text-anchor="middle" font-size="18" font-weight="800" fill="#1e40af">8</text>
      <text x="128" y="76" text-anchor="middle" font-size="18" font-weight="800" fill="#64748b">+</text>
      <circle cx="168" cy="54" r="20" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>
      <text x="168" y="60" text-anchor="middle" font-size="17" font-weight="800" fill="#5b21b6">5</text>
      <line x1="158" y1="72" x2="142" y2="96" stroke="#7c3aed" stroke-width="2"/>
      <line x1="178" y1="72" x2="194" y2="96" stroke="#7c3aed" stroke-width="2"/>
      <circle cx="138" cy="108" r="15" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
      <text x="138" y="113" text-anchor="middle" font-size="14" font-weight="800" fill="#166534">2</text>
      <circle cx="198" cy="108" r="15" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="198" y="113" text-anchor="middle" font-size="14" font-weight="800" fill="#92400e">3</text>
      <path d="M 96 92 Q 112 122 124 114" fill="none" stroke="#16a34a" stroke-width="2" stroke-dasharray="3,2"/>
      <text x="242" y="76" text-anchor="middle" font-size="18" font-weight="800" fill="#64748b">→</text>
      <rect x="266" y="46" width="166" height="58" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="349" y="69" text-anchor="middle" font-size="14" font-weight="800" fill="#15803d">(8 + 2) + 3</text>
      <text x="349" y="92" text-anchor="middle" font-size="15" font-weight="800" fill="#1e40af">= 10 + 3 = 13</text>
    `),

    near_doubles: svgWrap(460, 128, `
      <rect x="8" y="8" width="444" height="112" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#6d28d9">Near Doubles: 7 + 8 = (7 + 7) + 1</text>
      <rect x="34" y="46" width="96" height="36" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="82" y="70" text-anchor="middle" font-size="16" font-weight="800" fill="#1e40af">7</text>
      <text x="148" y="70" text-anchor="middle" font-size="17" font-weight="800" fill="#64748b">+</text>
      <rect x="166" y="46" width="96" height="36" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="214" y="70" text-anchor="middle" font-size="16" font-weight="800" fill="#1e40af">7</text>
      <rect x="268" y="46" width="40" height="36" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="288" y="70" text-anchor="middle" font-size="15" font-weight="800" fill="#b45309">+1</text>
      <text x="330" y="70" text-anchor="middle" font-size="17" font-weight="800" fill="#64748b">=</text>
      <rect x="348" y="46" width="84" height="36" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
      <text x="390" y="70" text-anchor="middle" font-size="16" font-weight="800" fill="#166534">14 + 1 = 15</text>
      <text x="148" y="104" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2563eb">Double 7 = 14</text>
      <text x="288" y="104" text-anchor="middle" font-size="11.5" font-weight="700" fill="#b45309">1 extra</text>
    `),

    even_odd: svgWrap(460, 132, `
      <rect x="8" y="8" width="214" height="116" rx="15" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="115" y="29" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">EVEN (0, 2, 4, 6, 8)</text>
      ${[0,1,2,3].map(i => `<rect x="${30+i*44}" y="42" width="34" height="54" rx="10" fill="#dcfce7" stroke="#16a34a"/><circle cx="${47+i*44}" cy="57" r="7" fill="#16a34a"/><circle cx="${47+i*44}" cy="81" r="7" fill="#16a34a"/>`).join('')}
      <text x="115" y="114" text-anchor="middle" font-size="11.5" font-weight="700" fill="#166534">8 = 4 neat pairs (0 left over)</text>

      <rect x="238" y="8" width="214" height="116" rx="15" fill="#fef2f2" stroke="#fecaca"/>
      <text x="345" y="29" text-anchor="middle" font-size="13" font-weight="800" fill="#b91c1c">ODD (1, 3, 5, 7, 9)</text>
      ${[0,1,2].map(i => `<rect x="${260+i*44}" y="42" width="34" height="54" rx="10" fill="#dcfce7" stroke="#16a34a"/><circle cx="${277+i*44}" cy="57" r="7" fill="#16a34a"/><circle cx="${277+i*44}" cy="81" r="7" fill="#16a34a"/>`).join('')}
      <rect x="392" y="42" width="34" height="54" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-dasharray="3,2"/>
      <circle cx="409" cy="69" r="8" fill="#dc2626"/>
      <text x="345" y="114" text-anchor="middle" font-size="11.5" font-weight="700" fill="#991b1b">7 = 3 pairs + 1 lonely dot!</text>
    `),

    array: svgWrap(460, 144, `
      <rect x="8" y="8" width="444" height="128" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="135" y="28" text-anchor="middle" font-size="12" font-weight="800" fill="#2563eb">4 Columns ↓ (up &amp; down)</text>
      <text x="34" y="82" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7c3aed" transform="rotate(-90 34 82)">3 Rows →</text>
      ${[0,1,2].map(r => [0,1,2,3].map(c => `<circle cx="${82+c*36}" cy="${52+r*30}" r="10" fill="#3b82f6"/>`).join('')).join('')}
      <rect x="242" y="34" width="192" height="84" rx="13" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="338" y="58" text-anchor="middle" font-size="13.5" font-weight="800" fill="#1e293b">3 rows of 4</text>
      <text x="338" y="81" text-anchor="middle" font-size="13" font-weight="700" fill="#7c3aed">4 + 4 + 4 = 12</text>
      <text x="338" y="102" text-anchor="middle" font-size="13" font-weight="700" fill="#2563eb">3 + 3 + 3 + 3 = 12</text>
    `),

    fact_family: svgWrap(460, 144, `
      <rect x="8" y="8" width="444" height="128" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <polygon points="118,28 52,116 184,116" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
      <circle cx="118" cy="36" r="18" fill="#2563eb"/>
      <text x="118" y="42" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">13</text>
      <circle cx="62" cy="110" r="16" fill="#16a34a"/>
      <text x="62" y="116" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">8</text>
      <circle cx="174" cy="110" r="16" fill="#7c3aed"/>
      <text x="174" y="116" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">5</text>
      <text x="118" y="88" text-anchor="middle" font-size="11" font-weight="800" fill="#1e40af">WHOLE</text>
      <rect x="228" y="24" width="206" height="96" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="331" y="46" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">8 + 5 = 13   ·   5 + 8 = 13</text>
      <line x1="246" y1="62" x2="416" y2="62" stroke="#e2e8f0"/>
      <text x="331" y="84" text-anchor="middle" font-size="13" font-weight="800" fill="#b91c1c">13 − 8 = 5   ·   13 − 5 = 8</text>
      <text x="331" y="106" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">Same 3 numbers · 2 add + 2 subtract</text>
    `),

    regrouping: svgWrap(460, 138, `
      <rect x="8" y="8" width="214" height="122" rx="15" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="115" y="28" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e40af">ADD: Carry (10 ones → 1 ten)</text>
      <g fill="#2563eb">${[0,1,2,3,4].map(i=>`<rect x="${28+i*14}" y="46" width="10" height="10" rx="2"/><rect x="${28+i*14}" y="62" width="10" height="10" rx="2"/>`).join('')}</g>
      <text x="118" y="64" text-anchor="middle" font-size="18" font-weight="800" fill="#1e40af">→</text>
      <rect x="148" y="38" width="16" height="62" rx="4" fill="#16a34a"/>
      <text x="188" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#15803d">1 Ten</text>
      <text x="115" y="116" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">Ones ≥ 10? Trade for 1 Ten!</text>

      <rect x="238" y="8" width="214" height="122" rx="15" fill="#fffbeb" stroke="#fde68a"/>
      <text x="345" y="28" text-anchor="middle" font-size="12.5" font-weight="800" fill="#b45309">SUBTRACT: Borrow (1 ten → 10)</text>
      <rect x="264" y="38" width="16" height="62" rx="4" fill="#f59e0b"/>
      <text x="312" y="68" text-anchor="middle" font-size="18" font-weight="800" fill="#b45309">→</text>
      <g fill="#d97706">${[0,1,2,3,4].map(i=>`<rect x="${338+i*16}" y="46" width="11" height="11" rx="2"/><rect x="${338+i*16}" y="64" width="11" height="11" rx="2"/>`).join('')}</g>
      <text x="345" y="116" text-anchor="middle" font-size="11.5" font-weight="700" fill="#92400e">More on the floor? Go next door!</text>
    `),

    bar_model: svgWrap(460, 142, `
      <rect x="8" y="8" width="444" height="126" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b">Comparison Bar Model ("How many more?")</text>
      <text x="28" y="64" font-size="12" font-weight="800" fill="#1e40af">Bigger</text>
      <rect x="88" y="44" width="330" height="28" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="253" y="63" text-anchor="middle" font-size="14" font-weight="800" fill="#1e40af">34 cards</text>
      <text x="28" y="102" font-size="12" font-weight="800" fill="#15803d">Smaller</text>
      <rect x="88" y="82" width="210" height="28" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
      <text x="193" y="101" text-anchor="middle" font-size="14" font-weight="800" fill="#166534">21 cards</text>
      <rect x="304" y="82" width="114" height="28" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2" stroke-dasharray="4,3"/>
      <text x="361" y="101" text-anchor="middle" font-size="13" font-weight="800" fill="#b45309">? = 34 − 21</text>
    `),

    ruler: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <rect x="46" y="30" width="210" height="20" rx="10" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>
      <polygon points="256,30 274,40 256,50" fill="#fde68a" stroke="#d97706" stroke-width="1.5"/>
      <text x="150" y="44" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">Object starts at 0!</text>
      <rect x="30" y="64" width="400" height="36" rx="6" fill="#ffffff" stroke="#334155" stroke-width="2"/>
      ${[0,1,2,3,4,5,6,7,8].map(i => `<line x1="${46+i*44}" y1="64" x2="${46+i*44}" y2="80" stroke="#334155" stroke-width="2"/><text x="${46+i*44}" y="95" text-anchor="middle" font-size="12" font-weight="800" fill="${i===0?'#16a34a':'#334155'}">${i}</text>`).join('')}
      <text x="46" y="118" text-anchor="middle" font-size="11" font-weight="800" fill="#16a34a">↑ Align at 0</text>
      <text x="310" y="118" text-anchor="middle" font-size="11.5" font-weight="700" fill="#64748b">Smaller unit (cm) → Bigger number!</text>
    `),

    perimeter_area: svgWrap(460, 146, `
      <rect x="8" y="8" width="214" height="130" rx="15" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="115" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#1e40af">PERIMETER = Fence Outside</text>
      <rect x="58" y="48" width="114" height="54" rx="4" fill="#ffffff" stroke="#2563eb" stroke-width="4"/>
      <text x="115" y="43" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">5 cm</text>
      <text x="115" y="116" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">5 cm</text>
      <text x="41" y="79" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">3</text>
      <text x="189" y="79" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">3</text>
      <text x="115" y="80" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d4ed8">5+3+5+3 = 16 cm</text>

      <rect x="238" y="8" width="214" height="130" rx="15" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="345" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">AREA = Tiles Inside</text>
      ${[0,1,2].map(r => [0,1,2,3,4].map(c => `<rect x="${288+c*23}" y="${44+r*20}" width="21" height="18" fill="#86efac" stroke="#16a34a" stroke-width="1.2"/>`).join('')).join('')}
      <text x="345" y="124" text-anchor="middle" font-size="12" font-weight="800" fill="#166534">3 × 5 = 15 square units</text>
    `),

    line_plot: svgWrap(460, 140, `
      <rect x="8" y="8" width="444" height="124" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b">Line Plot (Each × = 1 item)</text>
      <line x1="46" y1="100" x2="414" y2="100" stroke="#334155" stroke-width="2.5"/>
      ${[3,4,5,6,7].map((n,i)=>`<line x1="${82+i*74}" y1="94" x2="${82+i*74}" y2="106" stroke="#334155" stroke-width="2"/><text x="${82+i*74}" y="121" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">${n} in</text>`).join('')}
      <text x="82" y="88" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">×</text>
      <text x="156" y="88" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">×</text>
      <text x="156" y="70" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">×</text>
      <text x="230" y="88" text-anchor="middle" font-size="16" font-weight="800" fill="#dc2626">×</text>
      <text x="230" y="70" text-anchor="middle" font-size="16" font-weight="800" fill="#dc2626">×</text>
      <text x="230" y="52" text-anchor="middle" font-size="16" font-weight="800" fill="#dc2626">×</text>
      <text x="304" y="88" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">×</text>
      <text x="378" y="88" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">×</text>
      <text x="378" y="70" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">×</text>
    `),

    polygons_2d: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <polygon points="68,30 34,92 102,92" fill="#dbeafe" stroke="#2563eb" stroke-width="2.5"/>
      <text x="68" y="112" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1e40af">Triangle (3)</text>
      <rect x="134" y="36" width="66" height="54" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/>
      <text x="167" y="112" text-anchor="middle" font-size="11.5" font-weight="800" fill="#166534">Quad (4)</text>
      <polygon points="274,28 308,52 295,92 253,92 240,52" fill="#ede9fe" stroke="#7c3aed" stroke-width="2.5"/>
      <text x="274" y="112" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5b21b6">Pentagon (5)</text>
      <polygon points="374,30 404,30 419,60 404,90 374,90 359,60" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
      <text x="389" y="112" text-anchor="middle" font-size="11.5" font-weight="800" fill="#92400e">Hexagon (6)</text>
    `),

    solids_3d: svgWrap(460, 138, `
      <rect x="8" y="8" width="444" height="122" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <g transform="translate(36,34)">
        <rect x="0" y="14" width="46" height="46" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
        <polygon points="0,14 16,0 62,0 46,14" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
        <polygon points="46,14 62,0 62,46 46,60" fill="#93c5fd" stroke="#2563eb" stroke-width="2"/>
        <text x="31" y="82" text-anchor="middle" font-size="11" font-weight="800" fill="#1e40af">Cube (6F·12E·8V)</text>
      </g>
      <g transform="translate(154,32)">
        <ellipse cx="28" cy="12" rx="24" ry="9" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/>
        <path d="M4,12 L4,54 A24,9 0 0,0 52,54 L52,12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
        <ellipse cx="28" cy="12" rx="24" ry="9" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/>
        <text x="28" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="#166534">Cylinder (2F·0V)</text>
      </g>
      <g transform="translate(262,32)">
        <polygon points="28,2 4,56 52,56" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>
        <ellipse cx="28" cy="56" rx="24" ry="8" fill="#ddd6fe" stroke="#7c3aed" stroke-width="2"/>
        <text x="28" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="#5b21b6">Cone (1F·1V)</text>
      </g>
      <g transform="translate(366,32)">
        <polygon points="28,4 4,56 52,56" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <line x1="28" y1="4" x2="36" y2="62" stroke="#d97706" stroke-width="2"/>
        <polygon points="4,56 36,62 52,56" fill="#fde68a" stroke="#d97706" stroke-width="1.5"/>
        <text x="28" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">Pyramid (1 point!)</text>
      </g>
    `),

    fractions: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <g transform="translate(76,58)">
        <circle r="32" fill="#fff" stroke="#2563eb" stroke-width="2.5"/>
        <path d="M0,-32 A32,32 0 0,1 0,32 Z" fill="#93c5fd"/>
        <line x1="0" y1="-32" x2="0" y2="32" stroke="#2563eb" stroke-width="2"/>
        <text y="52" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">1/2 (Halves)</text>
      </g>
      <g transform="translate(194,58)">
        <circle r="32" fill="#fff" stroke="#16a34a" stroke-width="2.5"/>
        <path d="M0,0 L0,-32 A32,32 0 0,1 27.7,16 Z" fill="#86efac"/>
        <line x1="0" y1="0" x2="0" y2="-32" stroke="#16a34a" stroke-width="2"/>
        <line x1="0" y1="0" x2="27.7" y2="16" stroke="#16a34a" stroke-width="2"/>
        <line x1="0" y1="0" x2="-27.7" y2="16" stroke="#16a34a" stroke-width="2"/>
        <text y="52" text-anchor="middle" font-size="12" font-weight="800" fill="#166534">1/3 (Thirds)</text>
      </g>
      <g transform="translate(312,58)">
        <circle r="32" fill="#fff" stroke="#7c3aed" stroke-width="2.5"/>
        <path d="M0,0 L0,-32 A32,32 0 0,1 32,0 Z" fill="#c4b5fd"/>
        <line x1="0" y1="-32" x2="0" y2="32" stroke="#7c3aed" stroke-width="2"/>
        <line x1="-32" y1="0" x2="32" y2="0" stroke="#7c3aed" stroke-width="2"/>
        <text y="52" text-anchor="middle" font-size="12" font-weight="800" fill="#5b21b6">1/4 (Fourths)</text>
      </g>
      <text x="406" y="54" text-anchor="middle" font-size="11.5" font-weight="800" fill="#dc2626">Parts MUST</text>
      <text x="406" y="70" text-anchor="middle" font-size="11.5" font-weight="800" fill="#dc2626">be EQUAL!</text>
    `),

    coins: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <circle cx="62" cy="56" r="22" fill="#fed7aa" stroke="#c2410c" stroke-width="2.5"/>
      <text x="62" y="61" text-anchor="middle" font-size="14" font-weight="800" fill="#9a3412">1¢</text>
      <text x="62" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="#9a3412">Penny</text>

      <circle cx="144" cy="56" r="25" fill="#e2e8f0" stroke="#64748b" stroke-width="2.5"/>
      <text x="144" y="61" text-anchor="middle" font-size="14" font-weight="800" fill="#334155">5¢</text>
      <text x="144" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">Nickel</text>

      <circle cx="222" cy="56" r="19" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <text x="222" y="61" text-anchor="middle" font-size="13" font-weight="800" fill="#0369a1">10¢</text>
      <text x="222" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="#0369a1">Dime (tiny!)</text>

      <circle cx="306" cy="56" r="28" fill="#ede9fe" stroke="#6d28d9" stroke-width="2.5"/>
      <text x="306" y="61" text-anchor="middle" font-size="14" font-weight="800" fill="#5b21b6">25¢</text>
      <text x="306" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="#5b21b6">Quarter</text>

      <circle cx="398" cy="56" r="32" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
      <text x="398" y="61" text-anchor="middle" font-size="14" font-weight="800" fill="#92400e">50¢</text>
      <text x="398" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">Half-Dollar</text>
    `),

    clock: svgWrap(460, 148, `
      <rect x="8" y="8" width="444" height="132" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <g transform="translate(115,74)">
        <circle r="52" fill="#fff" stroke="#2563eb" stroke-width="3"/>
        <text y="-36" text-anchor="middle" font-size="11" font-weight="800" fill="#1e40af">12 (:00)</text>
        <text x="36" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#16a34a">3 (:15)</text>
        <text y="44" text-anchor="middle" font-size="11" font-weight="800" fill="#7c3aed">6 (:30)</text>
        <text x="-35" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#d97706">9 (:45)</text>
        <line x1="0" y1="0" x2="22" y2="-14" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="0" y2="30" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>
        <circle r="4" fill="#1e293b"/>
      </g>
      <rect x="206" y="24" width="228" height="100" rx="12" fill="#fff" stroke="#cbd5e1"/>
      <text x="222" y="46" font-size="12.5" font-weight="800" fill="#dc2626">Short hand = HOUR</text>
      <text x="222" y="66" font-size="12.5" font-weight="800" fill="#2563eb">Long hand = MINUTES (×5)</text>
      <text x="222" y="88" font-size="12" font-weight="700" fill="#16a34a">:15 = Quarter past  ·  :30 = Half past</text>
      <text x="222" y="108" font-size="12" font-weight="700" fill="#d97706">:45 = Quarter to (next hour!)</text>
    `),

    bar_graph: svgWrap(460, 140, `
      <rect x="8" y="8" width="444" height="124" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="26" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e293b">Bar Graph (Always check the Scale!)</text>
      <line x1="66" y1="36" x2="66" y2="108" stroke="#334155" stroke-width="2"/>
      <line x1="66" y1="108" x2="416" y2="108" stroke="#334155" stroke-width="2"/>
      <text x="54" y="110" text-anchor="end" font-size="11" font-weight="700" fill="#64748b">0</text>
      <text x="54" y="86" text-anchor="end" font-size="11" font-weight="700" fill="#64748b">4</text>
      <text x="54" y="62" text-anchor="end" font-size="11" font-weight="700" fill="#64748b">8</text>
      <text x="54" y="42" text-anchor="end" font-size="11" font-weight="700" fill="#64748b">12</text>
      <rect x="96" y="60" width="54" height="48" rx="6" fill="#3b82f6"/>
      <text x="123" y="123" text-anchor="middle" font-size="11.5" font-weight="700" fill="#334155">Soccer (8)</text>
      <rect x="196" y="42" width="54" height="66" rx="6" fill="#16a34a"/>
      <text x="223" y="123" text-anchor="middle" font-size="11.5" font-weight="700" fill="#334155">Swim (11)</text>
      <rect x="296" y="78" width="54" height="30" rx="6" fill="#f59e0b"/>
      <text x="323" y="123" text-anchor="middle" font-size="11.5" font-weight="700" fill="#334155">Art (5)</text>
    `),

    place_value: svgWrap(460, 144, `
      <rect x="8" y="8" width="444" height="128" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b">Place Value: 345 = 300 + 40 + 5</text>
      <rect x="34" y="40" width="52" height="52" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <rect x="42" y="48" width="52" height="52" rx="6" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
      <rect x="50" y="56" width="52" height="52" rx="6" fill="#93c5fd" stroke="#2563eb" stroke-width="2"/>
      <text x="76" y="87" text-anchor="middle" font-size="13" font-weight="800" fill="#1e3a8a">100×3</text>
      <text x="72" y="126" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1e40af">3 Hundreds (300)</text>

      ${[0,1,2,3].map(i=>`<rect x="${186+i*18}" y="44" width="12" height="62" rx="3" fill="#86efac" stroke="#16a34a" stroke-width="1.8"/>`).join('')}
      <text x="219" y="126" text-anchor="middle" font-size="11.5" font-weight="800" fill="#166534">4 Tens (40)</text>

      ${[0,1,2,3,4].map(i=>`<rect x="${318+i*20}" y="86" width="14" height="14" rx="3" fill="#fde68a" stroke="#d97706" stroke-width="1.8"/>`).join('')}
      <text x="365" y="126" text-anchor="middle" font-size="11.5" font-weight="800" fill="#b45309">5 Ones (5)</text>
    `),

    compare_3digit: svgWrap(460, 128, `
      <rect x="8" y="8" width="444" height="112" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="28" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e293b">Compare Left → Right (Hundreds → Tens → Ones)</text>
      <rect x="52" y="42" width="110" height="44" rx="12" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="107" y="71" text-anchor="middle" font-size="22" font-weight="800" fill="#1e40af">4<tspan fill="#dc2626">7</tspan>2</text>
      <text x="230" y="73" text-anchor="middle" font-size="30" font-weight="900" fill="#16a34a">&gt;</text>
      <rect x="298" y="42" width="110" height="44" rx="12" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/>
      <text x="353" y="71" text-anchor="middle" font-size="22" font-weight="800" fill="#334155">4<tspan fill="#dc2626">5</tspan>9</text>
      <text x="230" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#166534">Hundreds tie (4 = 4) → Check Tens: 7 &gt; 5! Open mouth eats the BIGGER number!</text>
    `),

    number_line: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="27" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e40af">Open Number Line: 47 + 23 = 70</text>
      <line x1="36" y1="94" x2="424" y2="94" stroke="#334155" stroke-width="2.5"/>
      <path d="M 70 92 Q 130 40 190 92" fill="none" stroke="#2563eb" stroke-width="2.5"/>
      <text x="130" y="54" text-anchor="middle" font-size="12.5" font-weight="800" fill="#2563eb">+10</text>
      <path d="M 190 92 Q 250 40 310 92" fill="none" stroke="#2563eb" stroke-width="2.5"/>
      <text x="250" y="54" text-anchor="middle" font-size="12.5" font-weight="800" fill="#2563eb">+10</text>
      <path d="M 310 92 Q 350 56 390 92" fill="none" stroke="#16a34a" stroke-width="2.5"/>
      <text x="350" y="64" text-anchor="middle" font-size="12.5" font-weight="800" fill="#16a34a">+3</text>
      ${[[70,'47'],[190,'57'],[310,'67'],[390,'70']].map(([x,v])=>`<circle cx="${x}" cy="94" r="5" fill="#1e293b"/><text x="${x}" y="114" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b">${v}</text>`).join('')}
    `),

    /* ==================== SCIENCE ==================== */
    inquiry_tools: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f0fdfa" stroke="#ccfbf1"/>
      ${[
        [64, '🔍', 'Hand Lens', 'Observe ONLY'],
        [174, '⚖️', 'Balance', 'Mass (g / kg)'],
        [284, '🌡️', 'Thermometer', '0°C / 100°C'],
        [394, '📏', 'Ruler', 'Length (cm/m)']
      ].map(([x,ic,t,s])=>`<rect x="${x-48}" y="22" width="96" height="82" rx="12" fill="#fff" stroke="#99f6e4"/><text x="${x}" y="52" text-anchor="middle" font-size="22">${ic}</text><text x="${x}" y="74" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f766e">${t}</text><text x="${x}" y="92" text-anchor="middle" font-size="10.5" font-weight="650" fill="#475569">${s}</text>`).join('')}
    `),

    fair_test: svgWrap(460, 136, `
      <rect x="8" y="8" width="444" height="120" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="27" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f766e">Fair Test = Change ONLY 1 Variable!</text>
      <rect x="30" y="40" width="186" height="74" rx="12" fill="#fffbeb" stroke="#fde68a"/>
      <text x="123" y="61" text-anchor="middle" font-size="13" font-weight="800" fill="#b45309">☀️ Plant A (Sun)</text>
      <text x="123" y="82" text-anchor="middle" font-size="11.5" fill="#475569">Same pot · Same soil</text>
      <text x="123" y="99" text-anchor="middle" font-size="11.5" fill="#475569">Same water (50 mL)</text>
      <text x="230" y="82" text-anchor="middle" font-size="14" font-weight="900" fill="#0f766e">VS</text>
      <rect x="244" y="40" width="186" height="74" rx="12" fill="#f1f5f9" stroke="#cbd5e1"/>
      <text x="337" y="61" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">🌑 Plant B (Shade)</text>
      <text x="337" y="82" text-anchor="middle" font-size="11.5" fill="#475569">Same pot · Same soil</text>
      <text x="337" y="99" text-anchor="middle" font-size="11.5" fill="#475569">Same water (50 mL)</text>
    `),

    engineering_cycle: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="27" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e40af">5-Step Engineering Design Process</text>
      ${[
        [54,'1. Ask','#fee2e2','#b91c1c'],
        [142,'2. Imagine','#fef3c7','#b45309'],
        [230,'3. Plan','#dbeafe','#1e40af'],
        [318,'4. Create','#ede9fe','#6d28d9'],
        [406,'5. Improve','#dcfce7','#15803d']
      ].map(([x,lbl,bg,fg],i)=>`<rect x="${x-36}" y="46" width="72" height="40" rx="10" fill="${bg}"/><text x="${x}" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${fg}">${lbl}</text>${i<4?`<text x="${x+44}" y="71" text-anchor="middle" font-size="14" font-weight="800" fill="#94a3b8">→</text>`:''}`).join('')}
      <text x="230" y="106" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">Create and test your model. Improve it, test again and share your results.</text>
    `),

    parachute_forces: svgWrap(460, 144, `
      <rect x="8" y="8" width="444" height="128" rx="16" fill="#f0fdfa" stroke="#ccfbf1"/>
      <path d="M 100 66 A 48 42 0 0 1 196 66 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="2.5"/>
      <line x1="108" y1="66" x2="148" y2="108" stroke="#64748b" stroke-width="1.5"/>
      <line x1="148" y1="66" x2="148" y2="108" stroke="#64748b" stroke-width="1.5"/>
      <line x1="188" y1="66" x2="148" y2="108" stroke="#64748b" stroke-width="1.5"/>
      <rect x="138" y="106" width="20" height="16" rx="4" fill="#f59e0b"/>
      <line x1="70" y1="90" x2="70" y2="38" stroke="#16a34a" stroke-width="3.5"/>
      <polygon points="70,30 63,42 77,42" fill="#16a34a"/>
      <text x="70" y="106" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803d">Air Push UP</text>
      <line x1="226" y1="42" x2="226" y2="96" stroke="#dc2626" stroke-width="3.5"/>
      <polygon points="226,104 219,92 233,92" fill="#dc2626"/>
      <text x="226" y="118" text-anchor="middle" font-size="10.5" font-weight="800" fill="#b91c1c">Gravity DOWN</text>
      <rect x="266" y="30" width="170" height="84" rx="12" fill="#fff" stroke="#99f6e4"/>
      <text x="351" y="54" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f766e">Bigger Canopy</text>
      <text x="351" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">= More Air Caught</text>
      <text x="351" y="96" text-anchor="middle" font-size="12.5" font-weight="800" fill="#16a34a">= SLOWER Fall!</text>
    `),

    animal_groups: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      ${[
        [46,'🦁','Mammal','Fur · Milk'],
        [119,'🦅','Bird','Feathers'],
        [192,'🦎','Reptile','Dry Scales'],
        [265,'🐸','Amphibian','Wet Skin'],
        [338,'🐟','Fish','Gills · Fins'],
        [411,'🐞','Insect','6 Legs']
      ].map(([x,ic,t,s])=>`<rect x="${x-33}" y="22" width="66" height="90" rx="11" fill="#fff" stroke="#e2e8f0"/><text x="${x}" y="52" text-anchor="middle" font-size="22">${ic}</text><text x="${x}" y="76" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1e293b">${t}</text><text x="${x}" y="94" text-anchor="middle" font-size="9.5" font-weight="650" fill="#64748b">${s}</text>`).join('')}
    `),

    butterfly_cycle: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f5f3ff" stroke="#e9d5ff"/>
      <text x="230" y="27" text-anchor="middle" font-size="12.5" font-weight="800" fill="#6d28d9">Complete Metamorphosis (4 Stages)</text>
      ${[
        [68,'🥚','1. Egg'],
        [176,'🐛','2. Larva'],
        [284,'🫛','3. Pupa'],
        [392,'🦋','4. Adult']
      ].map(([x,ic,lbl],i)=>`<rect x="${x-42}" y="42" width="84" height="60" rx="12" fill="#fff" stroke="#d8b4fe"/><text x="${x}" y="69" text-anchor="middle" font-size="22">${ic}</text><text x="${x}" y="91" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5b21b6">${lbl}</text>${i<3?`<text x="${x+54}" y="76" text-anchor="middle" font-size="16" font-weight="800" fill="#7c3aed">→</text>`:''}`).join('')}
    `),

    frog_cycle: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="230" y="27" text-anchor="middle" font-size="12.5" font-weight="800" fill="#15803d">Frog Life Cycle (Water → Land)</text>
      ${[
        [68,'🫧','1. Eggs'],
        [176,'🐟','2. Tadpole'],
        [284,'🦎','3. Froglet'],
        [392,'🐸','4. Adult']
      ].map(([x,ic,lbl],i)=>`<rect x="${x-42}" y="42" width="84" height="60" rx="12" fill="#fff" stroke="#86efac"/><text x="${x}" y="69" text-anchor="middle" font-size="22">${ic}</text><text x="${x}" y="91" text-anchor="middle" font-size="11.5" font-weight="800" fill="#166534">${lbl}</text>${i<3?`<text x="${x+54}" y="76" text-anchor="middle" font-size="16" font-weight="800" fill="#16a34a">→</text>`:''}`).join('')}
    `),

    plant_parts: svgWrap(460, 152, `
      <rect x="8" y="8" width="444" height="136" rx="16" fill="#f0fdf4" stroke="#bbf7d0"/>
      <rect x="20" y="106" width="176" height="28" rx="8" fill="#d6b38c"/>
      <line x1="108" y1="44" x2="108" y2="108" stroke="#15803d" stroke-width="5"/>
      <ellipse cx="80" cy="76" rx="22" ry="10" fill="#22c55e" transform="rotate(-20 80 76)"/>
      <ellipse cx="136" cy="72" rx="22" ry="10" fill="#22c55e" transform="rotate(20 136 72)"/>
      <circle cx="108" cy="34" r="14" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>
      <path d="M108,108 L92,126 M108,108 L108,128 M108,108 L124,126" stroke="#78350f" stroke-width="2.5"/>
      <rect x="214" y="20" width="224" height="112" rx="12" fill="#fff" stroke="#bbf7d0"/>
      <text x="228" y="42" font-size="12" font-weight="800" fill="#b45309">🌼 Flower → makes seeds</text>
      <text x="228" y="64" font-size="12" font-weight="800" fill="#15803d">🍃 Leaves → make food (sunlight)</text>
      <text x="228" y="86" font-size="12" font-weight="800" fill="#0f766e">🌿 Stem → holds up &amp; carries water</text>
      <text x="228" y="108" font-size="12" font-weight="800" fill="#78350f">🌱 Roots → absorb water &amp; anchor</text>
    `),

    food_chain: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#fffbeb" stroke="#fde68a"/>
      <text x="230" y="27" text-anchor="middle" font-size="12.5" font-weight="800" fill="#b45309">Food Chain (Arrows show ENERGY flow →)</text>
      ${[
        [68,'☀️','Sun','Energy'],
        [176,'🌱','Plant','Producer'],
        [284,'🐇','Rabbit','Herbivore'],
        [392,'🦊','Fox','Carnivore']
      ].map(([x,ic,t,s],i)=>`<rect x="${x-42}" y="40" width="84" height="66" rx="12" fill="#fff" stroke="#fcd34d"/><text x="${x}" y="66" text-anchor="middle" font-size="21">${ic}</text><text x="${x}" y="84" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1e293b">${t}</text><text x="${x}" y="99" text-anchor="middle" font-size="10" font-weight="700" fill="#b45309">${s}</text>${i<3?`<text x="${x+54}" y="76" text-anchor="middle" font-size="17" font-weight="900" fill="#d97706">→</text>`:''}`).join('')}
    `),

    earth_changes: svgWrap(460, 134, `
      <rect x="8" y="8" width="214" height="118" rx="15" fill="#fff7ed" stroke="#fed7aa"/>
      <text x="115" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#c2410c">WEATHERING = BREAKS</text>
      <text x="115" y="68" text-anchor="middle" font-size="26">🪨 → 🪨 🪨</text>
      <text x="115" y="96" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9a3412">Breaks rock into smaller</text>
      <text x="115" y="112" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9a3412">pieces IN PLACE</text>

      <rect x="238" y="8" width="214" height="118" rx="15" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="345" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">EROSION = MOVES</text>
      <text x="345" y="68" text-anchor="middle" font-size="26">💨🌊 🪨 ➔➔</text>
      <text x="345" y="96" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">Wind / water / ice CARRIES</text>
      <text x="345" y="112" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">broken rock &amp; soil AWAY</text>
    `),

    three_rs: svgWrap(460, 120, `
      <rect x="8" y="8" width="444" height="104" rx="16" fill="#f0fdf4" stroke="#bbf7d0"/>
      ${[
        [86,'✂️','REDUCE','Use LESS'],
        [230,'🔁','REUSE','Use AGAIN'],
        [374,'♻️','RECYCLE','Make NEW']
      ].map(([x,ic,t,s])=>`<rect x="${x-62}" y="22" width="124" height="76" rx="13" fill="#fff" stroke="#86efac"/><text x="${x}" y="49" text-anchor="middle" font-size="20">${ic}</text><text x="${x}" y="70" text-anchor="middle" font-size="12.5" font-weight="800" fill="#15803d">${t}</text><text x="${x}" y="87" text-anchor="middle" font-size="11" font-weight="650" fill="#475569">${s}</text>`).join('')}
    `),

    /* ==================== SOCIAL STUDIES ==================== */
    primary_secondary: svgWrap(460, 134, `
      <rect x="8" y="8" width="214" height="118" rx="15" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="115" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">PRIMARY SOURCE</text>
      <text x="115" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">Firsthand evidence</text>
      <text x="115" y="82" text-anchor="middle" font-size="22">📷 📖 ✉️ 🏺</text>
      <text x="115" y="109" text-anchor="middle" font-size="11" font-weight="650" fill="#475569">Photo · Diary · Letter · Artifact</text>

      <rect x="238" y="8" width="214" height="118" rx="15" fill="#f8fafc" stroke="#cbd5e1"/>
      <text x="345" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">SECONDARY SOURCE</text>
      <text x="345" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#475569">Explains other sources</text>
      <text x="345" y="82" text-anchor="middle" font-size="22">📚 📰 💻</text>
      <text x="345" y="109" text-anchor="middle" font-size="11" font-weight="650" fill="#475569">History book · Biography</text>
    `),

    timeline: svgWrap(460, 122, `
      <rect x="8" y="8" width="444" height="106" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="58" y="28" font-size="11" font-weight="800" fill="#64748b">← OLDEST (Past)</text>
      <text x="402" y="28" text-anchor="end" font-size="11" font-weight="800" fill="#2563eb">NEWEST (Present) →</text>
      <line x1="40" y1="68" x2="416" y2="68" stroke="#2563eb" stroke-width="3"/>
      <polygon points="424,68 412,61 412,75" fill="#2563eb"/>
      ${[[76,'1960','Grandpa'],[180,'1992','Parents'],[284,'2018','Austin Born'],[376,'2026','Grade 2']].map(([x,yr,lb])=>`<circle cx="${x}" cy="68" r="7" fill="#fff" stroke="#2563eb" stroke-width="3"/><text x="${x}" y="52" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">${yr}</text><text x="${x}" y="94" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">${lb}</text>`).join('')}
    `),

    communities: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      ${[
        [86,'🏙️','URBAN','Big city · tall buildings'],
        [230,'🏡','SUBURBAN','Houses · yards · near city'],
        [374,'🚜','RURAL','Farms · open land']
      ].map(([x,ic,t,s])=>`<rect x="${x-64}" y="20" width="128" height="84" rx="13" fill="#fff" stroke="#e2e8f0"/><text x="${x}" y="49" text-anchor="middle" font-size="22">${ic}</text><text x="${x}" y="71" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">${t}</text><text x="${x}" y="90" text-anchor="middle" font-size="10.5" font-weight="650" fill="#64748b">${s}</text>`).join('')}
    `),

    compass_map: svgWrap(460, 144, `
      <rect x="8" y="8" width="444" height="128" rx="16" fill="#fffbeb" stroke="#fde68a"/>
      <g transform="translate(115,72)">
        <circle r="44" fill="#fff" stroke="#d97706" stroke-width="2.5"/>
        <polygon points="0,-34 -8,0 8,0" fill="#dc2626"/>
        <polygon points="0,34 -8,0 8,0" fill="#cbd5e1"/>
        <polygon points="34,0 0,-7 0,7" fill="#94a3b8"/>
        <polygon points="-34,0 0,-7 0,7" fill="#94a3b8"/>
        <text y="-48" text-anchor="middle" font-size="12" font-weight="900" fill="#dc2626">N</text>
        <text y="58" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">S</text>
        <text x="53" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">E</text>
        <text x="-53" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">W</text>
      </g>
      <rect x="206" y="24" width="228" height="96" rx="12" fill="#fff" stroke="#fde68a"/>
      <text x="224" y="48" font-size="12.5" font-weight="800" fill="#92400e">3 Must-Have Map Parts:</text>
      <text x="224" y="70" font-size="12" font-weight="700" fill="#334155">1. Title → tells what map shows</text>
      <text x="224" y="90" font-size="12" font-weight="700" fill="#334155">2. Map Key → explains symbols</text>
      <text x="224" y="110" font-size="12" font-weight="700" fill="#334155">3. Compass Rose → N · E · S · W</text>
    `),

    budget_bar: svgWrap(460, 128, `
      <rect x="8" y="8" width="444" height="112" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="28" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e293b">Smart Budget Rule: Pay NEEDS First!</text>
      <rect x="34" y="44" width="190" height="36" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
      <text x="129" y="67" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">1. NEEDS (Food/Home)</text>
      <rect x="230" y="44" width="106" height="36" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="283" y="67" text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">2. WANTS</text>
      <rect x="342" y="44" width="84" height="36" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="384" y="67" text-anchor="middle" font-size="13" font-weight="800" fill="#1e40af">3. SAVE</text>
      <text x="230" y="104" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Money Saved = Starting Budget − (Needs + Wants)</text>
    `),

    supply_demand: svgWrap(460, 126, `
      <rect x="8" y="8" width="214" height="110" rx="15" fill="#fef2f2" stroke="#fecaca"/>
      <text x="115" y="34" text-anchor="middle" font-size="12.5" font-weight="800" fill="#b91c1c">High Demand + Low Supply</text>
      <text x="115" y="70" text-anchor="middle" font-size="22" font-weight="900" fill="#dc2626">PRICE GOES UP ↑</text>
      <text x="115" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#7f1d1d">Rare item, many buyers</text>

      <rect x="238" y="8" width="214" height="110" rx="15" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="345" y="34" text-anchor="middle" font-size="12.5" font-weight="800" fill="#15803d">Low Demand + High Supply</text>
      <text x="345" y="70" text-anchor="middle" font-size="22" font-weight="900" fill="#16a34a">PRICE GOES DOWN ↓</text>
      <text x="345" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">Lots left over → Sale!</text>
    `),

    goods_services: svgWrap(460, 124, `
      <rect x="8" y="8" width="214" height="108" rx="15" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="115" y="32" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">GOODS (Things you hold)</text>
      <text x="115" y="68" text-anchor="middle" font-size="24">🍎 ⚽ 📚 ✏️ </text>
      <text x="115" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#1e40af">Touch, buy &amp; take home</text>
      <rect x="238" y="8" width="214" height="108" rx="15" fill="#f5f3ff" stroke="#ddd6fe"/>
      <text x="345" y="32" text-anchor="middle" font-size="13" font-weight="800" fill="#6d28d9">SERVICES (Helpful jobs)</text>
      <text x="345" y="68" text-anchor="middle" font-size="24">💇 🩺 👩‍🏫 🚌</text>
      <text x="345" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#5b21b6">Actions people do for you</text>
    `),

    /* ==================== ENGLISH ==================== */
    pie_purpose: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <g transform="translate(86,67)">
        <circle r="44" fill="#fff"/>
        <path d="M0,0 L0,-44 A44,44 0 0,1 38,22 Z" fill="#fca5a5"/>
        <path d="M0,0 L38,22 A44,44 0 0,1 -38,22 Z" fill="#93c5fd"/>
        <path d="M0,0 L-38,22 A44,44 0 0,1 0,-44 Z" fill="#fde047"/>
        <text x="16" y="-10" text-anchor="middle" font-size="14" font-weight="900" fill="#991b1b">P</text>
        <text x="0" y="26" text-anchor="middle" font-size="14" font-weight="900" fill="#1e40af">I</text>
        <text x="-17" y="-10" text-anchor="middle" font-size="14" font-weight="900" fill="#854d0e">E</text>
      </g>
      <text x="160" y="42" font-size="13" font-weight="800" fill="#b91c1c">P = Persuade (convince you: "buy / should")</text>
      <text x="160" y="72" font-size="13" font-weight="800" fill="#1d4ed8">I = Inform (teach true facts &amp; steps)</text>
      <text x="160" y="102" font-size="13" font-weight="800" fill="#a16207">E = Entertain (fun or exciting story)</text>
    `),

    central_idea: svgWrap(460, 140, `
      <rect x="8" y="8" width="444" height="124" rx="16" fill="#eff6ff" stroke="#bfdbfe"/>
      <path d="M 100 66 A 130 52 0 0 1 360 66 Z" fill="#2563eb"/>
      <text x="230" y="54" text-anchor="middle" font-size="13.5" font-weight="800" fill="#ffffff">CENTRAL IDEA = The Big Umbrella Sentence</text>
      <line x1="230" y1="66" x2="230" y2="112" stroke="#1e40af" stroke-width="3"/>
      <rect x="44" y="82" width="110" height="32" rx="9" fill="#fff" stroke="#93c5fd"/>
      <text x="99" y="102" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">Detail 1</text>
      <rect x="175" y="82" width="110" height="32" rx="9" fill="#fff" stroke="#93c5fd"/>
      <text x="230" y="102" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">Detail 2</text>
      <rect x="306" y="82" width="110" height="32" rx="9" fill="#fff" stroke="#93c5fd"/>
      <text x="361" y="102" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">Detail 3</text>
    `),

    story_mountain: svgWrap(460, 138, `
      <rect x="8" y="8" width="444" height="122" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <polyline points="42,106 135,76 230,30 325,76 418,106" fill="none" stroke="#2563eb" stroke-width="3.5" stroke-linejoin="round"/>
      ${[
        [42,106,'1. Start','#64748b'],
        [135,76,'2. Problem','#d97706'],
        [230,30,'3. Climax!','#dc2626'],
        [325,76,'4. Solution','#16a34a'],
        [418,106,'5. Lesson','#2563eb']
      ].map(([x,y,lb,col])=>`<circle cx="${x}" cy="${y}" r="6" fill="${col}"/><text x="${x}" y="${y<45?21:y-12}" text-anchor="middle" font-size="11" font-weight="800" fill="${col}">${lb}</text>`).join('')}
    `),

    cause_effect: svgWrap(460, 120, `
      <rect x="8" y="8" width="444" height="104" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <rect x="28" y="28" width="174" height="64" rx="13" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
      <text x="115" y="54" text-anchor="middle" font-size="14" font-weight="800" fill="#b45309">CAUSE (Why?)</text>
      <text x="115" y="76" text-anchor="middle" font-size="11.5" font-weight="650" fill="#78350f">Happens FIRST (because)</text>
      <text x="230" y="68" text-anchor="middle" font-size="24" font-weight="900" fill="#2563eb">→</text>
      <rect x="258" y="28" width="174" height="64" rx="13" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="345" y="54" text-anchor="middle" font-size="14" font-weight="800" fill="#1e40af">EFFECT (What?)</text>
      <text x="345" y="76" text-anchor="middle" font-size="11.5" font-weight="650" fill="#1e3a8a">Happens NEXT (so)</text>
    `),

    venn_compare: svgWrap(460, 134, `
      <rect x="8" y="8" width="444" height="118" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <circle cx="176" cy="68" r="48" fill="#dbeafe" fill-opacity="0.7" stroke="#2563eb" stroke-width="2"/>
      <circle cx="284" cy="68" r="48" fill="#dcfce7" fill-opacity="0.7" stroke="#16a34a" stroke-width="2"/>
      <text x="150" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">CONTRAST</text>
      <text x="150" y="80" text-anchor="middle" font-size="10.5" fill="#1e3a8a">Different</text>
      <text x="230" y="64" text-anchor="middle" font-size="12" font-weight="900" fill="#0f766e">COMPARE</text>
      <text x="230" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f766e">BOTH Alike</text>
      <text x="310" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="#166534">CONTRAST</text>
      <text x="310" y="80" text-anchor="middle" font-size="10.5" fill="#14532d">Different</text>
    `),

    inference_eq: svgWrap(460, 114, `
      <rect x="8" y="8" width="444" height="98" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <rect x="24" y="28" width="122" height="58" rx="12" fill="#dbeafe"/>
      <text x="85" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="#1e40af">🔎 Text Clues</text>
      <text x="85" y="73" text-anchor="middle" font-size="11" fill="#1e3a8a">What you read</text>
      <text x="162" y="63" text-anchor="middle" font-size="20" font-weight="900" fill="#64748b">+</text>
      <rect x="178" y="28" width="124" height="58" rx="12" fill="#ede9fe"/>
      <text x="240" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="#5b21b6">🧠 Schema</text>
      <text x="240" y="73" text-anchor="middle" font-size="11" fill="#4c1d95">What you know</text>
      <text x="318" y="63" text-anchor="middle" font-size="20" font-weight="900" fill="#64748b">=</text>
      <rect x="334" y="28" width="102" height="58" rx="12" fill="#dcfce7"/>
      <text x="385" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">💡 Inference</text>
      <text x="385" y="73" text-anchor="middle" font-size="11" fill="#166534">Smart guess</text>
    `),

    sva_bridge: svgWrap(460, 128, `
      <rect x="8" y="8" width="444" height="112" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <text x="230" y="28" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e293b">Subject-Verb Agreement ("A of B" → Look BEFORE "of"!)</text>
      <rect x="32" y="42" width="186" height="62" rx="12" fill="#dbeafe" stroke="#2563eb"/>
      <text x="125" y="64" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e40af">ONE (Singular / Group)</text>
      <text x="125" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="#1e3a8a">class / card of... → is · was · plays</text>
      <rect x="242" y="42" width="186" height="62" rx="12" fill="#dcfce7" stroke="#16a34a"/>
      <text x="335" y="64" text-anchor="middle" font-size="12.5" font-weight="800" fill="#166534">TWO+ (Plural)</text>
      <text x="335" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="#14532d">kids / dogs → are · were · play</text>
    `),

    prepositions_pyramid: svgWrap(460, 138, `
      <rect x="8" y="8" width="444" height="122" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <rect x="52" y="20" width="356" height="28" rx="8" fill="#dbeafe"/>
      <text x="230" y="39" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1e40af">IN — Big Time / Place (months · years · cities · in June)</text>
      <rect x="96" y="55" width="268" height="28" rx="8" fill="#ede9fe"/>
      <text x="230" y="74" text-anchor="middle" font-size="12.5" font-weight="800" fill="#5b21b6">ON — Specific Days &amp; Surfaces (on Monday · on the table)</text>
      <rect x="140" y="90" width="180" height="28" rx="8" fill="#dcfce7"/>
      <text x="230" y="109" text-anchor="middle" font-size="12.5" font-weight="800" fill="#166534">AT — Exact Clock / Spot (at 8:00)</text>
    `),

    oreo_writing: svgWrap(460, 142, `
      <rect x="8" y="8" width="444" height="126" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <rect x="70" y="20" width="320" height="24" rx="12" fill="#1e293b"/>
      <text x="230" y="36" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">O — Opinion (State what you think!)</text>
      <rect x="84" y="48" width="292" height="22" rx="8" fill="#eff6ff" stroke="#93c5fd"/>
      <text x="230" y="63" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1e40af">R — Reason (Give a strong WHY)</text>
      <rect x="84" y="74" width="292" height="22" rx="8" fill="#f0fdf4" stroke="#86efac"/>
      <text x="230" y="89" text-anchor="middle" font-size="11.5" font-weight="800" fill="#166534">E — Example (Prove it with a detail)</text>
      <rect x="70" y="100" width="320" height="24" rx="12" fill="#1e293b"/>
      <text x="230" y="116" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">O — Opinion again (Wrap it up!)</text>
    `),

    friendly_letter: svgWrap(460, 148, `
      <rect x="8" y="8" width="444" height="132" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      <rect x="64" y="18" width="332" height="112" rx="10" fill="#fff" stroke="#cbd5e1"/>
      <text x="380" y="36" text-anchor="end" font-size="11.5" font-weight="800" fill="#2563eb">1. Date (Dec. 21, 2026)</text>
      <text x="82" y="54" font-size="11.5" font-weight="800" fill="#16a34a">2. Greeting (Dear Grandma,)</text>
      <text x="102" y="76" font-size="11.5" font-weight="700" fill="#334155">3. Body (Indent first line &amp; write your message...)</text>
      <text x="310" y="102" font-size="11.5" font-weight="800" fill="#7c3aed">4. Closing (Love,)</text>
      <text x="310" y="120" font-size="11.5" font-weight="800" fill="#d97706">5. Signature (Austin)</text>
    `),

    open_closed_syllable: svgWrap(460, 126, `
      <rect x="8" y="8" width="214" height="110" rx="15" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="115" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">OPEN Syllable (Door Open)</text>
      <text x="115" y="64" text-anchor="middle" font-size="22" font-weight="900" fill="#166534">h<tspan fill="#2563eb">i</tspan> · m<tspan fill="#2563eb">e</tspan> · g<tspan fill="#2563eb">o</tspan></text>
      <text x="115" y="96" text-anchor="middle" font-size="11.5" font-weight="700" fill="#14532d">Ends in vowel → LONG sound!</text>

      <rect x="238" y="8" width="214" height="110" rx="15" fill="#fff7ed" stroke="#fed7aa"/>
      <text x="345" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#c2410c">CLOSED Syllable (Blocked)</text>
      <text x="345" y="64" text-anchor="middle" font-size="22" font-weight="900" fill="#9a3412">c<tspan fill="#dc2626">a</tspan>t · b<tspan fill="#dc2626">e</tspan>d · h<tspan fill="#dc2626">i</tspan>t</text>
      <text x="345" y="96" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7c2d12">Consonant closes it → SHORT sound!</text>
    `),

    /* ==================== CHINESE ==================== */
    zh_tadpole: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="230" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">小蝌蚪变青蛙 · 4 步生长顺序</text>
      ${[
        [68,'1. 长后腿','#dcfce7'],
        [176,'2. 长前腿','#bbf7d0'],
        [284,'3. 尾巴变短','#86efac'],
        [392,'4. 尾巴不见','#4ade80']
      ].map(([x,lb,bg],i)=>`<rect x="${x-42}" y="44" width="84" height="44" rx="12" fill="${bg}" stroke="#16a34a"/><text x="${x}" y="71" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">${lb}</text>${i<3?`<text x="${x+54}" y="72" text-anchor="middle" font-size="16" font-weight="800" fill="#16a34a">→</text>`:''}`).join('')}
      <text x="230" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#166534">口诀：先长后腿再长前，尾巴变短不见面！</text>
    `),

    zh_water: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="230" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">《我是什么》· 水的三态变化</text>
      ${[
        [68,'💧 水','太阳晒'],
        [176,'♨️ 汽','升上天'],
        [284,'☁️ 云','遇冷落'],
        [392,'🌧️ 雨/雹/雪','回到地']
      ].map(([x,t,s],i)=>`<rect x="${x-42}" y="40" width="84" height="60" rx="12" fill="#fff" stroke="#93c5fd"/><text x="${x}" y="66" text-anchor="middle" font-size="13" font-weight="800" fill="#1e40af">${t}</text><text x="${x}" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">${s}</text>${i<3?`<text x="${x+54}" y="74" text-anchor="middle" font-size="16" font-weight="800" fill="#2563eb">→</text>`:''}`).join('')}
    `),

    zh_seeds: svgWrap(460, 126, `
      <rect x="8" y="8" width="444" height="110" rx="16" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="230" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">《植物妈妈有办法》· 四种植物怎样传播种子</text>
      ${[
        [65,'🌬️ 蒲公英','风吹种子飞'],
        [175,'🦔 苍耳','挂在动物毛上'],
        [285,'🐦 石榴','小鸟吃果传种'],
        [395,'☀️ 豌豆','豆荚裂开弹出']
      ].map(([x,t,s])=>`<rect x="${x-51}" y="40" width="102" height="62" rx="12" fill="#fff" stroke="#86efac"/><text x="${x}" y="66" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">${t}</text><text x="${x}" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">${s}</text>`).join('')}
    `),

    zh_babei: svgWrap(460, 128, `
      <rect x="8" y="8" width="444" height="112" rx="16" fill="#fff7ed" stroke="#fed7aa"/>
      <text x="230" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#c2410c">把字句 ↔ 被字句 互换规律</text>
      <rect x="34" y="42" width="392" height="28" rx="9" fill="#fff" stroke="#fdba74"/>
      <text x="230" y="61" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b"><tspan fill="#2563eb">大风</tspan>  把  <tspan fill="#16a34a">树叶</tspan>  吹落了。</text>
      <rect x="34" y="80" width="392" height="28" rx="9" fill="#fff" stroke="#fdba74"/>
      <text x="230" y="99" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b"><tspan fill="#16a34a">树叶</tspan>  被  <tspan fill="#2563eb">大风</tspan>  吹落了。</text>
    `),

    zh_note: svgWrap(460, 146, `
      <rect x="8" y="8" width="444" height="130" rx="16" fill="#fff7ed" stroke="#fed7aa"/>
      <rect x="70" y="18" width="320" height="110" rx="10" fill="#fff" stroke="#fdba74"/>
      <text x="230" y="36" text-anchor="middle" font-size="13" font-weight="800" fill="#c2410c">1. 留言条（居中）</text>
      <text x="86" y="54" font-size="12" font-weight="800" fill="#2563eb">2. 妈妈：（顶格 + 冒号）</text>
      <text x="112" y="76" font-size="12" font-weight="700" fill="#334155">3. 正文开头空两格，写清去哪、干什么。</text>
      <text x="372" y="102" text-anchor="end" font-size="12" font-weight="800" fill="#16a34a">4. Austin（右下角）</text>
      <text x="372" y="120" text-anchor="end" font-size="11.5" font-weight="800" fill="#7c3aed">5. 12月21日（署名下方）</text>
    `),

    zh_punct: svgWrap(460, 120, `
      <rect x="8" y="8" width="444" height="104" rx="16" fill="#f8fafd" stroke="#e2e8f0"/>
      ${[
        [68,'。','句号','陈述说完'],
        [176,'？','问号','提出问题'],
        [284,'！','感叹号','惊喜强烈'],
        [392,'，','逗号','句中停顿']
      ].map(([x,sym,t,s])=>`<rect x="${x-44}" y="20" width="88" height="80" rx="12" fill="#fff" stroke="#cbd5e1"/><text x="${x}" y="52" text-anchor="middle" font-size="24" font-weight="900" fill="#ea580c">${sym}</text><text x="${x}" y="73" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">${t}</text><text x="${x}" y="90" text-anchor="middle" font-size="10.5" fill="#64748b">${s}</text>`).join('')}
    `)
  };

  // Direct ID mapping for exact visual alignment
  const ID_MAP = {
    'KP-MAT-002': 'regrouping', 'KP-MAT-004': 'ruler', 'KP-MAT-005': 'solids_3d',
    'KP-MAT-006': 'array', 'KP-MAT-007': 'clock', 'KP-MAT-009': 'coins',
    'KP-LAB-004': 'parachute_forces', 'KP-LAB-002': 'plant_parts',
    'KP-MA-001': 'make_ten', 'KP-MA-002': 'near_doubles', 'KP-MA-003': 'even_odd',
    'KP-MA-004': 'array', 'KP-MA-005': 'fact_family', 'KP-MA-006': 'regrouping',
    'KP-MA-007': 'bar_model', 'KP-MA-008': 'bar_model', 'KP-MTH-004': 'bar_model',
    'KP-MA-009': 'ruler', 'KP-MA-010': 'ruler', 'KP-MA-011': 'ruler',
    'KP-MA-012': 'perimeter_area', 'KP-MA-016': 'perimeter_area', 'TR-M-01': 'perimeter_area',
    'KP-MA-013': 'line_plot', 'KP-MA-014': 'polygons_2d',
    'KP-MA-015': 'solids_3d', 'KP-MTH-005': 'solids_3d',
    'KP-MA-017': 'fractions', 'KP-MA-018': 'coins', 'KP-MA-019': 'coins',
    'KP-MA-020': 'clock', 'KP-MA-021': 'clock', 'KP-MA-022': 'bar_graph',
    'KP-MA-023': 'place_value', 'KP-MA-024': 'place_value', 'KP-MTH-006': 'place_value',
    'KP-MA-025': 'compare_3digit',
    'KP-MA-026': 'number_line', 'KP-MTH-002': 'number_line', 'KP-MTH-003': 'number_line',

    'KP-SC-001': 'inquiry_tools', 'KP-SC-002': 'inquiry_tools', 'TR-S-03': 'inquiry_tools',
    'KP-SC-003': 'fair_test', 'KP-SC-004': 'fair_test',
    'KP-SC-005': 'engineering_cycle', 'KP-SC-008': 'engineering_cycle',
    'KP-SC-006': 'parachute_forces', 'KP-SC-007': 'parachute_forces',
    'KP-SC-009': 'animal_groups', 'KP-SC-010': 'animal_groups', 'KP-SC-011': 'animal_groups', 'KP-SC-012': 'animal_groups',
    'KP-SC-014': 'butterfly_cycle', 'KP-SC-015': 'frog_cycle',
    'KP-SC-016': 'plant_parts', 'KP-SC-017': 'plant_parts', 'KP-SC-018': 'plant_parts', 'KP-SC-020': 'plant_parts', 'TR-S-01': 'plant_parts',
    'KP-SC-021': 'food_chain', 'KP-SC-022': 'food_chain',
    'KP-SC-024': 'earth_changes', 'KP-SC-025': 'earth_changes', 'TR-S-02': 'earth_changes', 'KP-SCI-001': 'earth_changes',
    'KP-SC-026': 'three_rs', 'KP-SC-027': 'three_rs',

    'KP-SS-001': 'primary_secondary', 'TR-SS-01': 'primary_secondary',
    'KP-SS-002': 'timeline', 'KP-SST-001': 'timeline',
    'KP-SS-004': 'communities', 'KP-SS-005': 'compass_map', 'KP-SS-006': 'compass_map',
    'KP-SS-008': 'budget_bar', 'KP-SS-013': 'budget_bar', 'KP-SST-002': 'budget_bar', 'TR-SS-02': 'budget_bar',
    'KP-SS-009': 'goods_services', 'KP-SS-010': 'goods_services', 'KP-SS-016': 'goods_services',
    'KP-SS-011': 'supply_demand', 'KP-SS-012': 'supply_demand', 'KP-SS-014': 'supply_demand', 'KP-SS-015': 'supply_demand',

    'KP-EN-001': 'pie_purpose', 'KP-EN-002': 'central_idea',
    'KP-EN-003': 'story_mountain', 'KP-EN-034': 'story_mountain', 'KP-EWR-003': 'story_mountain',
    'KP-EN-004': 'cause_effect', 'KP-EN-029': 'cause_effect',
    'KP-EN-005': 'venn_compare', 'KP-EWR-006': 'venn_compare',
    'KP-EN-006': 'inference_eq',
    'KP-EN-022': 'sva_bridge', 'KP-EN-023': 'sva_bridge', 'KP-EN-024': 'sva_bridge', 'KP-EN-025': 'sva_bridge', 'TR-E-02': 'sva_bridge', 'TR-E-03': 'sva_bridge',
    'KP-EN-027': 'prepositions_pyramid',
    'KP-EWR-001': 'oreo_writing', 'KP-ENG-011': 'oreo_writing',
    'KP-EN-036': 'friendly_letter',
    'KP-EN-032': 'open_closed_syllable', 'KP-EN-033': 'open_closed_syllable',

    'KP-CH-001': 'zh_tadpole', 'KP-CH-002': 'zh_water', 'KP-CH-015': 'zh_water',
    'KP-CH-003': 'zh_seeds', 'KP-CH-019': 'zh_babei', 'KP-CH-020': 'zh_babei',
    'KP-CH-023': 'zh_punct', 'KP-CH-024': 'zh_punct', 'KP-CH-025': 'zh_note'
  };

  // Subject-scoped keyword matcher so diagrams NEVER leak across subjects!
  const KEYWORD_RULES = {
    Math: [
      [/\b(clock|quarter past|half past|quarter to|hour hand|minute hand|a\.m\.|p\.m\.|noon|midnight)\b/i, 'clock'],
      [/\b(perimeter|area|square units)\b/i, 'perimeter_area'],
      [/\b(polygon|pentagon|hexagon|octagon|quadrilateral|triangle)\b/i, 'polygons_2d'],
      [/\b(cube|cylinder|cone|pyramid|prism|3d|vertices|edges|faces)\b/i, 'solids_3d'],
      [/\b(fraction|halves|thirds|fourths|equal shares|partition)\b/i, 'fractions'],
      [/\b(penny|nickel|dime|quarter|half-dollar|coins?|cents?)\b/i, 'coins'],
      [/\b(place vs\.? value|place value|hundreds|expanded form|base-?10)\b/i, 'place_value'],
      [/\b(array|rows? [×x]|rows? and columns?|rows \/ columns)\b/i, 'array'],
      [/\b(even|odd)\b/i, 'even_odd'],
      [/\b(regroup|regrouping|carry|borrow)\b/i, 'regrouping'],
      [/\b(fact family)\b/i, 'fact_family'],
      [/\b(number line|skip count)\b/i, 'number_line'],
      [/\b(bar graph|picture graph)\b/i, 'bar_graph'],
      [/\b(line plot)\b/i, 'line_plot'],
      [/\b(ruler|centimeter|inch|yard|meter)\b/i, 'ruler']
    ],
    Science: [
      [/\b(weathering|erosion|glacier)\b/i, 'earth_changes'],
      [/\b(food chain|herbivore|carnivore|omnivore)\b/i, 'food_chain'],
      [/\b(photosynthesis|roots|stem|seed coat|plant parts|nutrients)\b/i, 'plant_parts'],
      [/\b(metamorphosis|butterfly|larva|pupa)\b/i, 'butterfly_cycle'],
      [/\b(tadpole|frog)\b/i, 'frog_cycle'],
      [/\b(parachute|drag|gravity|air resistance)\b/i, 'parachute_forces'],
      [/\b(fair test|variable)\b/i, 'fair_test'],
      [/\b(hand lens|balance|thermometer|inquiry)\b/i, 'inquiry_tools'],
      [/\b(engineer|design process|technology)\b/i, 'engineering_cycle'],
      [/\b(mammal|reptile|amphibian|insect)\b/i, 'animal_groups'],
      [/\b(reduce|reuse|recycle|3 rs)\b/i, 'three_rs']
    ],
    SS: [
      [/\b(primary vs\.? secondary|primary source|secondary source)\b/i, 'primary_secondary'],
      [/\b(timeline)\b/i, 'timeline'],
      [/\b(urban|suburb|suburban|rural)\b/i, 'communities'],
      [/\b(compass|map key|continent|ocean)\b/i, 'compass_map'],
      [/\b(budget|need vs\.? want|needs? vs\.? wants?)\b/i, 'budget_bar'],
      [/\b(supply|demand|scarcity|opportunity cost|profit)\b/i, 'supply_demand'],
      [/\b(goods|service|services|producer vs\.? consumer|barter)\b/i, 'goods_services']
    ],
    English: [
      [/\b(author'?s purpose|p-i-e|\bpie\b)\b/i, 'pie_purpose'],
      [/\b(central idea|main idea)\b/i, 'central_idea'],
      [/\b(cause vs\.? effect)\b/i, 'cause_effect'],
      [/\b(compare vs\.? contrast|venn)\b/i, 'venn_compare'],
      [/\b(oreo)\b/i, 'oreo_writing'],
      [/\b(open syllable|closed syllable|open vs\.? closed)\b/i, 'open_closed_syllable']
    ]
  };

  window.getCardDiagram = function (card) {
    if (!card) return '';
    const direct = ID_MAP[card.id];
    if (direct && DIAGRAMS[direct]) return DIAGRAMS[direct];
    const rules = KEYWORD_RULES[card.subject];
    if (!rules) return '';
    // For English, only match multi-word terms/concepts/traps (never bare single sight words)
    if (card.subject === 'English' && card.type === 'word' && !/\s/.test((card.front || '').trim())) {
      return '';
    }
    const hay = `${card.front || ''} ${card.chunk || ''}`;
    for (const [re, key] of rules) {
      if (re.test(hay) && DIAGRAMS[key]) return DIAGRAMS[key];
    }
    return '';
  };
})();
