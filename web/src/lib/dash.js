// j 판 (12/4): 홈을 대시보드로 — creating-dashboards 스킬(.claude/skills/creating-dashboards)의 '사용자 맞춤 격자'.
// - 위 KPI 줄은 고정, 아래 칸(위젯)은 react-grid-layout 격자: '홈 편집'에서 끌어 옮기기·모서리로 크기·숨기기·틀(템플릿) 고르기.
// - 넓은 화면 12칸(lg, 1100px~)·8칸(md, 760px~). 휴대폰(760px 아래)은 격자 없이 lg 배치 순서대로 한 줄씩 쌓는다.
// - 배치는 이 브라우저에만(P.home.dash). 다른 판이 쓰는 P.home.order·hidden 은 건드리지 않는다.

export const BREAKPOINTS = { lg: 1100, md: 760 };
export const COLS = { lg: 12, md: 8 };
export const ROW = 36;      // 격자 한 줄 높이(px)
export const GAP = 16;

// 칸 크기 고르기 (편집 때 칸 머리의 단추)
export const SIZES = [["s", "작게", 4, 7], ["m", "보통", 6, 9], ["l", "넓게", 8, 11], ["f", "한 줄", 12, 9]];

// 틀(템플릿) = [칸 id, 너비(12칸 기준), 높이] 순서. 목록에 없는 칸(분류 칸 등)은 끝에 4×8 로 붙는다
export const TEMPLATES = {
  basic: { name: "기본", desc: "공지 목록을 크게, 옆에 마감·장학", items: [["feed", 8, 16], ["due", 4, 8], ["schol", 4, 8], ["trend", 6, 8], ["cal", 6, 8], ["meal", 4, 9], ["dept", 4, 9], ["kw", 4, 9]] },
  schol: { name: "장학 먼저", desc: "장학·마감을 맨 위 두 칸으로", items: [["schol", 6, 11], ["due", 6, 11], ["feed", 8, 14], ["cal", 4, 7], ["trend", 4, 7], ["dept", 6, 9], ["meal", 6, 9], ["kw", 4, 9]] },
  glance: { name: "한눈에", desc: "모든 칸을 같은 크기 세 줄로", items: [["due", 4, 9], ["schol", 4, 9], ["cal", 4, 9], ["feed", 4, 9], ["trend", 4, 9], ["meal", 4, 9], ["dept", 4, 9], ["kw", 4, 9]] },
};

// 왼쪽 위부터 줄을 채워 놓는다 (한 줄이 넘치면 다음 줄). 세로 빈 곳은 격자가 위로 당겨 채운다(compactType vertical)
function pack(list, cols) {
  const out = [];
  const top = new Array(cols).fill(0);   // 칸마다 지금 높이
  for (const [i, w0, h] of list) {
    const w = Math.max(2, Math.min(cols, Math.round((w0 * cols) / 12)));
    let best = 0, bestY = Infinity;
    for (let x = 0; x + w <= cols; x++) {
      const y = Math.max(...top.slice(x, x + w));
      if (y < bestY) { bestY = y; best = x; }
    }
    out.push({ i, x: best, y: bestY, w, h, minW: 2, minH: 4 });
    for (let x = best; x < best + w; x++) top[x] = bestY + h;
  }
  return out;
}

export function templateLayouts(tpl, ids) {
  const t = (TEMPLATES[tpl] || TEMPLATES.basic).items.filter(([i]) => ids.includes(i));
  const rest = ids.filter((i) => !t.some(([x]) => x === i)).map((i) => [i, 4, 8]);
  const list = [...t, ...rest];
  return { lg: pack(list, COLS.lg), md: pack(list, COLS.md) };
}

// 저장된 배치 + 새로 생긴 칸은 맨 아래, 없어진 칸은 뺀다
export function mergedLayouts(dash, ids) {
  const base = templateLayouts(dash.tpl || "basic", ids);
  if (!dash.layouts) return base;
  const out = {};
  for (const bp of Object.keys(COLS)) {
    const saved = (dash.layouts[bp] || []).filter((l) => ids.includes(l.i));
    const bottom = saved.reduce((m, l) => Math.max(m, l.y + l.h), 0);
    const missing = base[bp].filter((l) => !saved.some((s) => s.i === l.i)).map((l) => ({ ...l, y: bottom + l.y }));
    out[bp] = [...saved.map((l) => ({ ...l, minW: 2, minH: 4 })), ...missing];
  }
  return out;
}

// 휴대폰(한 줄)에서 보일 순서: 넓은 배치를 위→아래, 왼→오른 순으로
export const stackOrder = (lay) => lay.slice().sort((a, b) => a.y - b.y || a.x - b.x).map((l) => l.i);

export const strip = (layouts) => Object.fromEntries(Object.entries(layouts).map(([bp, arr]) => [bp, arr.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }))]));
