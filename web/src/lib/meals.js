// 학식 메뉴를 학교 '오늘의 식단' 창처럼 끼니별 탭으로 나누기 위한 도우미.
// 학교·업체마다 끼니 이름이 제각각(조식(천원의 아침밥), 조식(간편식), 중식1, 석식 …)이라 아침·점심·저녁으로 맞춘다.

// 끼니 이름 → { slot: 0 아침 | 1 점심 | 2 저녁, label: 탭 이름, tags: [천원 …] }
export function mealInfo(m) {
  const name = m.meal || "";
  const tags = [];
  if (/천원/.test(name + " " + (m.note || ""))) tags.push("천원");
  if (/한정/.test(name + " " + (m.note || ""))) tags.push("한정");
  if (m.note === "인스타 글") tags.push("인스타");
  const quick = /간편/.test(name);
  let slot = 1, base = "점심";
  if (/조식|아침/.test(name) || quick) { slot = 0; base = "아침"; }
  else if (/석식|저녁/.test(name)) { slot = 2; base = "저녁"; }
  else if (/스페셜|이벤트/.test(name)) { slot = 1; base = "스페셜"; }
  const n = (name.match(/(\d)\s*$/) || [])[1];
  const label = base + (quick ? " 간편" : "") + (n ? n : "");
  return { slot, label, tags, quick };
}

// 메뉴 칸에 섞인 ★·※ 같은 기호만 있는 줄은 빼고, "♥천원의아침밥♥백미밥" 같은 꾸밈 머리는 떼어 낸다
export const cleanMenu = (menu) => (menu || [])
  .map((x) => x.replace(/^[♥♡★☆※]+[^♥♡★☆※]*[♥♡★☆※]+\s*/, "").trim())
  .filter((x) => /[가-힣A-Za-z0-9]/.test(x));

// 크게 보일 메인 메뉴 고르기 (12/1 사용자: 흰밥 말고 메인 반찬을, 흰밥이 아닐 때만 밥을).
// 학교·업체 식단은 대개 [밥, 국, 메인, 반찬…] 순이다. 맨 앞의 맨밥(백미밥·흑미밥·햇반 …)을 건너뛰고,
// 건너뛰었으면 바로 뒤 국·탕·찌개·스프·죽·국수·소면도 건너뛴 첫 메뉴. 덮밥·카레라이스처럼 밥 요리가 맨 앞이면 그게 메인.
const PLAIN_RICE = /^(\(우리쌀\))?(백미|쌀|흑미|보리|잡곡|현미|발아현미|기장|차조|귀리|수수|찹쌀|흰)?밥$|햇반$/;
const SIDE_AFTER_RICE = /(국|(?<!그라)탕|찌개|스프|수프|장국|죽|국수|소면|면|지루)(\+.*)?$/;   // 그라탕은 메인. 면: 1호관 아침 뷔페의 당면·쌀국수면·라면면
export function mainIndex(menu) {
  let i = 0, skipped = false;
  while (i < menu.length && PLAIN_RICE.test(menu[i].replace(/\s/g, ""))) { i++; skipped = true; }
  if (skipped) while (i < menu.length && SIDE_AFTER_RICE.test(menu[i].replace(/\s/g, ""))) i++;
  return i < menu.length ? i : 0;
}

// 지금 몇 시인지 (한국 시간)
export function seoulHour() {
  try { return +new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hour: "numeric", hourCycle: "h23" }).format(new Date()); }
  catch (e) { return new Date().getHours(); }
}

// 시간에 맞는 끼니: 10시 전 아침, 15시 전 점심, 15시부터 저녁.
// 그 끼니가 없으면 바로 앞 끼니(저녁이 없으면 점심), 그것도 없으면 첫 끼니. 같은 끼니가 여럿이면 간편식이 아닌 것 먼저.
export const slotNow = () => { const h = seoulHour(); return h < 10 ? 0 : h < 15 ? 1 : 2; };
export function defaultMealIndex(meals, slot) {
  if (!meals || !meals.length) return 0;
  const want = slot == null ? slotNow() : slot;
  const info = meals.map((m, i) => ({ i, ...mealInfo(m) }));
  const pick = (arr) => arr.sort((a, b) => a.quick - b.quick)[0].i;
  const exact = info.filter((x) => x.slot === want);
  if (exact.length) return pick(exact);
  const before = info.filter((x) => x.slot < want);
  if (before.length) { const s = Math.max(...before.map((x) => x.slot)); return pick(before.filter((x) => x.slot === s)); }
  return pick(info.filter((x) => x.slot === Math.min(...info.map((y) => y.slot))));
}

// 마지막 끼니가 끝나는 시각. 1호관 석식 17:00-19:00 (업체 푸드코트 쪽, 12/1 확인). 이 뒤엔 홈 학식 칸이 내일로 넘어간다.
export const MEAL_END_HOUR = 19;
export const afterLastMeal = () => seoulHour() >= MEAL_END_HOUR;
export function addDays(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
// 처음 보여 줄 날: 19시 전이면 오늘, 뒤면 내일
export const mealStartDay = (today) => (afterLastMeal() ? addDays(today, 1) : today);

// 식단 링크 이름: '원문' 대신 어디로 가는지 (12/2 피드백: "원문보다는 chefskiss 에서 보기")
export function siteLabel(url) {
  if (/chefskiss/.test(url || "")) return "chefskiss에서 보기";
  if (/instagram/.test(url || "")) return "인스타에서 보기";
  if (/jejunu\.ac\.kr/.test(url || "")) return "학교 홈페이지에서 보기";
  return "원문 보기";
}

// 끼니마다 식단 링크: 그 끼니에 붙은 글 주소(인스타 글·천원의 아침밥 주간 글) → 없으면 식당별 기본
export function mealLink(r, m) {
  const to = (href) => ({ href, label: siteLabel(href) + " ↗" });
  if (m && m.url) return to(m.url);
  if (r && m) {
    const s = mealInfo(m).slot;
    if (s === 0 && r.link_morning) return to(r.link_morning);
    if (s > 0 && r.link_lunch) return to(r.link_lunch);
  }
  return null;
}

// 운영 시간 (확인한 곳만. 학교 식단 페이지엔 운영 시간이 없어 지어내지 않는다, 12/1)
// 1호관: 업체 사이트 푸드코트 쪽 "중식 11:00 - 14:00 / 석식 17:00 - 19:00 / 공휴일 휴무" (12/1 확인)
export const HOURS = { one: { 1: [11, 14], 2: [17, 19], note: "중식 11–14 · 석식 17–19 · 공휴일 휴무" } };
// → { label, open } 또는 null. slot: 0 아침 1 점심 2 저녁
export function openState(rid, slot, isToday) {
  const h = HOURS[rid] && HOURS[rid][slot];
  if (!h || !isToday) return null;
  const now = seoulHour() + (new Date().getMinutes() / 60);
  if (now < h[0]) return { label: `${h[0]}시부터`, open: false };
  if (now < h[1]) return { label: `지금 운영 중 · ${h[1]}시까지`, open: true };
  return { label: "오늘은 끝났어요", open: false };
}
