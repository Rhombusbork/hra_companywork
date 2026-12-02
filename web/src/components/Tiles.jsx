// 홈 칸과 분류 목록 부품 (h 판, 12/2 · 23 문서).
// 기본 판은 칸 높이를 미리 정하고(격자) 넘친 글을 잘랐다 → 글이 반쯤 잘리고 칸 끝이 들쭉날쭉했다.
// h 는 칸이 내용만큼 늘어나고, 보여 줄 양은 "글 몇 건"으로 정한다. 모든 칸은 같은 틀:
//   제목 → (필요하면) 설명 한 줄 → 내용 → 맨 아래 "○○ n건 모두 보기 ›"  (책 Box 12.3, Box 7.3, 피드백 F19·F23)
import { useApp } from "./ctx.js";
import { ItemRow, AcadRow } from "./ItemRow.jsx";
import { useState } from "react";
import { MealBoard, MealGlance, useFavRest } from "./Meal.jsx";
import { addDays, mealStartDay } from "../lib/meals.js";
import { WD, diffDays, md, mdw, cleanTitle, weekday } from "../lib/util.js";

// ---------- 칸 틀 ----------
export function HCard({ id, title, desc, action, foot, children, wide }) {
  return (
    <section className={"hcard hc-" + id + (wide ? " wide" : "")} aria-label={title} data-card={id}>
      <header className="hc-head">
        <div className="hc-tt"><h2>{title}</h2>{desc && <div className="hc-desc">{desc}</div>}</div>
        {action && <div className="hc-act">{action}</div>}
      </header>
      <div className="hc-body">{children}</div>
      {foot && <footer className="hc-foot">{foot}</footer>}
    </section>
  );
}
export const More = ({ href, children }) => <a className="more-link" href={href}>{children} <span aria-hidden="true">›</span></a>;

// ---------- 오늘 · 이번 주 ----------
const KIND_LBL = { due: "마감", acad: "학사", bm: "북마크" };
export function Legend() {
  return <p className="legend"><span><i className="dot due" />마감</span><span><i className="dot acad" />학사일정</span><span><i className="dot bm">★</i>북마크</span></p>;
}
export function CalCard() {
  const { L, goDay } = useApp();
  const t = L.T, [, m, d] = t.split("-").map(Number);
  const todayEv = L.eventsOn(t);
  const todayDue = L.soonList().filter((it) => diffDays(it.deadline, L.TODAY) === 0).length;
  const week = L.weekDays();
  return (
    <HCard id="cal" title="오늘 · 이번 주" foot={<More href="#schedule">달력에서 보기</More>}>
      <p className="today-line"><b>{m}월 {d}일 {WD[weekday(t)]}요일</b><span>오늘 마감 {todayDue}건</span></p>
      <ul className="ct-ev">
        {todayEv.length ? todayEv.slice(0, 3).map((e, i) => (
          <li key={i} className={"k-" + e.kind}><b>{KIND_LBL[e.kind]}</b><span>{e.title.replace(/^\[예시\]\s*/, "")}</span></li>
        )) : <li className="none"><span>오늘은 마감·학사일정이 없어요</span></li>}
      </ul>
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
      <Legend />
    </HCard>
  );
}

// ---------- 가까운 마감 (기본 판의 '가장 먼저 마감' 큰 파랑 칸 + '그다음 마감'을 흰 칸 하나로, F15) ----------
export function DueCard({ items, total }) {
  const { L, openItem } = useApp();
  return (
    <HCard id="due" title="가까운 마감" desc="고른 분류에서 7일 안에 마감되는 글을 모았어요" foot={<More href="#schedule">마감 {total}건 달력에서 보기</More>}>
      {items.length ? (
        <ol className="due-list">{items.map((it) => {
          const d = diffDays(it.deadline, L.TODAY);
          return (
            <li key={it.id}><a href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}>
              <b className="dd mono">{d === 0 ? "오늘" : "D-" + d}</b><span className="dt">{cleanTitle(it.title)}</span><span className="ds">{L.srcOf(it)} · {mdw(it.deadline)}</span>
            </a></li>
          );
        })}</ol>
      ) : <p className="empty">{total ? "다른 칸에 나온 글 말고는 없어요." : "7일 안에 마감되는 글이 없어요."}</p>}
    </HCard>
  );
}

