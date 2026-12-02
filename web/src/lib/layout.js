// 홈 칸 목록과 기본 순서 (h 판, 12/2).
// 기본 판은 react-grid-layout 격자(칸 높이 고정)였다. h 는 칸이 내용만큼 늘어나는 카드 목록:
// 휴대폰은 한 줄에 하나, 넓은 화면(760px~)은 두 칸씩 (wide 를 주면 한 줄을 다 쓴다).
// 사용자는 '홈 편집'에서 순서(위·아래)와 숨기기만 바꾼다. 저절로 순서가 바뀌지는 않는다(책 7.5.2).

// 기본 순서 (F15·F18): 학식 · 오늘 개요(책 P70 먼저 개요) → 장학 · 학과 → 가까운 마감 → 분류 칸.
// 넓은 화면에선 두 칸씩 짝이 되므로 비슷한 높이끼리(학식|오늘, 장학|학과, 마감|분류) 오게 했다 → 칸 안 빈 곳이 적다
export const DEFAULT_ORDER = ["meal", "cal", "schol", "dept", "due", "kw"];

// 이 사람에게 지금 보여 줄 수 있는 칸 (숨긴 칸 포함). desc 는 설정의 '홈에 둘 칸' 고르기 카드에 보인다
export function catalog(D, P, L) {
  const w = [];
  if (P.rest.length) w.push({ id: "meal", title: "오늘 학식", desc: "자주 가는 식당의 지금 끼니를 보여 줘요. 오늘·내일로 넘겨 볼 수 있어요" });
  w.push({ id: "schol", title: "내게 맞는 장학금", desc: "내 조건(소득분위·평점·학년)에 맞는 장학을 먼저 보여 줘요" });
  if (P.depts.length) w.push({ id: "dept", title: "내 학과", desc: "학과 게시판 글을 졸업·장학·취업 같은 종류로 나눠 보여 줘요" });
  w.push({ id: "due", title: "가까운 마감", desc: "고른 분류에서 7일 안에 마감되는 글을 모았어요" });
  w.push({ id: "cal", title: "오늘 · 이번 주", desc: "오늘 일정과 이번 주 7일을 보여 줘요. 날짜를 누르면 달력이 열려요" });
  if (P.kwIn.length) w.push({ id: "kw", title: "내 키워드", desc: "고른 키워드가 제목에 든 글을 모았어요" });
  for (const c of L.shownCats()) {
    if (c.id === "scholar") continue;          // '내게 맞는 장학금' 칸과 겹친다 (F22). 장학 탭에서 전부 본다
    if (!c.chips && !L.catItems(c).length) continue;
    w.push({ id: "c-" + c.id, cat: c, title: c.label, desc: c.desc });
  }
  return w;
}

// 저장된 순서 + 새로 생긴 칸은 기본 순서 자리에
export function orderOf(widgets, saved) {
  const ids = widgets.map((w) => w.id);
  const def = [...DEFAULT_ORDER.filter((x) => ids.includes(x)), ...ids.filter((x) => !DEFAULT_ORDER.includes(x))];
  if (!saved || !saved.length) return def;
  const out = saved.filter((x) => ids.includes(x));
  for (const id of def) if (!out.includes(id)) {
    const i = def.indexOf(id);
    const after = def.slice(0, i).reverse().find((x) => out.includes(x));
    out.splice(after ? out.indexOf(after) + 1 : 0, 0, id);
  }
  return out;
}
