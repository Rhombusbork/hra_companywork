// 홈 칸(위젯) 목록과 기본 배치.
// react-grid-layout 단위: 한 줄 높이 ROW px, 칸 사이 GAP px. 칸 높이(px) = h*ROW + (h-1)*GAP.
// 폭: 좁은 화면(sm) 2열, 넓은 화면(lg) 4열.

export const ROW = 44;
export const GAP = 14;   // 12/2 a·b 피드백: 휴대폰에서 항목 사이가 좁다 → 8 에서 14 로
export const BREAKPOINTS = { lg: 600, sm: 0 };
export const COLS = { lg: 4, sm: 2 };
export const px = (h) => h * ROW + (h - 1) * GAP;

// 크기 고르기: 아이폰 위젯처럼 몇 가지 정해 둔 크기. 1칸 = 폭 1, 높이 3줄
export const SIZES = [
  { id: "s", label: "작게", w: 1, h: 3 },
  { id: "m", label: "넓게", w: 2, h: 3 },
  { id: "l", label: "크게", w: 2, h: 7 },
  { id: "xl", label: "길게", w: 2, h: 9 },
  { id: "full", label: "가로 가득", w: 4, h: 6, lgOnly: true },
];

// 칸 색: 학교 색 안에서만 고른다
export const TONES = [
  { id: "auto", label: "기본" },
  { id: "white", label: "흰색" },
  { id: "sky", label: "연하늘" },
  { id: "blue", label: "파랑" },
  { id: "navy", label: "남색" },
];
export const SHAPES = [
  { id: "flat", label: "선으로" },   // 12/2 M1 기본: 흰 바탕에 아래 선만
  { id: "round", label: "둥글게" },
  { id: "square", label: "각지게" },
];

// 이 사람에게 지금 보여 줄 수 있는 칸들 (숨긴 칸 포함)
// size: 추천 크기 (고르기 카드·편집 메뉴에 보임), hint: 크기를 바꾸면 무엇이 달라지는지
export function catalog(D, P, L) {
  const w = [
    { id: "cal", title: "오늘 · 달력", size: "추천 크게 2×7", desc: "왼쪽은 오늘 날짜·일정, 오른쪽은 이달 달력. 키우면 아래로 이번 주가 펼쳐져요",
      hint: "넓게: 오늘 | 달력 · 크게: + 이번 주 7일 · 길게: + 이번 주 일정 목록. 작게(1칸) 하면 달력이 숨고 오늘만 남아요.", min: { w: 1, h: 3 }, def: { sm: [2, 7], lg: [4, 7] } },
    { id: "urgent", title: "가장 먼저 마감", size: "추천 넓게 2×5", desc: "마감이 가장 가까운 글 하나를 크게 (7일 안 마감이 없으면 새 글)",
      hint: "작게 하면 D-숫자와 제목만 보여요.", min: { w: 1, h: 3 }, def: { sm: [2, 5], lg: [2, 7] } },
    { id: "count", title: "이번 주 마감 수", size: "추천 작게 1×3", desc: "7일 안에 마감되는 글이 몇 건인지 숫자로",
      hint: "작게 둘 때 가장 보기 좋아요.", min: { w: 1, h: 2 }, def: { sm: [1, 3], lg: [1, 3] } },
  ];
  if (P.rest.length) w.push({ id: "meal", title: "오늘 학식", size: "추천 넓게 2×5", desc: "자주 가는 식당의 지금 끼니 (10시 전 아침 · 15시 전 점심 · 15시부터 저녁). 끼니 탭으로 넘겨 봐요",
    hint: "넓게 5줄 이상이면 반찬까지, 그보다 작으면 대표 메뉴만 보여요.", min: { w: 1, h: 3 }, def: { sm: [2, 5], lg: [2, 5] } });
  w.push({ id: "schol", title: "내게 맞는 장학금", size: "추천 길게 2×10", desc: "소득분위·평점·학년이 공고문 조건과 맞는 장학금. 다 맞는 것 먼저, 마감 가까운 순",
    hint: "키울수록 글이 더 보여요. 칸 위에서 소득분위·평점을 바로 넣어요.", min: { w: 1, h: 5 }, def: { sm: [2, 10], lg: [2, 10] } });
  w.push({ id: "next", title: "그다음 마감", size: "추천 넓게 2×4", desc: "그다음으로 마감이 가까운 글들",
    hint: "키울수록 줄이 늘어나요.", min: { w: 1, h: 3 }, def: { sm: [2, 4], lg: [2, 3] } });
  if (P.depts.length) w.push({ id: "dept", title: "내 학과", size: "추천 길게 2×12", desc: "학과 게시판 글을 졸업·장학·취업 칩으로 나눠",
    hint: "키울수록 글이 더 보여요.", min: { w: 1, h: 4 }, def: { sm: [2, 12], lg: [4, 12] } });
  if (P.kwIn.length) w.push({ id: "kw", title: "내 키워드", size: "추천 넓게 2×7", desc: "고른 키워드가 제목에 든 글", min: { w: 1, h: 3 }, def: { sm: [2, 7], lg: [2, 7] } });
  for (const c of L.shownCats()) {
    // 글도 칩도 없는 분류는 칸을 만들지 않는다 (옛 판과 같음)
    if (!c.chips && !L.catItems(c).length) continue;
    const h = c.chips ? 8 : 7;
    w.push({ id: "c-" + c.id, cat: c, title: c.label, size: `추천 넓게 2×${h}`, desc: c.desc2 || c.desc, hint: "키울수록 글이 더 보여요.", min: { w: 1, h: 3 }, def: { sm: [2, h], lg: [2, h] } });
  }
  return w;
}