// ---------- 오늘 학식 ----------
export function MealCard() {
  const { L, P, update } = useApp();
  const many = useFavRest().list.length > 1;
  const glance = many && P.mealView === "glance";
  const tmr = addDays(L.T, 1);
  const [day, setDay] = useState(() => mealStartDay(L.T));
  const isT = day === L.T;
  const seg = (
    <span className="seg mb-day" role="tablist" aria-label="날짜">
      <button role="tab" aria-selected={isT} className={isT ? "on" : ""} onClick={() => setDay(L.T)}>오늘</button>
      <button role="tab" aria-selected={!isT} className={!isT ? "on" : ""} onClick={() => setDay(tmr)}>내일</button>
    </span>
  );
  const foot = <>{many && <button className="btn link" onClick={() => update((p) => { p.mealView = glance ? "one" : "glance"; })}>{glance ? "한 식당씩 보기" : "여러 식당 한눈에"}</button>}<More href="#c-meal">학식 전체 보기</More></>;
  return (
    <HCard id="meal" title={(isT ? "오늘" : "내일") + " 학식"} action={seg} foot={foot}>
      {glance ? <MealGlance day={day} onPick={() => update((p) => { p.mealView = "one"; })} /> : <MealBoard compact hPx={999} day={day} />}
    </HCard>
  );
}

// ---------- 내 조건 ----------
export function condSummary(me) {
  me = me || {};
  const out = [];
  if (me.income != null) out.push(me.income === 0 ? "기초·차상위" : `소득 ${me.income}구간`);
  if (me.gpa != null) out.push(`평점 ${me.gpa}`);
  if (me.year != null) out.push(me.year >= 5 ? "5학년 이상" : `${me.year}학년`);
  if (me.status) out.push(me.status);
  if (me.age != null) out.push(`만 ${me.age}세`);
  if (me.jeju != null) out.push(me.jeju ? "제주 출신" : "제주 출신 아님");
  return out.join(" · ");
}

// 장학 화면의 내 조건 입력 (펼쳤을 때만). 값은 바로 저장되고 설정의 '나의 조건'과 같은 값
export function MyCondInputs() {
  const { P, update } = useApp();
  const me = P.me || {};
  const [gpaTxt, setGpaTxt] = useState(me.gpa == null ? "" : String(me.gpa));
  const setMe = (k, v) => update((p) => { p.me = { ...(p.me || {}), [k]: v }; });
  const seg = (k, opts, toVal, label) => (
    <div className="cf-row"><span className="cf-k">{label}</span>
      <span className="seg-chips" role="group" aria-label={label}>
        {["모름", ...opts].map((o) => { const v = o === "모름" ? null : toVal(o); const on = (me[k] ?? null) === v;
          return <button key={o} className={"chip sm" + (on ? " on" : "")} aria-pressed={on} onClick={() => setMe(k, v)}>{o}</button>; })}
      </span></div>
  );
  return (
    <div className="cond-form">
      <label className="cf-row"><span className="cf-k">소득분위</span>
        <select aria-label="소득분위" value={me.income == null ? "" : String(me.income)} onChange={(e) => setMe("income", e.target.value === "" ? null : +e.target.value)}>
          <option value="">모름</option><option value="0">기초·차상위</option>
          {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}구간</option>)}
        </select></label>
      <label className="cf-row"><span className="cf-k">직전 학기 평점</span>
        <span className="cf-v"><input aria-label="직전 학기 평점" type="number" inputMode="decimal" min="0" max="4.5" step="0.01" placeholder="모름" value={gpaTxt}
          onChange={(e) => { setGpaTxt(e.target.value); const v = parseFloat(e.target.value); setMe("gpa", e.target.value === "" || isNaN(v) ? null : Math.min(4.5, Math.max(0, v))); }} /> <small>/ 4.5</small></span></label>
      {seg("year", ["1", "2", "3", "4", "5+"], (o) => (o === "5+" ? 5 : +o), "학년")}
      {seg("status", ["재학", "휴학", "졸업예정"], (o) => o, "학적")}
      <label className="cf-row"><span className="cf-k">만 나이</span>
        <input aria-label="만 나이" type="number" inputMode="numeric" min="15" max="60" placeholder="모름" value={me.age ?? ""}
          onChange={(e) => { const v = parseInt(e.target.value, 10); setMe("age", isNaN(v) ? null : v); }} /></label>
      {seg("jeju", ["예", "아니오"], (o) => o === "예", "제주 출신")}
    </div>
  );
}

