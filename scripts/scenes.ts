// Illustrated placeholder photos for the demo vans (no external image hosting needed).
// Each van gets three 800x600 scenes: on the road ("outside"), the cabin ("inside") and a night camp ("camp").

export type Landscape = "mountains" | "backwaters" | "desert" | "beach" | "highdesert";
export type VanStyle = "van" | "motorhome" | "poptop" | "4x4";

export interface Theme {
  land: Landscape;
  style: VanStyle;
  sky: [string, string, string]; // top → horizon
  sun: string;
  layers: [string, string, string]; // far → near
  ground: string;
  body: string;
  accent: string;
  blanket: string;
}

export const THEMES: Record<string, Theme> = {
  himalaya: {
    land: "mountains", style: "van",
    sky: ["#7dd3fc", "#fbcfe8", "#fed7aa"], sun: "#fff1c1",
    layers: ["#a5b4fc", "#6366f1", "#312e81"], ground: "#365314",
    body: "#f8fafc", accent: "#f4511e", blanket: "#f4511e",
  },
  kerala: {
    land: "backwaters", style: "van",
    sky: ["#5eead4", "#ccfbf1", "#fef9c3"], sun: "#fffbeb",
    layers: ["#14b8a6", "#0f766e", "#134e4a"], ground: "#166534",
    body: "#d1fae5", accent: "#0f766e", blanket: "#10b981",
  },
  rajasthan: {
    land: "desert", style: "motorhome",
    sky: ["#f97316", "#fdba74", "#fef3c7"], sun: "#fff7ed",
    layers: ["#fbbf24", "#f59e0b", "#b45309"], ground: "#d97706",
    body: "#fffbeb", accent: "#9f1239", blanket: "#be123c",
  },
  goa: {
    land: "beach", style: "poptop",
    sky: ["#7c3aed", "#ec4899", "#fdba74"], sun: "#fef08a",
    layers: ["#0e7490", "#0891b2", "#fde68a"], ground: "#fcd34d",
    body: "#fde047", accent: "#0e7490", blanket: "#06b6d4",
  },
  northeast: {
    land: "mountains", style: "van",
    sky: ["#94a3b8", "#cbd5e1", "#e2e8f0"], sun: "#f8fafc",
    layers: ["#4ade80", "#16a34a", "#14532d"], ground: "#166534",
    body: "#fef3c7", accent: "#b91c1c", blanket: "#ca8a04",
  },
  ladakh: {
    land: "highdesert", style: "4x4",
    sky: ["#1d4ed8", "#60a5fa", "#dbeafe"], sun: "#ffffff",
    layers: ["#c4b5a5", "#a16207", "#713f12"], ground: "#a8a29e",
    body: "#4d7c0f", accent: "#1c1917", blanket: "#ca8a04",
  },
};

// Deterministic pseudo-random so the seed output is stable.
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