// 기본 배치: 위쪽은 벤토(날짜·마감·학식·이번 주), 아래는 분류 칸. 넓은 화면에선 분류 칸을 두 줄로 나란히
export function defaultLayout(widgets, bp) {
  const cols = COLS[bp];
  const colY = Array(cols).fill(0);
  const out = [];
  const place = (id, w, h, x) => {
    // x 를 정하면 그 자리(가능한 가장 위)에, 안 정하면 가장 낮은 열에
    if (x === undefined) {
      let best = 0;
      for (let i = 0; i + w <= cols; i++) if (Math.max(...colY.slice(i, i + w)) < Math.max(...colY.slice(best, best + w))) best = i;
      x = best;
    }
    const y = Math.max(...colY.slice(x, x + w));
    out.push({ i: id, x, y, w, h });
    for (let i = x; i < x + w; i++) colY[i] = y + h;
  };
  const by = Object.fromEntries(widgets.map((x) => [x.id, x]));
  const sz = (id) => by[id].def[bp];
  // 휴대폰 첫 화면 (12/1 다시 봄): 바로 쓸 것(가장 먼저 마감 · 학식 · 내게 맞는 장학금)을 위로, 달력·그다음 마감은 그 아래
  // 12/2 M1 "나에게 맞춘 홈": 내 것(학식·내게 맞는 장학·내 학과)을 위로, 모두의 마감은 그 아래
  const order = ["meal", "schol", "dept", "c-haksa", "c-dorm", "urgent", "cal", "next", "count", "kw"];
  if (bp === "lg") {
    // 12/2 PC 도 M1 "나에게 맞춘 홈": 위 줄에 학식 | 내게 맞는 장학금 (내 것 둘을 나란히), 그 아래 내 학과,
    // 학사·생활관, 그다음 모두의 마감(가장 먼저·그다음)과 달력. 각 칸은 가장 낮은 열에 차례로
    // 두 칸은 같은 높이로 (짧은 칸 밑이 비지 않게)
    const pair = ["meal", "schol"].filter((id) => by[id]);
    const ph = Math.max(...pair.map((id) => sz(id)[1]), 0);
    for (const id of pair) place(id, 2, pair.length > 1 ? Math.min(ph, 9) : sz(id)[1]);
    let top = Math.max(...colY); for (let i = 0; i < cols; i++) colY[i] = top;
    if (by.dept) place("dept", 4, sz("dept")[1], 0);
    for (const id of ["c-haksa", "c-dorm", "urgent", "next"]) if (by[id]) place(id, 2, sz(id)[1]);
    top = Math.max(...colY); for (let i = 0; i < cols; i++) colY[i] = top;
    if (by.cal) place("cal", ...sz("cal"), 0);
    for (const x of widgets) if (!out.some((o) => o.i === x.id)) place(x.id, ...sz(x.id));
  } else {
    for (const id of order) {
      if (!by[id]) continue;
      if (id === "count" && sz(id)[0] === 1) place(id, ...sz(id), 0);
      else { const top = Math.max(...colY); for (let i = 0; i < cols; i++) colY[i] = top; place(id, ...sz(id), 0); }
    }
    for (const x of widgets) if (!out.some((o) => o.i === x.id)) { const top = Math.max(...colY); for (let i = 0; i < cols; i++) colY[i] = top; place(x.id, ...sz(x.id), 0); }
  }
  return out;
}

// 저장된 배치 + 새로 생긴 칸(맨 아래에) - 숨긴 칸
// 옛 칸 이름 옮기기: '날짜'(date) → '오늘·달력'(cal), '이번 주'(week)는 달력 칸에 합쳐져 없어짐
export function migrate(home) {
  const fix = (arr) => (arr || []).filter((x) => x !== "week").map((x) => (x === "date" ? "cal" : x));
  const layouts = home.layouts && Object.fromEntries(Object.entries(home.layouts).map(([bp, l]) => [bp, l.filter((x) => x.i !== "week").map((x) => (x.i === "date" ? { ...x, i: "cal", h: Math.max(x.h, 4) } : x))]));
  const look = { ...(home.look || {}) }; if (look.date) { look.cal = look.date; delete look.date; } delete look.week;
  return { ...home, layouts, hidden: fix(home.hidden), look };
}

export function mergedLayouts(widgets, saved, hidden) {
  const show = widgets.filter((w) => !hidden.includes(w.id));
  const res = {};
  for (const bp of Object.keys(COLS)) {
    const def = defaultLayout(show, bp);
    const s = saved && saved[bp];
    if (!s) { res[bp] = def; continue; }
    const keep = s.filter((l) => show.some((w) => w.id === l.i)).map((l) => ({ i: l.i, x: l.x, y: l.y, w: Math.min(l.w, COLS[bp]), h: l.h }));
    for (const w of show) if (!keep.some((l) => l.i === w.id)) { const d = def.find((l) => l.i === w.id); keep.push({ ...d, y: w.id === "schol" ? 0 : 9999 }); }
    res[bp] = keep;
  }
  // 최소 크기
  for (const bp of Object.keys(res)) res[bp] = res[bp].map((l) => { const w = widgets.find((x) => x.id === l.i); return { ...l, minW: w.min.w, minH: w.min.h }; });
  return res;
}