// 장학 화면 위: 한 번 정해 두는 "내 조건"은 회색 상자 한 줄 (F5·F6). 누르면 펼쳐 고치고 "다 넣었어요"로 닫는다 (책 G4 마무리)
export function CondLine() {
  const { P, ui, setUi } = useApp();
  const s = condSummary(P.me);
  const open = !!ui.condOpen;
  return (
    <section className={"cond-line" + (open ? " open" : "")} aria-label="내 조건">
      <div className="cl-row">
        <span className="cl-k">내 조건</span>
        <span className="cl-v">{s || "아직 안 넣었어요. 넣으면 내게 해당하는 장학을 골라 드려요"}</span>
        {!open && <button className="btn" data-act="cond-open" onClick={() => setUi({ condOpen: true })}>{s ? "바꾸기" : "넣기"}</button>}
      </div>
      {open && <>
        <MyCondInputs />
        <div className="cl-end"><button className="btn primary" data-act="cond-done" onClick={() => setUi({ condOpen: false })}>다 넣었어요</button></div>
      </>}
    </section>
  );
}

// ---------- 내게 맞는 장학금 (홈) — 칸에는 결과만 (F20): 내 조건 한 줄, 내 해당 → 조건 확인 순 (F18) ----------
export const SCHOL_LIMIT = { yes: 3, unk: 2 };
export function scholGroups(L) {
  const all = L.scholItems(true);
  const g = { yes: [], unk: [], no: [] };
  for (const it of all) { const st = L.elig(it).state; (st === "yes" ? g.yes : st === "no" ? g.no : g.unk).push(it); }
  const yes = g.yes.slice(0, SCHOL_LIMIT.yes);
  const unk = g.unk.slice(0, SCHOL_LIMIT.yes + SCHOL_LIMIT.unk - yes.length);
  return { all, g, yes, unk, shown: [...yes, ...unk] };
}
export function ScholCard({ sg }) {
  const { P, setUi } = useApp();
  const s = condSummary(P.me);
  const total = sg.g.yes.length + sg.g.unk.length;
  const desc = s
    ? <>내 조건: {s} · <a href="#c-scholar" onClick={() => setUi({ condOpen: true })}>바꾸기</a></>
    : <>소득분위·평점을 넣으면 내게 해당하는 장학만 골라요 · <a href="#c-scholar" onClick={() => setUi({ condOpen: true })}>조건 넣기</a></>;
  return (
    <HCard id="schol" title="내게 맞는 장학금" desc={desc} foot={total ? <More href="#c-scholar">장학 {total}건 모두 보기</More> : null}>
      {sg.yes.length > 0 && <>
        <h3 className="grp-h">내 해당 <span className="n">{sg.g.yes.length}</span></h3>
        <ul className="items">{sg.yes.map((it) => <ItemRow key={it.id} it={it} catId="schol" noElig />)}</ul>
      </>}
      {sg.unk.length > 0 && <>
        <h3 className="grp-h">조건 확인 필요 <span className="n">{sg.g.unk.length}</span><small>공고문 조건을 다 맞춰 보지 못한 글</small></h3>
        <ul className="items">{sg.unk.map((it) => <ItemRow key={it.id} it={it} catId="schol" noElig />)}</ul>
      </>}
      {!total && <p className="empty">지금 마감 전인 장학 글이 없어요.</p>}
    </HCard>
  );
}

// ---------- 분류 화면에서 거른 결과가 없을 때 ----------
export function NoMatch() {
  const { ui, setUi } = useApp();
  const q = (ui.secQ || "").trim();
  return (
    <p className="empty">이 분류에서 맞는 글이 없어요.
      {q && <> <a href="#search" onClick={() => setUi({ searchQ: q })}>‘{q}’ 전체에서 찾기 ›</a></>}
    </p>
  );
}

