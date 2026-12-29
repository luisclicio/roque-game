const pieces = {
  p: [
    "M10 40 Q10 35 15 33 Q20 29 20 23 C11 18 15 6 24 6 C33 6 37 18 28 23 Q28 29 33 33 Q38 35 38 40 Z",
    "M15 34 H33",
  ],
  r: [
    "M8 40 L10 34 L14 31 L16 19 L10 15 V6 H17 V11 H21 V6 H27 V11 H31 V6 H38 V15 L32 19 L34 31 L38 34 L40 40 Z",
    "M16 19 H32 M13 33 H35",
  ],
  n: [
    "M8 40 Q9 33 20 26 Q26 22 25 17 L15 24 L10 23 L6 18 L16 8 L16 3 L23 7 C38 6 40 25 39 40 Z",
    "M17 14 L18 13 M14 35 H34 M28 12 Q35 15 34 25",
  ],
  b: [
    "M7 40 L10 35 Q18 34 19 28 C8 22 16 12 21 8 C19 2 29 2 27 8 C32 12 40 22 29 28 Q30 34 38 35 L41 40 Z",
    "M20 28 H28 M28 13 L22 20 M14 34 H34",
  ],
  q: [
    "M9 40 L11 34 L14 30 L5 13 L17 21 L15 8 L24 20 L33 8 L31 21 L43 13 L34 30 L37 34 L39 40 Z",
    "M14 30 Q24 27 34 30 M12 34 H36",
  ],
  k: [
    "M9 40 L11 34 L14 30 C0 15 12 9 24 17 C36 9 48 15 34 30 L37 34 L39 40 Z",
    "M14 30 Q24 26 34 30 M12 34 H36 M24 18 V24",
  ],
};
const extras = {
  k: "M24 3 V15 M19 8 H29",
  q: "M5 12 h0.1 M15 7 h0.1 M33 7 h0.1 M43 12 h0.1",
};
export function piece(p) {
  if (p === " ") return "";
  const key = p.toLowerCase(),
    white = key !== p,
    [main, detail] = pieces[key];
  return `<svg viewBox="0 0 48 48" stroke="var(--black)" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${extras[key] || ""}" stroke-width="4.2"/><path d="${main}" stroke-width="2" fill="${white ? "white" : "var(--black)"}"/><path d="${detail}" stroke-width="1.7" stroke="${white ? "var(--black)" : "var(--light)"}"/></svg>`;
}
const networkLabel =
  '<svg viewBox="0 0 48 48" fill="none" stroke-width="4" stroke-linecap="round"><path d="M5 18 Q24 2 43 18 M11 25 Q24 14 37 25 M18 32 Q24 27 30 32 M24 39 h0.1"/></svg>Rede local';
export function renderHeader(label = networkLabel) {
  return `<header><b class="brand"><span class="logo"><i></i><i></i><i></i><i></i></span>Roque</b><span class="network">${label}</span></header>`;
}
