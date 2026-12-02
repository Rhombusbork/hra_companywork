// 공지마다 "누가 신청·대상인지" 조건을 붙이고, 내 조건(설정의 '나의 조건')과 맞춰 본다.
// 조건은 두 곳에서 온다.
//   1) 제목에서 규칙으로 뽑은 것 (첨부 이름은 쓰지 않는다: 국가장학금 글에 '신입학생 …' 첨부가 붙어 있어 대상이 잘못 좁혀짐) (config.json 의 elig.rules, 학과 이름) → 출처 "제목"
//   2) 수집기가 본문·첨부(PDF·HWP)를 읽고 규칙으로 뽑은 것 (conditions.json 의 auto) → 출처 "공고문 자동", 근거 문장 함께
//   3) 사람이 공고문을 읽고 채운 것 (conditions.json 의 items) → 출처 "공고문". 셋이 겹치면 3 > 2 > 1
// 결과: yes(조건이 있고 모두 맞음) · no(하나라도 안 맞음) · unknown(조건은 있는데 내 정보가 없음) · none(조건 없음)
import { has } from "./util.js";

// 조건 칸 이름 → 화면에 쓰는 이름
export const FIELD_LABEL = {
  notStudent: "대상", level: "과정", year: "학년", status: "학적", gender: "성별", intl: "외국인 유학생",
  income_max: "소득분위", gpa_min: "직전 학기 평점", dorm: "생활관", depts: "학과", age_max: "나이", jeju: "제주 출신",
};

export const incomeLabel = (v) => (v === 0 ? "기초·차상위" : v + "구간");

function deptNamesIn(deps, text) {
  // 제목에 학과 이름이 있으면 그 학과 대상. '산업응용경제학과' 안의 '경제학과' 처럼 더 긴 이름에 든 것은 뺀다
  const names = deps.filter((d) => !d.is_college_board && /(과|전공|학부)$/.test(d.name) && d.name.length >= 3).map((d) => d.name);
  const hit = names.filter((n) => text.includes(n));
  return hit.filter((n) => !hit.some((m) => m !== n && m.includes(n)));
}

// 글 하나의 조건 (데이터를 불러올 때 한 번 계산해 it._cond 에 둔다)
export function itemConds(cfg, deps, condFile, it) {
  const c = {}, src = {};
  const put = (k, v, s) => { c[k] = v; src[k] = s; };
  for (const r of (cfg.elig && cfg.elig.rules) || []) {
    if (r.source && !r.source.includes(it.source)) continue;
    if (!has(it.title, r.include) || (r.exclude && has(it.title, r.exclude))) continue;
    for (const [k, v] of Object.entries(r.set)) if (!(k in c)) put(k, v, "제목");
  }
  if (it.source !== "dept") { const ds = deptNamesIn(deps, it.title); if (ds.length) put("depts", ds, "제목"); }
  // 수집기가 본문·첨부를 읽고 뽑은 조건 (collector/conditions.py). 제목 규칙보다 먼저, 사람이 채운 것보다는 나중
  const a = condFile && condFile.auto && condFile.auto[it.id];
  if (a && a.cond) {
    for (const [k, v] of Object.entries(a.cond)) { c[k] = v; src[k] = "공고문 자동"; }
    c._ev = a.ev || {}; c._read = a.read; c._checked = a.checked;
  }
  // Actions 에서 Claude 가 공고문을 읽고 채운 것 (collector/ai_merge.py). 규칙이 못 찾은 칸만 → 출처 "AI 추정"
  const ai = condFile && condFile.ai && condFile.ai[it.id];
  if (ai && ai.cond) {
    for (const [k, v] of Object.entries(ai.cond)) if (!(k in src) || src[k] === "제목") put(k, v, "AI 추정");
    c._aiev = ai.ev || {};
    if (!c._checked) c._checked = ai.checked;
  }
  // AI 요약 첫 줄(대상)이 교원·교직원뿐이면 학생 대상이 아니다 (12/2 밤: '제주대 전임교원(신청자)' 공모가 가까운 마감 맨 위에 떴다)
  const who = ai && ai.summary && ai.summary[0];
  if (who && !("notStudent" in c) && /전임교원|교원|교수|교직원|직원/.test(who) && !/학생|재학생|대학원생|학부생/.test(who)) {
    put("notStudent", true, "AI 추정");
    c._aiev = { ...(c._aiev || {}), notStudent: who };
  }
  // 사람이 공고문을 읽고 채운 조건이 있으면 그걸 가장 먼저 쓴다 (id 가 같거나, 제목에 title_has 가 모두 들어 있으면)
  for (const e of (condFile && condFile.items) || []) {
    const hit = e.id ? e.id === it.id : (e.title_has || []).length && e.title_has.every((w) => it.title.includes(w));
    if (!hit) continue;
    for (const [k, v] of Object.entries(e.cond || {})) put(k, v, e.src || "공고문");
    c._note = e.note; c._checked = e.checked;
  }
  return Object.keys(src).length ? { c, src } : null;
}

