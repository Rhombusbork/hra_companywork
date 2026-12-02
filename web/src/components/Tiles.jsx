// 홈 칸 하나하나의 내용. 칸 크기(폭 w칸, 높이 px)에 맞춰 보여 줄 양을 바꾼다:
// 작게 하면 숫자·제목만, 키우면 글이 더 많이 보인다.
import { useApp } from "./ctx.js";
import { ItemRow, AcadRow } from "./ItemRow.jsx";
import { useState } from "react";
import { MealBoard, MealGlance, useFavRest } from "./Meal.jsx";
import { addDays, mealStartDay } from "../lib/meals.js";
import { WD, diffDays, md, mdw, dLabel, cleanTitle, weekday } from "../lib/util.js";
import { recommendedBy } from "../lib/logic.js";

const ROW_PX = 92;   // 글 한 줄 높이(제목 2줄 + 출처, 대략)

function listLimit(hPx, overhead) { return Math.max(1, Math.floor((hPx - overhead) / ROW_PX)); }

// 오늘·달력 칸 (옛 '날짜'와 '이번 주'를 합침). 아이폰 캘린더 위젯처럼 왼쪽은 오늘, 오른쪽은 이달 달력.
// 칸을 키울수록 아래로 정보가 자세해진다: 달(한눈에) → 이번 주(하루씩) → 이번 주 일정 목록.
//   작게(1×1)  : 요일·날짜·오늘 마감 수
//   넓게(2×1~) : 왼쪽 오늘 + 일정 2개 | 오른쪽 이달 달력
//   크게(높이 6줄~): + 이번 주 7일 줄
//   길게(높이 9줄~): + 이번 주 일정 목록
const KIND_LBL = { due: "마감", acad: "학사", bm: "북마크" };
export function CalTile({ hPx }) {
  const { L, goDay } = useApp();
  const t = L.T, [y, m, d] = t.split("-").map(Number), wd = weekday(t);
  const todayEv = L.eventsOn(t);
  const soon = L.soonList();
  const todayDue = soon.filter((it) => diffDays(it.deadline, L.TODAY) === 0).length;
  // 이달 달력
  const ym = t.slice(0, 7), lead = weekday(ym + "-01"), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`)];
  const week = L.weekDays();
  const weekEv = week.flatMap((day) => L.eventsOn(day).filter((e) => !L.isLong(e) || e.date === day).map((e) => ({ ...e, day })))
    .filter((e, i, arr) => arr.findIndex((x) => x.title === e.title && x.kind === e.kind) === i);
  const showWeek = hPx >= 340, showAgenda = hPx >= 440;
  const agendaN = Math.max(0, Math.floor((hPx - 380) / 30));
  return (
    <div className="t-cal">
      <div className="cal-top">
        <div className="cal-today">
          <span className="ct-wd">{WD[wd]}요일</span>
          <button className="ct-day mono" onClick={() => goDay(t)} aria-label={`${m}월 ${d}일 일정 보기`}>{d}</button>
          <span className="ct-sub">오늘 마감 <b>{todayDue}</b> · 이번 주 <b>{soon.length}</b></span>
          <ul className="ct-ev">
            {todayEv.length ? todayEv.slice(0, 1).map((e, i) => (
              <li key={i} className={"k-" + e.kind}><b>{KIND_LBL[e.kind]}</b><span>{e.title.replace(/^\[예시\]\s*/, "")}</span></li>
            )) : <li className="none"><span>오늘 일정 없음</span></li>}
          </ul>
        </div>
        <div className="cal-month" aria-label={`${m}월 달력`}>
          <span className="cm-title">{m}월</span>
          <div className="cm-grid cm-wd">{WD.map((w, i) => <span key={w} className={i === 0 ? "sun" : i === 6 ? "sat" : ""}>{w}</span>)}</div>
          <div className="cm-grid">
            {cells.map((c, i) => {
              if (!c) return <span key={"p" + i} />;
              const k = L.dotKinds(L.eventsOn(c), c);
              return (
                <button key={c} className={"cm-d" + (c === t ? " today" : "") + (i % 7 === 0 ? " sun" : i % 7 === 6 ? " sat" : "")} onClick={() => goDay(c)} aria-label={`${mdw(c)} 일정 ${k.length ? "있음" : "없음"}`}>
                  {+c.slice(8)}{k.length > 0 && <i className={"cm-dot " + k[0]} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {showWeek && (
        <div className="cal-week">
          <div className="b-head"><span className="b-k">이번 주</span></div>
          <div className="wk">
            {week.map((day) => {
              const es = L.eventsOn(day);
              return (
                <button key={day} className={"wk-day" + (day === t ? " today" : "")} data-day={day} aria-label={`${mdw(day)} 일정 ${es.length}개`} onClick={() => goDay(day)}>
                  <span className="wd">{WD[weekday(day)]}</span><span className="dn">{+day.slice(8)}</span>
                  <span className="dots">{L.dotKinds(es, day).map((k) => k === "bm" ? <i key={k} className="dot bm">★</i> : <i key={k} className={"dot " + k} />)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {showAgenda && agendaN > 0 && (
        <ul className="cal-agenda">
          {weekEv.slice(0, agendaN).map((e, i) => (
            <li key={i} className={"k-" + e.kind}><span className="ca-d mono">{mdw(e.day)}</span><b>{KIND_LBL[e.kind]}</b><a href={e.url} target="_blank" rel="noopener">{e.title.replace(/^\[예시\]\s*/, "")}</a></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function UrgentTile() {
  const { L, openItem } = useApp();
  const top = L.soonList()[0];
  if (!top) {
    // 7일 안 마감이 없으면 큰 "0" 대신 새 글을 보여 준다 (12/1: 첫 화면이 비어 보이지 않게)
    const fresh = L.sortItems(L.myItems().filter((it) => L.isNew(it)));
    const first = fresh[0] || L.sortItems(L.myItems())[0];
    if (!first) return <div className="t-urgent calm"><span className="b-k">마감</span><span className="b-title">7일 안에 마감되는 글이 없어요</span></div>;
    return (
      <a className="t-urgent calm" href={first.url} data-open={first.id} onClick={(e) => { e.preventDefault(); openItem(first.id); }}>
        <span className="b-k">{fresh.length ? "새 글" : "가장 최근 글"}</span>
        {fresh.length > 0 && <span className="b-big mono">{fresh.length}<small>건</small></span>}
        <span className="b-title">{cleanTitle(first.title)}</span>
        <span className="b-foot"><span>7일 안 마감은 없어요</span><span className="mono">{mdw(first.date)}</span></span>
      </a>
    );
  }
  const d = diffDays(top.deadline, L.TODAY);
  return (
    <a className="t-urgent" href={top.url} data-open={top.id} onClick={(e) => { e.preventDefault(); openItem(top.id); }}>
      <span className="b-k">가장 가까운 마감</span>
      <span className="b-big mono">{d === 0 ? "오늘" : dLabel(d)}</span>
      <span className="b-title">{cleanTitle(top.title)}</span>
      <span className="b-foot"><span>{L.srcOf(top)}</span><span className="mono">{mdw(top.deadline)}</span></span>
    </a>
  );
}

export function CountTile() {
  const { L } = useApp();
  return (
    <a className="t-count" href="#schedule">
      <span className="b-k">이번 주 마감</span>
      <span className="b-big mono">{L.soonList().length}</span>
      <span className="b-foot"><span>건</span><span>일정 ›</span></span>
    </a>
  );
}

// 오늘 학식: 자주 가는 식당 하나를 골라 두고, 지금 시간 끼니를 탭으로 (10시 전 아침 · 15시 전 점심 · 15시부터 저녁)
// 마지막 끼니(19시) 뒤엔 내일로 넘어간다. 머리의 오늘/내일로 언제든 바꾼다.
export function MealTile({ hPx }) {
  const { L, P, update } = useApp();
  const many = useFavRest().list.length > 1;
  const glance = many && P.mealView === "glance";
  const tmr = addDays(L.T, 1);
  const [day, setDay] = useState(() => mealStartDay(L.T));
  const isT = day === L.T;
  return (
    <div className="t-meal">
      <div className="b-head">
        <span className="b-k">{isT ? "오늘" : "내일"} 학식</span>
        <span className="seg mb-day" role="tablist" aria-label="날짜" onClick={(e) => e.stopPropagation()}>
          <button role="tab" aria-selected={isT} className={isT ? "on" : ""} onClick={() => setDay(L.T)}>오늘</button>
          <button role="tab" aria-selected={!isT} className={!isT ? "on" : ""} onClick={() => setDay(tmr)}>내일</button>
        </span>
        {many && <button className="btn link mb-view" onClick={(e) => { e.stopPropagation(); update((p) => { p.mealView = glance ? "one" : "glance"; }); }}>{glance ? "한 곳" : "한눈에"}</button>}
        <a href="#c-meal">전체 ›</a>
      </div>
      {glance ? <MealGlance day={day} onPick={() => update((p) => { p.mealView = "one"; })} /> : <MealBoard compact hPx={hPx} day={day} />}
    </div>
  );
}

// 내 조건 입력 (소득분위·평점, full 이면 학년·학적도). 바꾸는 즉시 이 브라우저에 저장되고 설정의 '나의 조건'과 같은 값이다
export function MyCondInputs({ full, onDone }) {
  const { P, update } = useApp();
  const me = P.me || {};
  const [gpaTxt, setGpaTxt] = useState(me.gpa == null ? "" : String(me.gpa));
  const setMe = (k, v) => update((p) => { p.me = { ...(p.me || {}), [k]: v }; });
  const seg = (k, opts, toVal, label) => (
    <span className="schol-seg" role="group" aria-label={label}>{label}
      {["모름", ...opts].map((o) => { const v = o === "모름" ? null : toVal(o); const on = (me[k] ?? null) === v;
        return <button key={o} className={"chip sm" + (on ? " on" : "")} aria-pressed={on} onClick={(e) => { e.stopPropagation(); setMe(k, v); }}>{o}</button>; })}
    </span>
  );
  const saved = ["income", "gpa", "year", "status", "age", "jeju"].some((k) => me[k] != null);
  return (
    <div className={"schol-in" + (full ? " full" : "")} onClick={(e) => e.stopPropagation()}>
      <label>소득분위
        <select aria-label="소득분위" value={me.income == null ? "" : String(me.income)} onChange={(e) => setMe("income", e.target.value === "" ? null : +e.target.value)}>
          <option value="">모름</option><option value="0">기초·차상위</option>
          {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}구간</option>)}
        </select></label>
      <label>직전 학기 평점
        <input aria-label="직전 학기 평점" type="number" inputMode="decimal" min="0" max="4.5" step="0.01" placeholder="모름" value={gpaTxt}
          onChange={(e) => { setGpaTxt(e.target.value); const v = parseFloat(e.target.value); setMe("gpa", e.target.value === "" || isNaN(v) ? null : Math.min(4.5, Math.max(0, v))); }} />
        <small>/4.5</small></label>
      {seg("year", ["1", "2", "3", "4", "5+"], (o) => (o === "5+" ? 5 : +o), "학년")}
      {full && seg("status", ["재학", "휴학", "졸업예정"], (o) => o, "학적")}
      {full && <label>만 나이
        <input aria-label="만 나이" type="number" inputMode="numeric" min="15" max="60" placeholder="모름" value={me.age ?? ""}
          onChange={(e) => { const v = parseInt(e.target.value, 10); setMe("age", isNaN(v) ? null : v); }} /></label>}
      {full && seg("jeju", ["예", "아니오"], (o) => o === "예", "제주 출신")}
      {full && saved && <button className="btn primary cond-done" data-act="cond-done" onClick={() => onDone && onDone()}>다 넣었어요</button>}
    </div>
  );
}

// 내 조건 한 줄 요약 (g 판, 피드백 F5·F6): 한 번 정하면 그만인 설정은 한 줄로 접어 두고 "바꾸기"를 눌러야 펼친다.
// 책: 관련 칸끼리 묶고(Box 7.2), 도움이 되는 정보만(2.2.2), 단기 기억 부담 줄이기(황금률 8)
export function condParts(me) {
  return [me.income != null ? (me.income === 0 ? "기초·차상위" : "소득 " + me.income + "구간") : null, me.gpa != null ? "평점 " + me.gpa : null,
    me.year ? me.year + "학년" : null, me.status || null, me.age ? "만 " + me.age + "세" : null, me.jeju ? "제주 출신" : null].filter(Boolean);
}
function CondSummary() {
  const { P } = useApp();
  const parts = condParts(P.me || {});
  const [open, setOpen] = useState(false);
  return (
    <div className="cond-sum">
      <div className="cond-row">
        <b>내 조건</b>
        <span className="cond-v">{parts.length ? parts.join(" · ") : "아직 안 넣었어요"}</span>
        <button className="btn" data-act="cond-edit" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "닫기" : parts.length ? "바꾸기" : "넣기"}</button>
      </div>
      {open && <MyCondInputs full onDone={() => setOpen(false)} />}
    </div>
  );
}

// 장학 화면 위 (g 판): ① 내 조건 한 줄 ② 보기 필터 한 줄. 둘을 다른 줄·다른 모양으로 나눈다.
// 필터 칩마다 몇 건인지 미리 보여 준다 (책 14.4 query preview). 누르면 바로 목록이 바뀐다 (동적 질의)
export function ScholFilter({ items }) {
  const { P, L, update } = useApp();
  const mode = P.scholMode || "fit";
  const n = { yes: 0, unknown: 0, none: 0, no: 0 };
  for (const it of items) n[L.elig(it).state]++;
  const modes = [["yes", "신청 가능만", n.yes], ["fit", "조건 확인까지", n.yes + n.unknown + n.none], ["all", "전체", items.length]];
  return (
    <div className="schol-filter">
      <CondSummary />
      <div className="filter-row" role="group" aria-label="보기">
        <span className="filter-k">보기</span>
        {modes.map(([k, label, c]) => <button key={k} className={"chip" + (mode === k ? " on" : "")} aria-pressed={mode === k} data-schol-mode={k} onClick={() => update((p) => { p.scholMode = k; })}>{label}<span className="n">{c}</span></button>)}
      </div>
    </div>
  );
}
// 사흘 안에 마감되는, 신청 가능하거나 조건 확인인 장학 (12/1)
export function SoonStrip({ items }) {
  const { L, openItem } = useApp();
  return (
    <div className="soon-strip" role="note">
      <b>곧 마감</b>
      {items.slice(0, 3).map((it) => { const d = diffDays(it.deadline, L.TODAY);
        return <button key={it.id} onClick={(e) => { e.stopPropagation(); openItem(it.id); }}><em>{d === 0 ? "오늘" : "D-" + d}</em> {cleanTitle(it.title).slice(0, 34)}</button>; })}
    </div>
  );
}
export const scholPick = (L, P) => (it) => {
  const st = L.elig(it).state, mode = P.scholMode || "fit";
  return mode === "all" ? true : mode === "yes" ? st === "yes" : st !== "no";
};

// 내게 맞는 장학금 (12/1). 칸 안에서 소득분위·평점을 바로 넣고, 결과를 셋으로 나눈다:
// 신청 가능(조건이 다 맞음) / 조건 확인(내 정보가 모자라거나 공고문에 조건이 안 읽힘) / 안 맞음(접어 둠).
// 글마다 소득·평점·학년 같은 조건을 ✓ ✗ ? 로 보여 준다. 마감 지난 글은 뺀다.
const WHY_KEYS = ["income_max", "gpa_min", "age_max", "jeju", "year", "status", "level", "intl", "gender", "depts", "notStudent", "dorm"];
export function ScholTile({ hPx, full }) {
  const { P, L } = useApp();
  const me = P.me || {};
  const all = L.scholItems(true);
  const groups = { yes: [], unknown: [], no: [], none: [] };
  for (const it of all) groups[L.elig(it).state].push(it);
  const unk = [...groups.unknown, ...groups.none];
  const why = (it) => L.elig(it).rows.filter((r) => WHY_KEYS.includes(r.k));
  const limit = full ? 99 : 4;   // g 판: 홈 칸엔 4건까지 (신청 가능 먼저), 칸 높이는 내용에 맞춤
  let left = limit;
  const take = (arr) => { const out = arr.slice(0, Math.max(0, left)); left -= out.length; return out; };
  const yesShown = take(groups.yes), unkShown = take(unk);
  const parts = condParts(me);
  // g 판 (피드백 F17·F18·F20·F23): 칸에는 결과만. 신청 가능(내 조건이 다 맞음)을 먼저, 그다음 조건 확인.
  // 입력 칸·곧 마감 줄(가장 가까운 마감 칸과 겹침)·안 맞는 장학 접기·주의 문구는 장학 화면으로. "모두 보기"는 목록 끝(오른쪽 아래)
  return (
    <div className="t-list t-schol">
      <div className="card-head"><div><h2>내게 맞는 장학금</h2>
        <div className="sub">{parts.length ? <>내 조건 {parts.join(" · ")}</> : <>내 조건을 넣으면 신청할 수 있는 장학만 골라 줘요 <a href="#c-scholar">조건 넣기 ›</a></>}</div></div></div>
      {groups.yes.length > 0 && <h3 className="schol-h ok">신청 가능 {groups.yes.length}건</h3>}
      {yesShown.length > 0 && <ul className="items">{yesShown.map((it) => <ItemRow key={it.id} it={it} catId="schol" why={why(it)} />)}</ul>}
      {unkShown.length > 0 && <h3 className="schol-h unk">조건 확인 {unk.length}건 <small>공고문에서 직접 확인할 것</small></h3>}
      {unkShown.length > 0 && <ul className="items">{unkShown.map((it) => <ItemRow key={it.id} it={it} catId="schol" why={why(it)} />)}</ul>}
      {!all.length && <p className="empty">지금 마감 전인 장학 글이 없어요.</p>}
      <MoreLink href="#c-scholar" text={`장학 ${all.length}건 모두 보기`} />
    </div>
  );
}

// 칸 맨 아래 "○○ n건 모두 보기 ›" (g 판, 피드백 F23): 목록을 다 본 자리(왼쪽 위 → 오른쪽 아래 순서, 책 Box 7.3)
export function MoreLink({ href, text }) {
  return <a className="more-link" href={href}>{text} ›</a>;
}

export function NextTile({ hPx }) {
  const { L, openItem } = useApp();
  const next = L.soonList().slice(1, 4);   // g 판: 3건 고정 (칸 높이는 내용에 맞춤)
  return (
    <div className="t-next">
      <div className="b-head"><span className="b-k">그다음 마감</span></div>
      {next.length ? (
        <ol className="b-list">{next.map((it) => (
          <li key={it.id}><a href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}><b className="mono">{diffDays(it.deadline, L.TODAY) === 0 ? "오늘" : dLabel(diffDays(it.deadline, L.TODAY))}</b><span>{cleanTitle(it.title)}</span></a></li>
        ))}</ol>
      ) : <p className="empty">이번 주는 여기까지예요.</p>}
    </div>
  );
}

// 내 학과: 학과 게시판 글 + 칩(졸업·학사, 장학 …)
// 분류 화면에서 거른 결과가 없을 때: 전체 검색으로 넘기기
export function NoMatch() {
  const { ui, setUi } = useApp();
  const q = (ui.secQ || "").trim();
  return (
    <p className="empty">이 분류에서 맞는 글이 없어요.
      {q && <> <a href="#search" onClick={() => setUi({ searchQ: q })}>‘{q}’ 전체에서 찾기 ›</a></>}
    </p>
  );
}

export function DeptBlock({ limit, full }) {
  const { D, P, L, update, ui } = useApp();
  const allItems = L.deptItems();
  const items = full ? allItems.filter(L.secFilter(ui)) : allItems;
  const boards = L.myBoards();
  const tagSel = L.chipSel("dept");
  const name = boards.length ? boards.map((b) => b.label).join(" · ") : "학과를 아직 고르지 않았어요";
  const counts = {};
  items.forEach((it) => it._tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
  const picked = tagSel !== "all" ? items.filter((it) => it._tags.includes(tagSel)) : items;
  const shown = full ? L.pinBm(picked) : picked;
  const tags = D.cfg.dept_tags.filter((t) => counts[t.id] || (t.id === "teach" && P.teach));
  const got = new Set(D.meta.dept_boards || []);
  const notYet = D.meta.dept_boards ? boards.filter((b) => b.board && !got.has(b.board)) : [];
  const pick = (id) => update((p) => { p.chips = { ...(p.chips || {}), dept: id }; });
  let empty = null;
  if (!boards.length) empty = <p className="empty">설정에서 학과를 고르면 학과 게시판 글을 여기에 모아 보여 드려요. <a href="#dept">학과 넣기</a></p>;
  else if (!shown.length && full && L.secActive(ui) && allItems.length) empty = <NoMatch />;
  else if (!shown.length) empty = <p className="empty">최근 글이 없어요. 아직 수집하지 않는 학과일 수 있어요. {boards.map((b, i) => <span key={b.id}>{i > 0 && " · "}{b.board ? <a href={b.board} target="_blank" rel="noopener">{b.label} 게시판</a> : b.label}</span>)}</p>;
  return (
    <>
      <div className="card-head">
        {full ? <div className="sub">{name}</div> : <div><h2>내 학과</h2><div className="sub">{name}</div></div>}
      </div>
      {notYet.length > 0 && (
        <p className="hint not-yet">{notYet.map((b) => b.label).join("·")} 게시판은 아직 모으지 않아요. 본부·센터 글 중 학과와 관련된 것만 보여요. {notYet.map((b, i) => <span key={b.id}>{i > 0 && " · "}<a href={b.board} target="_blank" rel="noopener">{b.label} 게시판 열기</a></span>)}</p>
      )}
      {tags.length > 0 && (
        <div className="tagrow">
          <button className={"chip" + (tagSel === "all" ? " on" : "")} data-tag="all" onClick={() => pick("all")}>전체<span className="n">{items.length}</span></button>
          {tags.map((t) => <button key={t.id} className={"chip" + (tagSel === t.id ? " on" : "")} data-tag={t.id} onClick={() => pick(t.id)}>{t.label}<span className="n">{counts[t.id] || 0}</span></button>)}
        </div>
      )}
      {empty || <ul className="items">{shown.slice(0, limit).map((it) => <ItemRow key={it.id} it={it} catId="dept" />)}</ul>}
      {!full && items.length > limit && <MoreLink href="#c-dept" text={`내 학과 글 ${items.length}건 모두 보기`} />}
    </>
  );
}

// 바로가기 카드 (g 판, 피드백 F2·F9·F11, config.json cat_links2). 묶음 제목은 한 가지 뜻만("학교 포털 바로가기"),
// 카드 이름은 할 일, 기간은 대상(학사일정)을 밝혀 "학사일정 진행 중 · 일정 이름 · 날짜". "열리다"·"늘 열려 있어요"·공지 줄은 쓰지 않는다
function periodLines(acad, D, L, P) {
  if (!acad) return [];
  const grad = P && P.level === "대학원";
  const T = L.T, re = new RegExp(acad);
  const ev = D.academic.events.filter((e) => e.end >= T && re.test(e.title) && (grad || !e.title.startsWith("(대학원)"))).sort((x, y) => (x.start < y.start ? -1 : 1));
  const span = (e) => (e.end === e.start ? md(e.start) : md(e.start) + "~" + md(e.end));
  const now = ev.find((e) => e.start <= T), next = ev.find((e) => e.start > T);
  const out = [];
  if (now) out.push({ k: "now", t: now.title, d: span(now) });
  if (next) out.push({ k: "next", t: next.title, d: span(next) });
  return out;
}
const PERIOD_LABEL = { now: "학사일정 진행 중", next: "학사일정 예정" };

export function LinkCards({ catId, limit, full, onlyOpen }) {
  const { D, L, P } = useApp();
  const src = D.cfg.cat_links2 || D.cfg.cat_links;
  const set = src && src[catId];
  let ps = set ? set.items.map((p) => ({ ...p, _w: periodLines(p.acad, D, L, P) })) : [];
  if (onlyOpen) ps = ps.filter((p) => p._w.some((x) => x.k === "now"));
  ps = ps.slice(0, limit || 99);
  if (!ps.length) return null;
  const login = ps.some((p) => p.login);
  return (
    <section className={"edu" + (full ? " full" : "")}>
      {full && <h3 className="edu-h">{set.title}{set.sub && <small>{set.sub}</small>}</h3>}
      <ul className="edu-list">
        {ps.map((p) => (
          <li key={p.name} className="edu-card">
            <a href={p.url} target="_blank" rel="noopener">
              <span className="edu-t"><b>{p.name}</b>{p.badge && <span className="edu-cert">{p.badge}</span>}</span>
              {full && p.note && <span className="edu-note">{p.note}</span>}
              {p._w.map((x, i) => <span key={i} className={"period p-" + x.k}><b>{PERIOD_LABEL[x.k]}</b> {x.t} <span className="mono">{x.d}</span></span>)}
              <span className="edu-go">{p.go || "사이트로 이동"} ↗</span>
            </a>
          </li>
        ))}
      </ul>
      {!full && login && <small className="edu-login">포털 로그인이 필요해요</small>}
    </section>
  );
}

export function CatBlock({ cat, items: allItems, limit, catId, title, sub, href, full }) {
  const { L, update, ui } = useApp();
  const fil = full && L.secActive(ui);
  const items = fil ? allItems.filter(L.secFilter(ui)) : allItems;
  const sel = cat && cat.chips ? L.chipSel(cat.id) : "all";
  const ch = sel !== "all" && cat && cat.chips.find((x) => x.id === sel);
  let n, body;
  if (ch && ch.academic) {
    const q = full ? (ui.secQ || "").trim().toLowerCase() : "";
    const ev = L.acadUpcoming().filter((e) => !q || e.title.toLowerCase().includes(q)); n = ev.length;
    body = ev.length ? <ul className="items">{ev.slice(0, limit).map((e, i) => <AcadRow key={i} e={e} />)}</ul> : <NoMatch />;
  } else {
    const picked = ch ? items.filter((it) => L.chipHit(ch, it, cat)) : items; n = picked.length;
    const shown = full ? L.pinBm(picked) : picked;
    body = shown.length ? <ul className="items">{shown.slice(0, limit).map((it) => <ItemRow key={it.id} it={it} catId={catId} />)}</ul>
      : fil ? <NoMatch /> : cat && cat.id === "edu" ? (full ? <p className="empty">지금 올라온 모집 글은 없어요. 위 사이트는 언제든 들을 수 있어요.</p> : null) : <p className="empty">{cat && cat.chips ? "이 유형의 글이 없어요." : "글이 없어요."}</p>;
    // 바로가기 카드: 온라인 교육은 글이 적어 칸을 채우고, 취업·인턴은 글 아래에 학교 취업관리 하나만
    if (cat && cat.id === "edu" && !full) body = <>{body}<LinkCards catId="edu" limit={Math.max(2, (limit || 4) - shown.length)} /></>;
    if (cat && cat.id === "career" && !full) body = <>{body}<LinkCards catId="career" limit={1} /></>;
    // 학사·장학 칸엔 포털 메뉴 중 지금 열린 것만 (예: 수강신청 기간, 국가장학금 신청 중)
    if (cat && (cat.id === "haksa" || cat.id === "scholar") && !full) body = <><LinkCards catId={cat.id} limit={2} onlyOpen />{body}</>;
  }
  const pick = (v) => update((p) => { p.chips = { ...(p.chips || {}), [cat.id]: v }; });
  return (
    <>
      {title && <div className="card-head">{sub ? <div><h2>{title}</h2><div className="sub">{sub}</div></div> : <h2>{title}</h2>}</div>}
      {cat && cat.chips && (
        <div className="tagrow">
          <button className={"chip" + (sel === "all" ? " on" : "")} data-chip={cat.id} data-val="all" onClick={() => pick("all")}>전체<span className="n">{items.length}</span></button>
          {cat.chips.map((c) => [c, c.academic ? L.acadUpcoming().length : items.filter((it) => L.chipHit(c, it, cat)).length]).filter(([, k]) => k).map(([c, k]) => (
            <button key={c.id} className={"chip" + (sel === c.id ? " on" : "")} data-chip={cat.id} data-val={c.id} onClick={() => pick(c.id)}>{c.label2 || c.label}<span className="n">{k}</span></button>
          ))}
        </div>
      )}
      {body}
      {!full && title && n > limit && <MoreLink href={"#" + href} text={`${title} ${n}건 모두 보기`} />}
    </>
  );
}

// 칸 높이에 들어가는 글 수. 홈이 앞 칸에 나온 글을 뒤 칸에서 빼는 데도 쓴다
// g 판 (12/3 다시): 칸 높이로 글 수를 정하지 않고 칸마다 정해 둔 수만큼. 칸 높이는 홈이 내용에 맞춘다 (빈 공간 없게)
export function tileLimit(w, hPx, L) {
  if (w.id === "dept") return 5;
  if (w.id === "kw" || w.cat) return 3;
  return 0;
}

export function TileBody({ w, hPx, used }) {
  const { D, L, P } = useApp();
  switch (w.id) {
    case "cal": return <CalTile hPx={hPx} />;
    case "urgent": return <UrgentTile />;
    case "count": return <CountTile />;
    case "meal": return <MealTile hPx={hPx} />;
    case "next": return <NextTile hPx={hPx} />;
    case "schol": return <ScholTile hPx={hPx} />;
    case "dept": return <div className="t-list"><DeptBlock limit={tileLimit(w, hPx, L)} /></div>;
    case "kw": return <div className="t-list"><CatBlock items={L.kwItems(used)} limit={tileLimit(w, hPx, L)} catId="kw" title={"내 키워드 · " + P.kwIn.join(", ")} href="c-kw" /></div>;
    default:
      if (w.cat) {
        // 칸 위에 어느 층(모두에게 필요한 것 …)인지, 학과 계열 추천이면 어느 단과대 추천인지 (옛 판의 층 제목·추천 줄)
        const rec = recommendedBy(D, P)[w.cat.id];
        // g 판 (피드백 F13·F19): 층 라벨("모두에게 필요한 것")은 빼고, 제목 바로 아래에 이 칸이 무엇인지 한 줄 (desc2)
        const sub = [w.cat.desc2 || w.cat.desc, rec && rec.join("·") + " 추천"].filter(Boolean).join(" · ");
        return <div className="t-list"><CatBlock cat={w.cat} items={L.catItems(w.cat, used)} limit={tileLimit(w, hPx, L)} catId={w.cat.id} title={w.cat.label} sub={sub} href={"c-" + w.cat.id} /></div>;
      }
      return null;
  }
}