// ---------- 내 학과 ----------
export function DeptBlock({ limit, full, items: given }) {
  const { D, P, L, update, ui } = useApp();
  const allItems = given || L.deptItems();
  const items = full ? allItems.filter(L.secFilter(ui)) : allItems;
  const boards = L.myBoards();
  const tagSel = L.chipSel("dept");
  const counts = {};
  items.forEach((it) => it._tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
  const picked = tagSel !== "all" ? items.filter((it) => it._tags.includes(tagSel)) : items;
  const shown = full ? L.pinBm(picked) : picked;
  const tags = D.cfg.dept_tags.filter((t) => counts[t.id] || (t.id === "teach" && P.teach));
  const got = new Set(D.meta.dept_boards || []);
  const notYet = D.meta.dept_boards ? boards.filter((b) => b.board && !got.has(b.board)) : [];
  const pick = (id) => update((p) => { p.chips = { ...(p.chips || {}), dept: id }; });
  let empty = null;
  if (!boards.length) empty = <p className="empty">학과를 고르면 학과 게시판 글을 여기에 모아요. <a href="#dept">학과 넣기</a></p>;
  else if (!shown.length && full && L.secActive(ui) && allItems.length) empty = <NoMatch />;
  else if (!shown.length) empty = <p className="empty">최근 글이 없어요. 아직 모으지 않는 학과일 수 있어요. {boards.map((b, i) => <span key={b.id}>{i > 0 && " · "}{b.board ? <a href={b.board} target="_blank" rel="noopener">{b.label} 게시판</a> : b.label}</span>)}</p>;
  return (
    <>
      {notYet.length > 0 && (
        <p className="hint not-yet">{notYet.map((b) => b.label).join("·")} 게시판 글은 아직 모으지 못해요. 대신 학교 본부 글 중 졸업요건·어학처럼 모든 학과에 해당하는 글을 보여 줘요. {notYet.map((b, i) => <span key={b.id}>{i > 0 && " · "}<a href={b.board} target="_blank" rel="noopener">{b.label} 게시판 열기</a></span>)}</p>
      )}
      {tags.length > 0 && (
        <div className="tagrow" role="group" aria-label="학과 글 종류">
          <button className={"chip" + (tagSel === "all" ? " on" : "")} aria-pressed={tagSel === "all"} data-tag="all" onClick={() => pick("all")}>전체<span className="n">{items.length}</span></button>
          {tags.map((t) => <button key={t.id} className={"chip" + (tagSel === t.id ? " on" : "")} aria-pressed={tagSel === t.id} data-tag={t.id} onClick={() => pick(t.id)}>{t.label}<span className="n">{counts[t.id] || 0}</span></button>)}
        </div>
      )}
      {empty || <ul className="items">{shown.slice(0, limit).map((it) => <ItemRow key={it.id} it={it} catId="dept" ctxTag={tagSel} />)}</ul>}
    </>
  );
}
// 학과 게시판을 모으는 학과만 "○○ 게시판", 아직 못 모으는 학과는 이름만 (12/2 밤: '경영학과 게시판'이라 써 놓고 토익 글만 나왔다)
export function deptBoardsName(L, D) {
  const b = L.myBoards();
  if (!b.length) return "";
  const got = new Set((D && D.meta.dept_boards) || []);
  const any = !D || !D.meta.dept_boards || b.some((x) => got.has(x.board));
  return b.map((x) => x.label).join(" · ") + (any ? " 게시판" : "");
}

// ---------- 분류 하나 (학사·장학 …). 칩이 있으면 칩으로 나눠 본다. 건수를 늘 함께(책 P67 질의 미리보기) ----------
// countFrom: 칩 건수를 셀 목록 (홈 칸은 위 칸에 나온 글을 빼고 보여 주지만, 건수는 분류 화면과 같게. 12/2 밤: 홈 22 · 탭 25)
// noChips: 칩 줄을 밖(거르기 줄)에 따로 그릴 때
export function CatChips({ cat, items }) {
  const { L, update } = useApp();
  if (!cat || !cat.chips) return null;
  const sel = L.chipSel(cat.id);
  const pick = (v) => update((p) => { p.chips = { ...(p.chips || {}), [cat.id]: v }; });
  return (
    <div className="tagrow" role="group" aria-label={cat.label + " 종류"}>
      <button className={"chip" + (sel === "all" ? " on" : "")} aria-pressed={sel === "all"} data-chip={cat.id} data-val="all" onClick={() => pick("all")}>전체<span className="n">{items.length}</span></button>
      {cat.chips.map((c) => [c, c.academic ? L.acadUpcoming().length : items.filter((it) => L.chipHit(c, it, cat)).length]).filter(([, k]) => k).map(([c, k]) => (
        <button key={c.id} className={"chip" + (sel === c.id ? " on" : "")} aria-pressed={sel === c.id} data-chip={cat.id} data-val={c.id} onClick={() => pick(c.id)}>{c.label}<span className="n">{k}</span></button>
      ))}
    </div>
  );
}
export function CatBlock({ cat, items: allItems, limit, catId, full, noElig, countFrom, noChips }) {
  const { L, update, ui } = useApp();
  const fil = full && L.secActive(ui);
  const items = fil ? allItems.filter(L.secFilter(ui)) : allItems;
  const sel = cat && cat.chips ? L.chipSel(cat.id) : "all";
  const ch = sel !== "all" && cat && cat.chips.find((x) => x.id === sel);
  let body;
  if (ch && ch.academic) {
    const q = full ? (ui.secQ || "").trim().toLowerCase() : "";
    const ev = L.acadUpcoming().filter((e) => !q || e.title.toLowerCase().includes(q));
    body = ev.length ? <ul className="items">{ev.slice(0, limit).map((e, i) => <AcadRow key={i} e={e} />)}</ul> : <NoMatch />;
  } else {
    const picked = ch ? items.filter((it) => L.chipHit(ch, it, cat)) : items;
    const shown = full ? L.pinBm(picked) : picked;
    body = shown.length ? <ul className="items">{shown.slice(0, limit).map((it) => <ItemRow key={it.id} it={it} catId={catId} noElig={noElig} />)}</ul>
      : fil ? <NoMatch /> : <p className="empty">{ch ? "이 종류의 글이 지금은 없어요." : "지금 올라온 글이 없어요."}</p>;
  }
  return (
    <>
      {!noChips && <CatChips cat={cat} items={fil ? items : countFrom || items} />}
      {body}
    </>
  );
}

// ---------- 학교 포털 바로가기 (F2·F11). 이름 = 할 일, 아래 = 어디로 가는지, 일정이 있으면 일정 이름과 날짜를 함께 ----------
function acadLines(re, D, L, P) {
  if (!re) return [];
  const grad = P && P.level === "대학원";
  const T = L.T, r = new RegExp(re);
  const ev = D.academic.events.filter((e) => e.end >= T && r.test(e.title) && (grad || !e.title.startsWith("(대학원)"))).sort((x, y) => (x.start < y.start ? -1 : 1));
  const now = ev.find((e) => e.start <= T), next = ev.find((e) => e.start > T);
  const out = [];
  if (now) out.push({ k: "now", lbl: "진행 중", t: now.title, d: now.end === now.start ? "오늘까지" : "~" + md(now.end) });
  if (next) out.push({ k: "next", lbl: "예정", t: next.title, d: md(next.start) + (next.end !== next.start ? "~" + md(next.end) : "") });
  return out;
}
export function PortalLinks({ catId }) {
  const { D, L, P } = useApp();
  const ps = (D.cfg.h && D.cfg.h.portal[catId]) || [];
  const out = (D.cfg.h && D.cfg.h.outside[catId]) || [];
  if (!ps.length && !out.length) return null;
  return (
    <>
      {ps.length > 0 && (
        <section className="links" aria-label="학교 포털 바로가기">
          <h3 className="links-h">학교 포털 바로가기</h3>
          <p className="links-desc">{D.cfg.h.portalDesc}</p>
          <ul className="link-list">
            {ps.map((p) => {
              const lines = acadLines(p.acad, D, L, P);
              return (
                <li key={p.name} className="link-card">
                  <a href={p.url} target="_blank" rel="noopener">
                    <b className="lc-t">{p.name} <span aria-hidden="true">›</span></b>
                    {p.go && <span className="lc-go">{p.go}</span>}
                  </a>
                  {lines.length > 0 && <ul className="lc-when">{lines.map((x, i) => <li key={i} className={"w-" + x.k}><b>{x.lbl}</b><span>{x.t}</span><span className="mono">{x.d}</span></li>)}</ul>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {out.length > 0 && (
        <section className="links" aria-label="다른 사이트">
          <h3 className="links-h">{catId === "edu" ? "무료 온라인 강좌 사이트" : "채용정보 사이트"}</h3>
          <p className="links-desc">로그인 없이 볼 수 있어요{catId === "edu" ? ". 수료 기준은 사이트마다 달라요" : ""}</p>
          <ul className="link-list">
            {out.map((p) => (
              <li key={p.name} className="link-card">
                <a href={p.url} target="_blank" rel="noopener">
                  <b className="lc-t">{p.name} <span aria-hidden="true">›</span></b>
                  <span className="lc-go">{p.go}{catId === "edu" && p.badge ? ` · ${p.badge}` : ""}</span>
                  {p.note && <span className="lc-note">{p.note}</span>}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export const scholPick = (L, P) => (it) => {
  const st = L.elig(it).state, mode = P.scholMode || "fit";
  return mode === "all" ? true : mode === "yes" ? st === "yes" : st !== "no";
};
