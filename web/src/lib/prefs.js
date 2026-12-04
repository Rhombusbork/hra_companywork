// 사용자 설정. 서버·로그인이 없어서 이 브라우저(localStorage)에만 둔다.
// 옛 판(v1 app.js)과 같은 키를 써서, 이미 쓰던 사람의 학과·북마크가 그대로 이어진다.

import { blankByDevice, upgradeByDevice } from "./device.js";

const KEY = "jnu-moa-prefs-v1";
const SEEN_KEY = "jnu-moa-lastvisit";

export function loadPrefs() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
export function savePrefs(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* 저장이 막혀도 화면은 돈다 */ } }
export function clearPrefs() { try { localStorage.removeItem(KEY); } catch (e) {} }
export function lastVisit() { try { return localStorage.getItem(SEEN_KEY); } catch (e) { return null; } }
export function markVisit(at) { try { localStorage.setItem(SEEN_KEY, at); } catch (e) {} }

export function blankPrefs() {
  return {
    v: 1, depts: [], level: "학부", campus: "아라", dorm: false, teach: false, cats: [], rest: [],
    marks: { newOn: true, dueOn: true, off: [] }, kwIn: [], kwOut: [], hidden: [], bm: {}, gradInDept: true, chips: {},
    // 나의 조건 (선택). 공지 대상과 맞춰 보는 데만 쓰고 이 브라우저 밖으로 나가지 않는다. null = 안 넣음
    me: { year: null, status: null, gender: null, intl: null, income: null, gpa: null },
    eligHide: true,  // 내게 해당하지 않는 글 숨기기
    mealFav: null,   // 자주 가는 학식 식당 (홈 학식 칸에 뜸)
    // 홈 화면 꾸미기 (h 판): 칸 순서, 숨긴 칸. 기본 판의 격자 배치(layouts)·색(look)은 h 에선 안 쓴다
    home: { order: null, hidden: ["count"] },  // "count" 는 기본 판의 칸 이름 (같은 저장 공간을 쓰는 기본 판이 처음 상태 그대로 보이게)
    tt: [],          // 12/3 시간표 (Timetable.jsx)
    mine: [],        // 12/4 개인 일정 (lib/mysched.js)
    byDevice: blankByDevice(),  // 12/4 휴대폰·PC 따로 맞춤 첫 화면·들어올 때 화면 (lib/device.js)
    busStop: "정문", // 12/4 다음 버스를 볼 정류장 (lib/bus.js)
    touched: false, done: false,
  };
}

// 저장돼 있던 값을 지금 모양에 맞춘다 (빠진 칸 채우기, 옛 분류 이름 바꾸기)
export function upgrade(p) {
  const b = blankPrefs();
  const out = { ...b, ...p, bm: p.bm || {}, chips: p.chips || {}, gradInDept: p.gradInDept !== false,
    marks: { ...b.marks, ...(p.marks || {}) }, me: { ...b.me, ...(p.me || {}) }, eligHide: p.eligHide !== false, home: { ...b.home, ...(p.home || {}) } };
  if (out.cats.some((c) => c === "jedaero" || c === "event")) out.cats = [...new Set(out.cats.filter((c) => c !== "jedaero" && c !== "event").concat("program"))];
  // 다른 판(기본 판 등)과 같은 저장 공간이라 그 판의 값(layouts·look)은 지우지 않고 둔다. h 는 order·hidden 만 쓴다
  out.home = { ...out.home, order: out.home.order || null, hidden: out.home.hidden || [] };
  out.tt = Array.isArray(p.tt) ? p.tt : [];
  out.mine = Array.isArray(p.mine) ? p.mine : [];
  out.byDevice = upgradeByDevice(p.byDevice);
  out.busStop = p.busStop || "정문";
  return out;
}
