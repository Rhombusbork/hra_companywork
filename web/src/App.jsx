import { ROOT } from "./lib/root.js";
// 제주대 모아보기 (React 판). 서버·로그인 없음: data/*.json 을 받아 브라우저에서 거르고, 설정은 이 브라우저에만 둔다.
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Ctx } from "./components/ctx.js";
import { makeLogic, quickPrefs, fitDepts, urlDept, applyDefaults, reclass } from "./lib/logic.js";
import { loadPrefs, savePrefs, clearPrefs, markVisit, upgrade, blankPrefs } from "./lib/prefs.js";
import { clone } from "./lib/util.js";
import { itemConds } from "./lib/elig.js";
import { Home, NoticeView } from "./components/Home.jsx";
import { BusView, CollegeView, HomeEdit, startRoute } from "./components/Extra.jsx";
import { Home as HubHome, NoticeHub, SchoolHub, NoticeList } from "./components/Hub.jsx";
import { Schedule, ListView, MealView, SearchView } from "./components/Views.jsx";
import { DeptPick, SetupView } from "./components/Setup.jsx";
import { DetailSheet, BmDrawer } from "./components/Sheets.jsx";
import { Timetable } from "./components/Timetable.jsx";
import { track, view as trackView } from "./lib/metrics.js";
import { applyHText } from "./lib/htext.js";

const route = () => (location.hash || "").replace(/^#/, "");

// 12/2 밤 점검에서 나온 데이터 표시 오류를 화면 쪽에서 막는다 (수집기는 그대로, h 판만)
//  - 본문·AI 가 읽은 마감일이 게시일보다 90일 넘게 뒤면 근무기간 끝 같은 다른 날짜일 가능성이 커서 쓰지 않는다
//    (예: 12/1 게시 '2026-2 국가근로 추가 선발'이 4/3 마감으로 나옴) → "마감일은 첨부 공고문에"로
//  - 작성자 '관리자'는 정보가 없어서 게시판 이름으로
//  - 제목에 [모집완료]·선발 결과 같은 말이 있으면 끝난 글 (_closed): 장학·가까운 마감·홈 칸에서 뺀다
//  - 같은 곳이 같은 글을 다시 올린 것(제목 끝 "(~12/4)" 같은 꼬리만 다름)은 새 것 하나만 (_dup)
const CLOSED_RE = /모집\s*완료|모집\s*마감|마감\s*완료|선발\s*결과|합격자|최종\s*결과|결과\s*안내|결과\s*발표/;
const normTitle = (t) => t.replace(/\(\s*~.*\)\s*$/, "").replace(/\s+/g, "").replace(/[【】「」『』<>]/g, "");
function tidyItems(arr) {
  for (const it of arr) {
    if (it.dept && /^관리자$/.test(it.dept.trim())) it.dept = null;
    if (it.deadline && it.date && it.deadline_src !== "title") {
      const gap = (Date.parse(it.deadline) - Date.parse(it.date.slice(0, 10))) / 864e5;
      if (gap > 90) { it._dlOdd = it.deadline; it.deadline = null; it.deadline_src = null; }
    }
    it._closed = CLOSED_RE.test(it.title);
  }
  const seen = new Map();
  for (const it of arr.slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""))) {
    if (it.source === "dept") continue;
    const k = it.source + "|" + normTitle(it.title);
    if (seen.has(k)) it._dup = true; else seen.set(k, it.id);
  }
}
const NAMES = ["config", "departments", "items", "meals", "academic"];