// 내 조건과 맞춰 보기. rows: [{k, label, need, mine, ok: true|false|null, src}]
export function judge(cond, P, depName) {
  if (!cond) return { state: "none", rows: [] };
  const me = P.me || {};
  const rows = [];
  const add = (k, need, mine, ok) => rows.push({ k, label: FIELD_LABEL[k], need, mine, ok, src: cond.src[k], ev: cond.src[k] === "공고문 자동" && cond.c._ev ? cond.c._ev[k] : cond.src[k] === "AI 추정" && cond.c._aiev ? cond.c._aiev[k] : null });
  const c = cond.c;
  if (c.notStudent) add("notStudent", "학생 대상 아님 (교직원·외부 채용)", "학생", false);
  if (c.level) add("level", c.level.join("·"), P.level, c.level.includes(P.level));
  if (c.year) add("year", c.year.map((y) => y + "학년").join("·"), me.year ? me.year + "학년" : null, me.year ? c.year.includes(me.year) : null);
  if (c.status) add("status", c.status.join("·"), me.status, me.status ? c.status.includes(me.status) : null);
  if (c.gender) add("gender", c.gender, me.gender, me.gender ? me.gender === c.gender : null);
  if (c.intl !== undefined) add("intl", c.intl ? "유학생만" : "내국인만", me.intl == null ? null : me.intl ? "유학생" : "내국인", me.intl == null ? null : me.intl === c.intl);
  if (c.income_max !== undefined) add("income_max", incomeLabel(c.income_max) + " 이하", me.income == null ? null : incomeLabel(me.income), me.income == null ? null : me.income <= c.income_max);
  if (c.gpa_min !== undefined) add("gpa_min", c.gpa_min + " 이상", me.gpa == null ? null : String(me.gpa), me.gpa == null ? null : me.gpa >= c.gpa_min);
  if (c.age_max !== undefined) add("age_max", "만 " + c.age_max + "세 이하", me.age == null ? null : "만 " + me.age + "세", me.age == null ? null : me.age <= c.age_max);
  if (c.jeju) add("jeju", "제주 출신·연고", me.jeju == null ? null : me.jeju ? "예" : "아니오", me.jeju == null ? null : !!me.jeju);
  if (c.dorm) add("dorm", "생활관 사는 학생", P.dorm ? "삶" : "안 삶", !!P.dorm);
  if (c.depts) {
    const mine = P.depts.map(depName).filter(Boolean);
    add("depts", c.depts.join("·"), mine.length ? mine.join("·") : null, mine.length ? mine.some((n) => c.depts.includes(n)) : null);
  }
  const state = rows.some((r) => r.ok === false) ? "no" : rows.some((r) => r.ok === null) ? "unknown" : rows.length ? "yes" : "none";
  return { state, rows, note: c._note, checked: c._checked, read: c._read };
}
