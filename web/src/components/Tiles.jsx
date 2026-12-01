import { track, onbVariant } from "../lib/metrics.js";
import { CatIcon } from "./icons.jsx";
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
            {todayEv.length ? todayEv.slice(0, 2).map((e, i) => (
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
          <div className="b-head"><span className="b-k"><span className="mono">THIS WEEK</span> 이번 주</span><a href="#schedule">일정 ›</a></div>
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
    if (!first) return <div className="t-urgent calm"><span className="b-k"><span className="mono">DUE</span> 마감</span><span className="b-title">7일 안에 마감되는 글이 없어요</span></div>;
    return (
      <a className="t-urgent calm" href={first.url} data-open={first.id} onClick={(e) => { e.preventDefault(); openItem(first.id); }}>
        <span className="b-k"><span className="mono">NEW</span> {fresh.length ? "새 글" : "가장 최근 글"}</span>
        {fresh.length > 0 && <span className="b-big mono">{fresh.length}<small>건</small></span>}
        <span className="b-title">{cleanTitle(first.title)}</span>
        <span className="b-foot"><span>7일 안 마감은 없어요</span><span className="mono">{mdw(first.date)}</span></span>
      </a>
    );
  }
  const d = diffDays(top.deadline, L.TODAY);
  return (
    <a className="t-urgent" href={top.url} data-open={top.id} onClick={(e) => { e.preventDefault(); openItem(top.id); }}>
      <span className="b-k"><span className="mono">DUE</span> 가장 먼저 마감</span>
      <span className="b-big mono">{dLabel(d)}</span>
      <span className="b-title">{cleanTitle(top.title)}</span>
      <span className="b-foot"><span>{L.srcOf(top)}</span><span className="mono">{mdw(top.deadline)}</span></span>
    </a>
  );
}

export function CountTile() {
  const { L } = useApp();
  return (
    <a className="t-count" href="#schedule">
      <span className="b-k"><span className="mono">WEEK</span> 이번 주 마감</span>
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
        <span className="b-k"><span className="mono">MENU</span> {isT ? "오늘" : "내일"} 학식</span>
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
export function MyCondInputs({ full }) {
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
      {full ? <small className="schol-saved">{saved ? "✓ 내 조건 저장됨 (이 브라우저)" : "넣으면 바로 저장돼요 (이 브라우저에만)"}</small> : <a href="#c-scholar">학년·학적 · 장학 전체</a>}
    </div>
  );
}

// 장학 화면 위: 내 조건 입력 + 보기(신청 가능만 / 조건 확인까지 / 전체). 보기도 저장
export function ScholFilter({ items }) {
  const { P, L, update } = useApp();
  const mode = P.scholMode || "fit";
  const n = { yes: 0, unknown: 0, none: 0, no: 0 };
  for (const it of items) n[L.elig(it).state]++;
  const modes = [["yes", "신청 가능만", n.yes], ["fit", "신청 가능 + 조건 확인", n.yes + n.unknown + n.none], ["all", "전체", items.length]];
  return (
    <div className="schol-filter">
      <MyCondInputs full />
      <div className="tagrow" role="group" aria-label="보기">
        {modes.map(([k, label, c]) => <button key={k} className={"chip" + (mode === k ? " on" : "")} aria-pressed={mode === k} data-schol-mode={k} onClick={() => update((p) => { p.scholMode = k; })}>{label}<span className="n">{c}</span></button>)}
      </div>
      {mode !== "all" && n.no > 0 && <small className="schol-hide">내 조건과 안 맞는 {n.no}개를 뺐어요.</small>}
      {(() => { const soon = items.filter((it) => L.elig(it).state !== "no" && it.deadline && diffDays(it.deadline, L.TODAY) >= 0 && diffDays(it.deadline, L.TODAY) <= 3); return soon.length ? <SoonStrip items={soon} /> : null; })()}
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
// 처음 온 사람의 장학 칸 (12/2 20 문서 ②, 손실로 말하기 + 작은 약속): 지금 열린 장학 수를 매번 세서
// "놓치고 있을 수 있어요" + 소득분위·평점 두 칸 + 버튼 하나. 넣는 동안엔 칸 안에 들고 있다가 버튼을 누르면 저장
export function LossBox({ n }) {
  const { update } = useApp();
  const [inc, setInc] = useState("");
  const [gpa, setGpa] = useState("");
  const go = (e) => {
    e.stopPropagation();
    const g = parseFloat(gpa);
    if (inc === "" && isNaN(g)) { location.hash = "c-scholar"; return; }
    update((p) => { p.me = { ...(p.me || {}), income: inc === "" ? (p.me || {}).income ?? null : +inc, gpa: isNaN(g) ? (p.me || {}).gpa ?? null : Math.min(4.5, Math.max(0, g)) }; });
    track("cond-set"); track("onbimg-" + onbVariant() + "-cond");
  };
  return (
    <div className="loss-box" onClick={(e) => e.stopPropagation()}>
      <p className="loss-t">지금 열린 장학 <b>{n}건</b> 중<br />나에게 맞는 걸 놓치고 있을 수 있어요</p>
      <div className="loss-pick">
        <label>소득분위
          <select id="loss-income" value={inc} onChange={(e) => setInc(e.target.value)}>
            <option value="">골라 주세요</option><option value="0">기초·차상위</option>
            {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}구간</option>)}
          </select></label>
        <label>직전 학기 평점
          <input id="loss-gpa" type="number" inputMode="decimal" min="0" max="4.5" step="0.01" placeholder="예: 3.2" value={gpa} onChange={(e) => setGpa(e.target.value)} /></label>
      </div>
      <button className="btn primary loss-cta" data-act="cond-set" onClick={go}>나에게 맞는 장학 보기</button>
      <small className="loss-note">이 브라우저에만 저장돼요 · 하나만 넣어도 돼요</small>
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
  const need = me.income == null && me.gpa == null;
  const [showNo, setShowNo] = useState(false);
  const all = L.scholItems(true);
  const groups = { yes: [], unknown: [], no: [], none: [] };
  for (const it of all) groups[L.elig(it).state].push(it);
  const unk = [...groups.unknown, ...groups.none];
  const why = (it) => L.elig(it).rows.filter((r) => WHY_KEYS.includes(r.k));
  const limit = full ? 99 : Math.max(2, listLimit(hPx, 190));
  let left = limit;
  const take = (arr) => { const out = arr.slice(0, Math.max(0, left)); left -= out.length; return out; };
  const soon = [...groups.yes, ...unk].filter((it) => it.deadline && diffDays(it.deadline, L.TODAY) >= 0 && diffDays(it.deadline, L.TODAY) <= 3);
  const yesShown = take(groups.yes), unkShown = take(unk);
  return (
    <div className="t-list t-schol">
      {/* 12/2 M1: 조건 입력은 머리의 내 조건 줄과 장학 화면으로. 칸 안에는 결과만 */}
      <div className="card-head"><div><h2>{need ? "장학" : "나에게 맞는 장학"} {need ? all.length : groups.yes.length}건</h2>{!need && <div className="sub">신청 가능 {groups.yes.length} · 조건 확인 {unk.length} · 안 맞음 {groups.no.length}</div>}</div><a href="#c-scholar">장학 전체 ›</a></div>
      <MyCondInputs />
      {need && <p className="schol-need">소득분위·평점을 넣으면 공고문 조건과 맞춰 신청 가능한 것만 골라 드려요. 브라우저에만 저장돼요.</p>}
      {soon.length > 0 && <SoonStrip items={soon} />}
      {groups.yes.length > 0 && <h3 className="schol-h ok">신청 가능 <small>조건이 다 맞아요</small></h3>}
      {yesShown.length > 0 && <ul className="items">{yesShown.map((it) => <ItemRow key={it.id} it={it} catId="schol" why={why(it)} />)}</ul>}
      {unk.length > 0 && <h3 className="schol-h unk">조건 확인 <small>내 정보가 모자라거나, 공고문에서 조건을 못 읽었어요</small></h3>}
      {unkShown.length > 0 && <ul className="items">{unkShown.map((it) => <ItemRow key={it.id} it={it} catId="schol" why={why(it)} />)}</ul>}
      {!all.length && <p className="empty">지금 마감 전인 장학 글이 없어요.</p>}
      {groups.no.length > 0 && (
        <>
          <button className="btn link schol-no" aria-expanded={showNo} onClick={(e) => { e.stopPropagation(); setShowNo((v) => !v); }}>안 맞는 장학금 {groups.no.length}개 {showNo ? "접기" : "보기"}</button>
          {showNo && <ul className="items">{groups.no.map((it) => <ItemRow key={it.id} it={it} catId="schol" why={why(it)} />)}</ul>}
        </>
      )}
      <small className="schol-foot">공고문을 규칙·AI 로 읽은 조건이라 틀릴 수 있어요. 신청 전에 원문에서 꼭 확인하세요.</small>
    </div>
  );
}

export function NextTile({ hPx }) {
  const { L, openItem } = useApp();
  const n = Math.max(1, Math.floor((hPx - 60) / 41));
  const next = L.soonList().slice(1, 1 + n);
  return (
    <div className="t-next">
      <div className="b-head"><span className="b-k"><span className="mono">NEXT</span> 그다음 마감</span><a href="#schedule">달력 ›</a></div>
      {next.length ? (
        <ol className="b-list">{next.map((it) => (
          <li key={it.id}><a href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}><b className="mono">{dLabel(diffDays(it.deadline, L.TODAY))}</b><span>{cleanTitle(it.title)}</span></a></li>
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
        <div><h2>내 학과</h2><div className="sub">{name}</div></div>
        {!full && items.length > limit && <a href="#c-dept">전체 {items.length} ›</a>}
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
    </>
  );
}

// 분류 하나 (학사·장학 …). 학사처럼 칩이 있는 분류는 칩으로 나눠 본다
// 열리는 때: 학사일정(acad 정규식)에서 지금 열린 것·다음 것, 모은 공지(items 정규식)에서 마감이 남았거나 최근 30일 글 (12/1)
function whenLines(w, D, L, P) {
  if (!w) return [];
  const grad = P && P.level === "대학원";
  const T = L.T, out = [];
  if (w.acad) {
    const re = new RegExp(w.acad);
    const ev = D.academic.events.filter((e) => e.end >= T && re.test(e.title) && (grad || !e.title.startsWith("(대학원)"))).sort((x, y) => (x.start < y.start ? -1 : 1));
    const open = ev.filter((e) => e.start <= T);
    const next = ev.find((e) => e.start > T);
    open.slice(0, 1).forEach((e) => out.push({ k: "open", t: e.title, d: e.end === e.start ? "오늘" : "~" + md(e.end) }));
    if (next) out.push({ k: "next", t: next.title, d: md(next.start) + (next.end !== next.start ? "~" + md(next.end) : "") });
  }
  if (w.items) {
    const re = new RegExp(w.items);
    const its = D.items.filter((it) => it.source !== "library" && re.test(it.title));
    const due = its.filter((it) => it.deadline && it.deadline >= T).sort((x, y) => (x.deadline < y.deadline ? -1 : 1))[0];
    const recent = its.filter((it) => it.date && diffDays(T, it.date) <= 30).sort((x, y) => (x.date < y.date ? 1 : -1))[0];
    const it = due || recent;
    if (it) out.push({ k: "notice", t: cleanTitle(it.title), d: due ? "~" + md(it.deadline) : md(it.date) + " 공지", id: it.id });
  }
  if (!out.length && w.always) out.push({ k: "always", t: w.always });
  return out;
}
const WHEN_LABEL = { open: "지금 열림", next: "다음", notice: "공지", always: "" };

// 분류 바로가기 카드 (config.json cat_links, 12/1): 온라인 교육 플랫폼, 채용 사이트, 학교 포털 메뉴(열리는 때 포함). 수집이 아니라 손으로 적은 목록
export function LinkCards({ catId, limit, full, onlyOpen }) {
  const { D, L, P, openItem } = useApp();
  const set = D.cfg.cat_links && D.cfg.cat_links[catId];
  let ps = set ? set.items.map((p) => ({ ...p, _w: whenLines(p.when, D, L, P) })) : [];
  if (onlyOpen) ps = ps.filter((p) => p._w.some((x) => x.k === "open" || (x.k === "notice" && x.d.startsWith("~"))));
  ps = ps.slice(0, limit || 99);
  if (!ps.length) return null;
  return (
    <section className={"edu" + (full ? " full" : "")}>
      {full && <h3 className="edu-h">{set.title} {set.sub && <small>{set.sub}</small>}</h3>}
      <ul className="edu-list">
        {ps.map((p) => (
          <li key={p.name} className="edu-card">
            <a href={p.url} target="_blank" rel="noopener">
              <span className="edu-t"><b>{p.name}</b><span className="edu-cert">{p.badge}</span></span>
              <span className="edu-org">{p.org}</span>
              {full && <span className="edu-note">{p.note}</span>}
            </a>
            {p._w.length > 0 && (
              <ul className="opens">
                {p._w.map((x, i) => (
                  <li key={i} className={"w-" + x.k}>
                    {WHEN_LABEL[x.k] && <b>{WHEN_LABEL[x.k]}</b>}
                    {x.id ? <button className="w-link" onClick={() => openItem(x.id)}>{x.t}</button> : <span>{x.t}</span>}
                    {x.d && <span className="mono w-d">{x.d}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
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
      {title && <div className="card-head">{sub ? <div><h2>{title}</h2><div className="sub">{sub}</div></div> : <h2>{title}</h2>}{!full && n > limit && <a href={"#" + href}>전체 {n} ›</a>}</div>}
      {cat && cat.chips && (
        <div className="tagrow">
          <button className={"chip" + (sel === "all" ? " on" : "")} data-chip={cat.id} data-val="all" onClick={() => pick("all")}>전체<span className="n">{items.length}</span></button>
          {cat.chips.map((c) => [c, c.academic ? L.acadUpcoming().length : items.filter((it) => L.chipHit(c, it, cat)).length]).filter(([, k]) => k).map(([c, k]) => (
            <button key={c.id} className={"chip" + (sel === c.id ? " on" : "")} data-chip={cat.id} data-val={c.id} onClick={() => pick(c.id)}>{c.label}<span className="n">{k}</span></button>
          ))}
        </div>
      )}
      {body}
    </>
  );
}

// 칸 높이에 들어가는 글 수. 홈이 앞 칸에 나온 글을 뒤 칸에서 빼는 데도 쓴다
export function tileLimit(w, hPx, L) {
  if (w.id === "dept") return listLimit(hPx, L.myBoards().length ? 150 : 90);
  if (w.id === "kw") return listLimit(hPx, 80);
  if (w.cat) return listLimit(hPx, w.cat.chips ? 130 : 80);
  return 0;
}

const LAYER = { 1: "모두에게 필요한 것", 2: "내 학과와 가까운 것", 3: "그 밖" };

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
        const sub = [LAYER[w.cat.layer], rec && rec.join("·") + " 추천"].filter(Boolean).join(" · ");
        return <div className="t-list"><CatBlock cat={w.cat} items={L.catItems(w.cat, used)} limit={tileLimit(w, hPx, L)} catId={w.cat.id} title={w.cat.label} sub={sub} href={"c-" + w.cat.id} /></div>;
      }
      return null;
  }
}