export default function App() {
  const [D, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [P, setP] = useState(null);
  const [draft, setDraft] = useState(null);
  const [r, setR] = useState(route());
  const [sheet, setSheet] = useState(null);         // null | {type:"item", id} | {type:"bm"}
  const [sheetReturn, setSheetReturn] = useState(null);
  const [ui, setUiState] = useState({ searchQ: "", secQ: "", secOpen: false, secNew: false, deptQuery: "", deptQuery2: "", open2: false, selDay: null, calMonth: null, obStep: 0 });
  const setUi = useCallback((patch) => setUiState((u) => ({ ...u, ...patch })), []);
  const pRef = useRef(null);
  pRef.current = P;

  // ---------- 시작: 데이터 받기 ----------
  useEffect(() => {
    // conditions.json(공고문을 읽고 채운 대상 조건)은 없어도 돈다
    const conds = fetch(ROOT + "data/conditions.json").then((res) => (res.ok ? res.json() : null)).catch(() => null);
    // bus.json(순환버스 시간표, 12/4)도 없어도 돈다 → lib/bus.js 가 넣어 둔 시간표를 씀
    const bus = fetch(ROOT + "data/bus.json").then((res) => (res.ok ? res.json() : null)).catch(() => null);
    Promise.all(NAMES.map((n) => fetch(`${ROOT}data/${n}.json`).then((res) => { if (!res.ok) throw new Error(n); return res.json(); })).concat(conds, bus))
      .then(([cfg, deps, items, meals, academic, condFile, busFile]) => {
        applyHText(cfg);   // h 판 문구 (23 문서 3절)
        items.items.forEach((it) => { it._rc = reclass(cfg, it); it._ai = condFile && condFile.ai ? condFile.ai[it.id] : null; });
        tidyItems(items.items);   // 12/2 밤 점검: 이상한 마감일·'관리자'·모집 끝난 글·같은 글 두 번
        items.items.forEach((it) => { it._cond = itemConds(cfg, deps, condFile, it); });
        const data = { cfg, deps, items: items.items, meals, academic, meta: items, bus: busFile };
        let p = loadPrefs();
        p = p ? upgrade(p) : null;
        // 12/3 (친구 피드백 '처음 설정이 정신없다'): 처음 온 사람에게 아무것도 묻지 않고 바로 공지 홈.
        // 학과·나의 조건은 나중에 설정(톱니)이나 홈의 '학과 넣기'에서 넣는다
        const qd = urlDept(data);
        if (!p) p = quickPrefs(data);
        p.done = true;
        if (qd) {
          p.depts = [qd].concat(p.depts.filter((x) => x !== qd)); fitDepts(data, p); p.done = true;
          try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
        }
        savePrefs(p);
        setD(data); setP(p); setDraft(clone(p));
        trackView(route());
        // 다음에 올 때 '새 글' 표시를 위해 이번 데이터 시각을 기억한다
        window.addEventListener("pagehide", () => markVisit(items.generated_at));
      })
      .catch((e) => setErr(e.message));
  }, []);

  // ---------- 주소(#) 바뀔 때 ----------
  useEffect(() => {
    const on = () => {
      const nr = route();
      setR(nr); setSheet(null); setSheetReturn(null);
      trackView(nr);
      setUi({ secQ: "", secOpen: false, secNew: false });
      if ((nr === "setup" || nr === "dept") && pRef.current) { setDraft(clone(pRef.current)); setUi({ open2: false, deptQuery: "", deptQuery2: "" }); }
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, [setUi]);

  useEffect(() => {
    const k = (e) => { if (e.key === "Escape" && sheet) { setSheet(sheetReturn); setSheetReturn(null); } };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [sheet, sheetReturn]);

  useEffect(() => { document.body.classList.toggle("locked", !!sheet); }, [sheet]);
  // 일정 탭만 넓게 (달력 + 옆 목록)
  // 12/2 기본 판: 홈도 넓게 (사용자 "더 넓어지게"). h: 설정도 넓게(왼쪽 목차).
  // 12/3: 머리·탭 줄은 모든 화면에서 같은 너비·같은 자리(책 P14). 목록 화면은 본문만 좁게(narrow, h.css), 왼쪽 줄은 머리와 같게
  // 12/4 파란 디자인: 머리는 모든 화면 같은 너비(1200). 홈·분류 목록은 카드 그리드(3·2·1열)라 넓게, 학식·시간표·검색·학과 고르기만 본문을 좁게(blue.css)
  useEffect(() => { const a = document.getElementById("app"); if (a) a.className = "wide jeju blue" + (["home", "", "c-meal", "timetable", "search", "dept", "bus", "college", "notice", "home-edit"].includes(r) || r.startsWith("n/") ? " narrow" : "");
    // 12/4 c2: 큰 칸 화면(첫 화면·공지·학교 공지)은 바탕 전체가 파랑
    document.body.classList.toggle("hub-bg", ["home", "", "notice", "n/school"].includes(r)); }, [r]);

  // 12/4 주소 없이 들어왔을 때: 이 기기에서 '들어올 때 열 화면'을 정해 뒀으면 그리로 (기능 세션 device.js startRoute, 한 번만)
  const started = useRef(false);
  useEffect(() => { if (!P || started.current) return; started.current = true; if (!route()) { const s = startRoute(P); if (s && s !== "my") location.hash = s; } }, [P]);

  const L = useMemo(() => (D && P ? makeLogic(D, P) : null), [D, P]);

  // ---------- 동작 ----------
  const update = useCallback((fn) => setP((cur) => { const n = clone(cur); fn(n); savePrefs(n); return n; }), []);
  const go = (h) => { if (route() === h) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = h; };
  const actions = {
    update,
    openItem: (id, fromBm) => { track("item-open"); setSheetReturn(fromBm ? { type: "bm" } : null); setSheet({ type: "item", id }); },
    openBm: () => { setSheetReturn(null); setSheet({ type: "bm" }); },
    closeSheet: () => { setSheet(sheetReturn); setSheetReturn(null); },
    toggleBm: (id) => update((p) => {
      if (p.bm[id]) delete p.bm[id];
      else { track("bm-add"); const it = D.items.find((x) => x.id === id); p.bm[id] = { date: null, title: it ? it.title : "", url: it ? it.url : "" }; }
    }),
    hideSource: (src) => { setSheet(null); update((p) => { p.hidden = [...new Set(p.hidden.concat(src))]; }); },
    goDay: (d) => { setUi({ selDay: d, calMonth: d.slice(0, 7) }); if (route() !== "schedule") location.hash = "schedule"; },
    saveDept: () => { track("dept-set"); const p = clone(P); p.depts = draft.depts.slice(); fitDepts(D, p); savePrefs(p); setP(p); setDraft(clone(p)); go("home"); },
    // 코드로 불러온 설정이면 홈 배치·색도 그 코드의 것을 쓴다 ("홈 칸 배치도 같이 옮겨져요")
    saveSetup: () => {
      const { _imported, ...d } = clone(draft);
      const home = _imported && d.home ? d.home : { ...P.home, hidden: (d.home && d.home.hidden) || P.home.hidden };
      const p = { ...d, done: true, home }; savePrefs(p); setP(p); go("home");
    },
    resetAll: () => { clearPrefs(); const p = quickPrefs(D); setP(p); setDraft(clone(p)); setUi({ obStep: 0 }); go("home"); },
    finishOnboarding: () => { track("onb-finish"); if (draft.depts.length) track("dept-set"); const p = { ...clone(draft), done: true }; fitDepts(D, p); p.cats = draft.cats.slice(); savePrefs(p); setP(p); setDraft(clone(p)); go("home"); },
    skipOnboarding: () => { track("onb-skip-" + ((ui.obStep || 0) + 1)); const p = quickPrefs(D); p.depts = draft.depts.slice(); if (p.depts.length) fitDepts(D, p); savePrefs(p); setP(p); setDraft(clone(p)); go("home"); },
  };

  if (err) return <p className="loading">데이터를 불러오지 못했어요 ({err}). 잠시 뒤 새로 고쳐 주세요.</p>;
  if (!D || !P || !L) return <p className="loading">불러오는 중…</p>;

  let view;
  if (r === "setup") view = <SetupView />;
  else if (r === "dept") view = <DeptPick />;
  else if (r === "c-meal") view = <MealView />;
  else if (r === "schedule") view = <Schedule />;
  else if (r === "timetable") view = <Timetable />;
  else if (r === "search") view = <SearchView />;
  else if (r === "notice") view = <NoticeHub />;
  else if (r === "n/school") view = <SchoolHub />;
  else if (r.startsWith("n/")) view = <NoticeList k={r.slice(2)} />;
  else if (r === "bus") view = <BusView />;
  else if (r === "college") view = <CollegeView />;
  else if (r === "home-edit") view = <HomeEdit />;
  else if (r.startsWith("c-")) view = <ListView id={r.slice(2)} />;
  else view = <HubHome />;

  return (
    <Ctx.Provider value={{ D, P, L, draft, setDraft, ui, setUi, ...actions }}>
      {view}
      {sheet && (sheet.type === "bm" ? <BmDrawer /> : <DetailSheet id={sheet.id} />)}
    </Ctx.Provider>
  );
}