const svg = (body: string, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;

function skyDefs(id: string, [a, b, c]: string[], sun: string) {
  return `<linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<radialGradient id="${id}sun"><stop offset="0" stop-color="${sun}"/><stop offset=".35" stop-color="${sun}" stop-opacity=".9"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset=".55" stop-color="#334155"/><stop offset=".56" stop-color="#475569"/><stop offset="1" stop-color="#1e293b"/></linearGradient>
<linearGradient id="${id}haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient>`;
}

function peaks(pts: [number, number][], base: number) {
  return `M0 ${base} ` + pts.map(([x, y]) => `L${x} ${y}`).join(" ") + ` L800 ${base} V600 H0Z`;
}

function palm(x: number, y: number, h: number, color: string, lean = 1) {
  const tx = x + lean * h * 0.25, ty = y - h;
  const fronds = [-150, -115, -70, -30, 10, 40].map((a) => {
    const r = (a * Math.PI) / 180, len = h * 0.45;
    const ex = tx + Math.cos(r) * len, ey = ty + Math.sin(r) * len * 0.6 + len * 0.25;
    return `<path d="M${tx} ${ty} Q${(tx + ex) / 2} ${ty - len * 0.3} ${ex} ${ey}" stroke="${color}" stroke-width="${h * 0.05}" fill="none" stroke-linecap="round"/>`;
  });
  return `<path d="M${x} ${y} Q${x + lean * h * 0.05} ${y - h * 0.6} ${tx} ${ty}" stroke="${color}" stroke-width="${h * 0.045}" fill="none" stroke-linecap="round"/>${fronds.join("")}`;
}

function landscape(t: Theme, id: string, night = false): string {
  const [l1, l2, l3] = night ? ["#3b3f74", "#272a55", "#14163a"] : t.layers;
  const snow = night ? "#c7d2fe" : "#ffffff";
  switch (t.land) {
    case "mountains":
    case "highdesert": {
      const far: [number, number][] = [[60, 250], [150, 170], [230, 230], [330, 120], [430, 220], [520, 150], [640, 240], [720, 160], [800, 210]];
      const caps = far.filter((_, i) => i % 2 === 1).map(([x, y]) => `<path d="M${x - 28} ${y + 34} L${x} ${y} L${x + 28} ${y + 34} L${x + 12} ${y + 26} L${x} ${y + 38} L${x - 14} ${y + 28}Z" fill="${snow}"/>`).join("");
      const mid = peaks([[90, 300], [200, 240], [310, 310], [420, 250], [560, 320], [680, 260], [800, 300]], 360);
      const near = peaks([[0, 380], [140, 330], [260, 370], [400, 340], [520, 380], [660, 345], [800, 370]], 420);
      const flags = t.land === "highdesert" && !night
        ? Array.from({ length: 22 }, (_, i) => {
            const x = 40 + i * 14, y = 300 + Math.pow(i - 11, 2) * 0.35;
            return `<rect x="${x}" y="${y}" width="10" height="13" fill="${["#2563eb", "#f8fafc", "#dc2626", "#16a34a", "#facc15"][i % 5]}"/>`;
          }).join("") + `<path d="M40 300 Q194 260 348 300" stroke="#44403c" stroke-width="1.5" fill="none"/>`
        : "";
      return `<path d="${peaks(far, 330)}" fill="${l1}"/>${caps}<rect y="150" width="800" height="250" fill="url(#${id}haze)"/>
<path d="${mid}" fill="${l2}"/><path d="${near}" fill="${l3}"/>${flags}`;
    }
    case "backwaters": {
      const palms = [[60, 360, 150, 1], [140, 370, 110, -1], [610, 360, 160, -1], [700, 372, 120, 1], [760, 366, 140, -1]]
        .map(([x, y, h, l]) => palm(x, y, h, l3, l)).join("");
      return `<path d="M0 340 Q200 320 400 335 T800 330 V380 H0Z" fill="${l2}"/>
<rect y="370" width="800" height="70" fill="${night ? "#1e2250" : "#5eead4"}" opacity=".85"/>
<g stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"><path d="M80 392 H160"/><path d="M300 405 H420"/><path d="M560 390 H640"/><path d="M200 420 H250"/></g>
<path d="M0 365 Q120 350 220 362 L220 372 H0Z" fill="${l3}"/><path d="M560 362 Q700 348 800 358 V372 H560Z" fill="${l3}"/>${palms}`;
    }
    case "desert": {
      const fort = `<g fill="${night ? "#2a2550" : "#c2410c"}" opacity=".75"><rect x="520" y="250" width="180" height="70"/><rect x="540" y="215" width="40" height="40"/><rect x="640" y="205" width="40" height="50"/><rect x="595" y="232" width="30" height="20"/>
${Array.from({ length: 9 }, (_, i) => `<rect x="${520 + i * 20}" y="242" width="10" height="10"/>`).join("")}<path d="M545 215 Q560 192 575 215Z"/><path d="M645 205 Q660 180 675 205Z"/></g>`;
      return `<path d="M0 320 Q160 300 320 320 T640 315 T800 320 V600 H0Z" fill="${l1}" opacity=".6"/>${fort}
<path d="M0 340 Q200 290 420 330 T800 320 V600 H0Z" fill="${l1}"/>
<path d="M0 380 Q250 330 520 375 T800 365 V600 H0Z" fill="${l2}"/>
<path d="M0 420 Q300 385 600 415 T800 410 V600 H0Z" fill="${l3}"/>`;
    }
    case "beach": {
      return `<rect y="330" width="800" height="110" fill="${night ? "#1e2250" : l1}"/>
<rect x="560" y="330" width="90" height="110" fill="${night ? "#fff" : t.sun}" opacity=".25"/>
<g stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"><path d="M50 360 H140"/><path d="M250 375 H330"/><path d="M420 352 H470"/><path d="M590 365 H640"/><path d="M680 395 H760"/><path d="M120 400 H220"/></g>
<path d="M0 420 Q200 400 400 418 T800 410 V600 H0Z" fill="${night ? "#3b3a60" : l3}"/>
<path d="M0 428 Q200 410 400 426 T800 420" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none"/>
${palm(70, 440, 230, night ? "#0b0d24" : "#14532d", 1)}${palm(150, 445, 170, night ? "#0b0d24" : "#166534", -1)}${palm(740, 440, 200, night ? "#0b0d24" : "#14532d", -1)}`;
    }
  }
}

// Side view of a van, facing right, wheels resting on y=0 of its group.
function van(t: Theme, id: string, glow = false): string {
  const win = glow ? "#fcd34d" : `url(#${id}glass)`;
  const wheel = (x: number, r = 30) =>
    `<circle cx="${x}" cy="0" r="${r}" fill="#111827"/><circle cx="${x}" cy="0" r="${r * 0.48}" fill="#9ca3af"/><circle cx="${x}" cy="0" r="${r * 0.18}" fill="#374151"/>`;
  const shadow = (w: number) => `<ellipse cx="${w / 2}" cy="26" rx="${w * 0.55}" ry="12" fill="#000" opacity=".22"/>`;
  const light = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="7" fill="#fef3c7"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fff"/>`;

  if (t.style === "4x4") {
    return `<g>${shadow(300)}
<path d="M0 -20 V-110 Q0 -122 12 -122 H190 L230 -80 H290 Q306 -80 306 -64 V-20 Z" fill="${t.body}"/>
<rect x="-6" y="-150" width="200" height="30" rx="6" fill="${t.accent}"/><rect x="-6" y="-158" width="200" height="10" rx="4" fill="#57534e"/>
<path d="M200 -150 L200 -120" stroke="#57534e" stroke-width="4"/><path d="M-10 -120 L-30 -20 M-2 -120 L-22 -20" stroke="#78716c" stroke-width="4"/>
<path d="M120 -112 H186 L218 -82 H120Z" fill="${win}"/><rect x="18" y="-112" width="88" height="34" rx="6" fill="${win}"/>
<rect x="0" y="-52" width="306" height="10" fill="${t.accent}" opacity=".85"/>
<path d="M0 -20 H306 V-10 H0Z" fill="#1c1917"/>${light(300, -66)}${wheel(70, 34)}${wheel(240, 34)}</g>`;
  }

  const long = t.style === "motorhome";
  const W = long ? 470 : 380;
  const roofY = long ? -190 : -160;
  const body = long
    ? `M0 -20 V${roofY + 14} Q0 ${roofY} 14 ${roofY} H${W - 40} Q${W - 20} ${roofY} ${W - 20} ${roofY + 20} V-118 L${W - 6} -92 Q${W + 8} -84 ${W + 8} -64 V-20 Z`
    : `M0 -20 V${roofY + 18} Q0 ${roofY} 18 ${roofY} H${W - 110} Q${W - 80} ${roofY} ${W - 62} ${roofY + 26} L${W - 20} -98 Q${W} -90 ${W} -66 V-20 Z`;
  const front = long
    ? `<path d="M${W - 70} -116 H${W - 24} L${W - 8} -92 H${W - 70}Z" fill="${win}"/>`
    : `<path d="M${W - 100} ${roofY + 16} H${W - 76} Q${W - 66} ${roofY + 16} ${W - 58} ${roofY + 30} L${W - 30} -100 H${W - 100}Z" fill="${win}"/>`;
  const nWin = long ? 3 : 2;
  const sideWins = Array.from({ length: nWin }, (_, i) =>
    `<rect x="${26 + i * 112}" y="${roofY + 28}" width="94" height="52" rx="10" fill="${win}"/>`).join("");
  const top = t.style === "poptop"
    ? `<path d="M30 ${roofY + 2} L58 ${roofY - 52} H232 L262 ${roofY + 2} Z" fill="${t.accent}"/><path d="M58 ${roofY - 52} H232" stroke="#fff" stroke-width="5"/><rect x="100" y="${roofY - 38}" width="90" height="26" rx="6" fill="#fff" opacity=".55"/>`
    : `<rect x="40" y="${roofY - 12}" width="${long ? 300 : 200}" height="12" rx="4" fill="#475569"/>`
      + (long ? `<rect x="80" y="${roofY - 34}" width="120" height="22" rx="4" fill="#334155"/><path d="M84 ${roofY - 30} H196 M84 ${roofY - 18} H196" stroke="#64748b"/>` : "");
  const glowFx = glow ? `<rect x="26" y="${roofY + 28}" width="${nWin * 112}" height="52" fill="#fcd34d" opacity=".25" filter="url(#${id}blur)"/>` : "";
  return `<g>${shadow(W)}${top}
<path d="${body}" fill="${t.body}"/>
<path d="M0 -70 H${W + 8} V-52 H0Z" fill="${t.accent}"/><path d="M0 -46 H${W + 8} V-40 H0Z" fill="${t.accent}" opacity=".5"/>
${sideWins}${front}${glowFx}
<path d="M${W - 120} ${roofY + 26} V-24" stroke="#000" stroke-opacity=".12" stroke-width="2"/>
<path d="M0 -24 H${W + 8} V-14 Q${W + 8} -8 ${W} -8 H0Z" fill="#1f2937"/>
${light(W + 2, -78)}${wheel(84)}${wheel(W - 80)}</g>`;
}

function outside(t: Theme, id: string) {
  const road = `<rect y="455" width="800" height="145" fill="${t.ground}"/><rect y="478" width="800" height="70" fill="#3f3f46"/>
<g stroke="#fde68a" stroke-width="5" stroke-dasharray="40 30"><path d="M0 513 H800"/></g><rect y="474" width="800" height="5" fill="#d4d4d8"/>`;
  const x = t.style === "motorhome" ? 150 : t.style === "4x4" ? 240 : 200;
  return svg(
    `<rect width="800" height="600" fill="url(#${id}sky)"/><circle cx="620" cy="150" r="150" fill="url(#${id}sun)"/><circle cx="620" cy="150" r="44" fill="${t.sun}"/>
<g fill="#fff" opacity=".7"><ellipse cx="160" cy="110" rx="70" ry="16"/><ellipse cx="200" cy="96" rx="40" ry="16"/><ellipse cx="420" cy="70" rx="50" ry="10"/></g>
${landscape(t, id)}${road}<g transform="translate(${x} 532)">${van(t, id)}</g>`,
    skyDefs(id, t.sky, t.sun),
  );
}

function camp(t: Theme, id: string) {
  const r = rng(t.land.length * 97 + t.body.charCodeAt(1));
  const stars = Array.from({ length: 70 }, () => `<circle cx="${(r() * 800).toFixed(0)}" cy="${(r() * 300).toFixed(0)}" r="${(r() * 1.6 + 0.4).toFixed(1)}" fill="#fff" opacity="${(r() * 0.6 + 0.4).toFixed(2)}"/>`).join("");
  const bulbs = Array.from({ length: 15 }, (_, i) => {
    const f = i / 14, x = 120 + f * 590, y = 392 + Math.sin(f * Math.PI) * 40;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="#fde68a"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="12" fill="#fde68a" opacity=".25"/>`;
  }).join("") + `<path d="M120 392 Q415 472 710 392" stroke="#475569" stroke-width="1.5" fill="none"/><path d="M710 392 V525" stroke="#94a3b8" stroke-width="4"/>`;
  const chair = (x: number, c: string) => `<g transform="translate(${x} 520)"><path d="M0 0 L14 -40 M34 0 L20 -40" stroke="#1f2937" stroke-width="4"/><path d="M4 -40 H34 L40 -76 H10Z" fill="${c}"/></g>`;
  return svg(
    `<rect width="800" height="600" fill="url(#${id}night)"/>${stars}<circle cx="660" cy="110" r="70" fill="url(#${id}moonglow)"/><circle cx="660" cy="110" r="32" fill="#f8fafc"/><circle cx="672" cy="102" r="30" fill="#1e1b4b" opacity=".15"/>
${landscape(t, id, true)}<rect y="455" width="800" height="145" fill="#1c1b33"/>
<circle cx="560" cy="500" r="160" fill="url(#${id}fire)"/>
<g transform="translate(70 525) scale(.92)">${van(t, id, true)}</g>

${bulbs}${chair(470, t.accent)}${chair(620, "#e11d48")}
<g transform="translate(560 520)"><path d="M-26 6 L26 -6 M-26 -6 L26 6" stroke="#78350f" stroke-width="8" stroke-linecap="round"/><path d="M-20 0 Q-12 -44 0 -62 Q12 -40 20 0Z" fill="#f97316"/><path d="M-10 0 Q-4 -28 2 -40 Q10 -24 10 0Z" fill="#fde047"/></g>`,
    `${skyDefs(id, t.sky, t.sun)}<linearGradient id="${id}night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset=".7" stop-color="#312e81"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
<radialGradient id="${id}moonglow"><stop offset="0" stop-color="#e0e7ff" stop-opacity=".7"/><stop offset="1" stop-color="#e0e7ff" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}fire"><stop offset="0" stop-color="#fb923c" stop-opacity=".55"/><stop offset="1" stop-color="#fb923c" stop-opacity="0"/></radialGradient>
<filter id="${id}blur"><feGaussianBlur stdDeviation="8"/></filter>`,
  );
}

function inside(t: Theme, id: string) {
  const view = svg(`<rect width="800" height="600" fill="url(#${id}sky)"/><circle cx="560" cy="170" r="140" fill="url(#${id}sun)"/><circle cx="560" cy="170" r="42" fill="${t.sun}"/>${landscape(t, id)}<rect y="440" width="800" height="160" fill="${t.ground}"/>`, "")
    .replace("<svg ", `<svg x="70" y="70" width="380" height="230" `);
  const slats = Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 7} H800" stroke="#000" stroke-opacity=".07"/>`).join("");
  const lights = Array.from({ length: 16 }, (_, i) => {
    const x = 30 + i * 50, y = 34 + Math.sin(i * 0.9) * 8;
    return `<circle cx="${x}" cy="${y}" r="5" fill="#fde68a"/><circle cx="${x}" cy="${y}" r="13" fill="#fde68a" opacity=".3"/>`;
  }).join("");
  const stripes = Array.from({ length: 7 }, (_, i) => `<rect x="${80 + i * 52}" y="420" width="22" height="120" fill="#fff" opacity=".18"/>`).join("");
  return svg(
    `<rect width="800" height="600" fill="url(#${id}wall)"/><g>${slats}</g>${lights}
<rect x="60" y="60" width="400" height="250" rx="34" fill="#78350f"/>${view}<rect x="70" y="70" width="380" height="230" rx="26" fill="none" stroke="#fef3c7" stroke-width="10"/>
<path d="M260 70 V300" stroke="#fef3c7" stroke-width="6"/>
<rect x="500" y="90" width="250" height="170" rx="14" fill="#fef3c7" opacity=".9"/><path d="M500 175 H750 M625 90 V260" stroke="#d6b98c" stroke-width="3"/>
<circle cx="540" cy="244" r="6" fill="#a16207"/><circle cx="710" cy="244" r="6" fill="#a16207"/>
<rect x="520" y="320" width="250" height="230" rx="10" fill="#92400e"/><rect x="510" y="310" width="270" height="22" rx="6" fill="#e7e5e4"/>
<rect x="560" y="312" width="70" height="14" rx="7" fill="#9ca3af"/><path d="M700 310 V280 Q700 270 712 270 H722" stroke="#9ca3af" stroke-width="5" fill="none"/>
<rect x="545" y="350" width="95" height="80" rx="6" fill="#b45309"/><rect x="655" y="350" width="95" height="80" rx="6" fill="#b45309"/><rect x="545" y="445" width="205" height="85" rx="6" fill="#b45309"/>
<path d="M650 290 Q650 270 668 270 Q686 270 686 290 V308 H650Z" fill="${t.accent}"/>
<path d="M740 300 Q726 262 744 240 Q756 262 750 300Z" fill="#16a34a"/><path d="M750 300 Q766 270 782 262 Q772 290 758 300Z" fill="#15803d"/><rect x="734" y="296" width="30" height="16" rx="3" fill="#c2410c"/>
<rect x="40" y="390" width="440" height="40" rx="14" fill="#f5f5f4"/><rect x="40" y="420" width="440" height="140" rx="18" fill="${t.blanket}"/>${stripes}
<rect x="40" y="540" width="440" height="60" fill="#78350f"/>
<rect x="60" y="350" width="120" height="58" rx="22" fill="#fff"/><rect x="190" y="356" width="110" height="52" rx="22" fill="#fef3c7"/><rect x="310" y="360" width="80" height="48" rx="20" fill="${t.accent}" opacity=".85"/>
<rect y="560" width="800" height="40" fill="#57351b"/>`,
    `${skyDefs(id, t.sky, t.sun)}<linearGradient id="${id}wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde7c8"/><stop offset="1" stop-color="#e7b98a"/></linearGradient>`,
  );
}

export function drawScene(kind: "outside" | "inside" | "camp", theme: Theme, id = "s") {
  return kind === "outside" ? outside(theme, id) : kind === "inside" ? inside(theme, id) : camp(theme, id);
}
