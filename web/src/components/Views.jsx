// 홈 말고 다른 화면: 일정 · 분류 목록 · 학식 · 검색
import { useApp } from "./ctx.js";
import { Header, Catbar, Footer } from "./Chrome.jsx";
import { ItemRow, AcadRow, hasMyCond } from "./ItemRow.jsx";
import { DeptBlock, CatBlock, CatChips, PortalLinks, CondLine, NoMatch, scholPick, deptBoardsName, Legend } from "./Tiles.jsx";
import { MealPage } from "./Meal.jsx";
import { TodayClasses } from "./Timetable.jsx";
import { useRef, useState } from "react";
import { checkMine, addMine, removeMine, mineAsEvents, mineBetween, downloadIcs, googleCalUrl, parseIcs, importMine } from "../lib/mysched.js";
import { WD, md, mdw } from "../lib/util.js";

const KIND = { due: "마감", acad: "학사", bm: "북마크", mine: "내 일정" };

function Dots({ kinds }) {
  return <span className="dots">{kinds.map((k) => k === "bm" ? <i key={k} className="dot bm">★</i> : <i key={k} className={"dot " + k} />)}</span>;
}

function EvRow({ e, showDate }) {
  return (
    <li className="ev">
      {showDate && <span className="ev-date">{md(e.date)}{e.end && e.end !== e.date ? "~" + md(e.end) : ""}</span>}
      <span className={"badge k-" + e.kind}>{KIND[e.kind]}</span>{e.ai && <span className="badge ai">AI 추정</span>}
      {e.url ? <a href={e.url} target="_blank" rel="noopener">{e.title}</a> : <span className="ev-t">{e.title}</span>}<span className="ev-src">{e.src}</span>
    </li>
  );
}

// 내 일정을 학교 일정과 같은 모양으로 (기능 세션 mysched.js 의 mineAsEvents → 달력 점·목록)
const mineEv = (P) => mineAsEvents(P).map((e) => ({ date: e.start, end: e.end !== e.start ? e.end : null, kind: "mine", title: e.title, url: null, src: [e.time, e.place].filter(Boolean).join(" · ") }));
export function Schedule() {
  const { L, P, ui, setUi, openBm } = useApp();
  const today = L.T;
  const sel = ui.selDay || today;
  const ym = ui.calMonth || sel.slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const lead = new Date(`${ym}-01T12:00:00Z`).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7), next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  const myEvs = mineEv(P);
  const onDay = (iso) => myEvs.filter((e) => e.date <= iso && (e.end || e.date) >= iso);
  const evs = L.events().concat(myEvs);
  const selEvs = L.eventsOn(sel).concat(onDay(sel));
  const meals = sel === today ? L.todayMeals().filter((x) => x.state !== "none") : [];
  const monthEvs = evs.filter((e) => e.date.slice(0, 7) === ym || (e.end && e.date.slice(0, 7) < ym && e.end.slice(0, 7) >= ym))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : L.kindOrder[a.kind] - L.kindOrder[b.kind]));
  const pickDay = (d) => setUi({ selDay: d, calMonth: d.slice(0, 7) });
  return (
    <>
      <Header />
      <Catbar current="schedule" />
      <PageHead title="일정" desc="고른 분류의 마감, 학사일정, 북마크한 글을 달력으로 모았어요" />
      {/* 12/4 c2: 첫 화면에서 빠진 오늘 수업 줄과 시간표 가는 길을 여기로 */}
      <div className="sched-top"><TodayClasses /><a className="tt-link" href="#timetable">시간표 ›</a></div>
      <div className="sched">
        <section className="card cal">
          <div className="cal-head">
            <button className="nav" data-month={prev} aria-label="이전 달" onClick={() => setUi({ calMonth: prev })}>‹</button>
            <h2>{y}년 {m}월</h2>
            <button className="nav" data-month={next} aria-label="다음 달" onClick={() => setUi({ calMonth: next })}>›</button>
          </div>
          <div className="cal-grid wdh">{WD.map((w, i) => <span key={w} className={i === 0 ? "sun" : i === 6 ? "sat" : ""}>{w}</span>)}</div>
          <div className="cal-grid">
            {Array.from({ length: lead }, (_, i) => <span key={"p" + i} className="cd pad" />)}
            {Array.from({ length: days }, (_, i) => {
              const iso = `${ym}-${String(i + 1).padStart(2, "0")}`, es = L.eventsOn(iso).concat(onDay(iso)), wd = (lead + i) % 7;
              return (
                <button key={iso} className={"cd" + (iso === today ? " today" : "") + (iso === sel ? " sel" : "") + (wd === 0 ? " sun" : wd === 6 ? " sat" : "")}
                  data-day={iso} aria-label={`${mdw(iso)} 일정 ${es.length}개`} aria-current={iso === sel ? "date" : undefined} onClick={() => pickDay(iso)}>
                  <span className="dn">{i + 1}</span><Dots kinds={L.dotKinds(es, iso).concat(onDay(iso).length ? ["mine"] : [])} />
                </button>
              );
            })}
          </div>
          <Legend />
        </section>
        <div className="side">
          <section className="card">
            <div className="card-head"><h2>{sel === today ? "오늘" : "고른 날"} · {mdw(sel)}</h2>{sel !== today && <a href="#schedule" onClick={(e) => { e.preventDefault(); pickDay(today); }}>오늘로</a>}</div>
            <ul className="evs">
              {selEvs.map((e, i) => <EvRow key={i} e={e} />)}
              {meals.length > 0 && <li className="ev"><span className="badge k-meal">학식</span><a href="#c-meal">{meals.length}곳 식단 보기</a></li>}
            </ul>
            {!selEvs.length && <p className="empty">이날은 마감·학사일정·북마크가 없어요.</p>}
          </section>
          <MySched />
          <section className="card">
            <div className="card-head"><h2>{m}월 안내</h2><span className="sub">{monthEvs.length}건</span></div>
            {monthEvs.length ? <ul className="evs">{monthEvs.map((e, i) => <EvRow key={i} e={e} showDate />)}</ul> : <p className="empty">이달 일정이 없어요.</p>}
          </section>
          <section className="card bm-mini">
            <div className="card-head"><h2>북마크 {Object.keys(P.bm).length}</h2><button className="btn" data-act="bm-open" onClick={openBm}>북마크 열기</button></div>
            <p className="why">글의 ☆ 를 누르면 달력에 ★ 로 찍혀요. 목록과 휴대폰 캘린더 내보내기는 북마크 창에 있어요.</p>
          </section>
        </div>
      </div>
      <Footer />
    </>
  );
}

// 내 일정 (기능 세션 mysched.js: 이 브라우저에만, .ics 로 캘린더와 주고받기, 일정 하나는 구글 캘린더로)
function MySched() {
  const { L, P, update } = useApp();
  const [f, setF] = useState({ title: "", date: L.T, time: "", place: "" });
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const bad = checkMine({ ...f, time: f.time || null });
  const up = mineBetween(P, L.T, "9999-12-31").slice(0, 8);
  const add = () => { if (bad) return; update((p) => { p.mine = addMine(p, { ...f, time: f.time || null, place: f.place || null }).mine; }); setF({ title: "", date: f.date, time: "", place: "" }); setOpen(false); setMsg("넣었어요"); };
  const onFile = (e) => { const file = e.target.files && e.target.files[0]; if (!file) return; file.text().then((t) => { let added = 0; update((p) => { const r = importMine(p, parseIcs(t, L.T)); p.mine = r.P.mine; added = r.added; }); setMsg(`.ics 에서 일정을 들여왔어요`); }); e.target.value = ""; };
  return (
    <section className="card my-sched">
      <div className="card-head"><h2>내 일정 <span className="sub">{(P.mine || []).length}</span></h2>{!open && <button className="btn" data-act="mine-open" onClick={() => { setOpen(true); setMsg(""); }}>+ 넣기</button>}</div>
      {open && (
        <div className="ms-form">
          <input type="text" id="mine-title" placeholder="무엇 (예: 팀플 회의)" value={f.title} onChange={(e) => set("title", e.target.value)} />
          <span className="ms-row"><input type="date" id="mine-date" value={f.date} onChange={(e) => set("date", e.target.value)} aria-label="날짜" /><input type="time" id="mine-time" value={f.time} onChange={(e) => set("time", e.target.value)} aria-label="시간 (선택)" /></span>
          <input type="text" id="mine-place" placeholder="어디 (선택)" value={f.place} onChange={(e) => set("place", e.target.value)} />
          <span className="ms-acts"><button className="btn" onClick={() => setOpen(false)}>닫기</button><button className="btn primary" data-act="mine-add" disabled={!!bad} onClick={add}>넣기</button></span>
          {bad && f.title && <p className="hint">{bad}</p>}
        </div>
      )}
      {up.length > 0 ? (
        <ul className="ms-list-my">{up.map((e) => (
          <li key={e.id}><span className="msd">{md(e.date)}{e.time ? " " + e.time : ""}</span><span className="mst">{e.title}{e.place ? <small> · {e.place}</small> : null}</span>
            <a href={googleCalUrl(e)} target="_blank" rel="noopener" title="구글 캘린더에 넣기" aria-label={e.title + " 구글 캘린더에 넣기"}>G</a>
            <button className="x" aria-label={e.title + " 지우기"} onClick={() => update((p) => { p.mine = removeMine(p, e.id).mine; })}>×</button></li>
        ))}</ul>
      ) : !open && <p className="why">팀플·약속처럼 학교 일정에 없는 것을 넣으면 달력에 같이 떠요.</p>}
      <p className="ms-io">
        <button className="btn link inline" disabled={!(P.mine || []).length} onClick={() => downloadIcs(P.mine)}>.ics 로 내보내기</button> ·
        <button className="btn link inline" onClick={() => fileRef.current && fileRef.current.click()}>.ics 들여오기</button>
        <input ref={fileRef} type="file" accept=".ics,text/calendar" hidden onChange={onFile} />
      </p>
      {msg && <p className="hint" role="status">{msg}</p>}
    </section>
  );
}

// 분류 화면 머리 (h, F3·F19): 제목(= 탭 이름) → 무엇을 모은 곳인지 한 줄. 모든 화면이 같은 자리에 (책 Box 12.3, 7.5.3)
export function PageHead({ title, desc }) {
  return <div className="page-head"><h2>{title}</h2>{desc && <p className="page-desc">{desc}</p>}</div>;
}

// 거르기 줄 (F6): 그때그때 누르는 필터만 여기에. 한 번 정해 두는 '내 조건'은 위 회색 상자(CondLine)에 따로.
// 칩마다 건수(책 14.4 질의 미리보기). 화면을 옮기면 비워진다.
function FilterBar({ items, modes, kinds }) {
  const { L, ui, setUi } = useApp();
  const due = items.filter((it) => it.deadline && it.deadline >= L.T).length;
  const fresh = items.filter((it) => L.isNew(it)).length;
  const tog = (on, k, label, n, act) => <button className={"chip tog" + (on ? " on" : "")} aria-pressed={on} data-f={k} onClick={act}><span className="tk" aria-hidden="true">{on ? "✓" : "+"}</span>{label}<span className="n">{n}</span></button>;
  const toggles = (due > 0 || fresh > 0) ? <span className="fb-tog" role="group" aria-label="거르기">
    {due > 0 && tog(ui.secOpen, "open", "마감 남은 것만", due, () => setUi({ secOpen: !ui.secOpen }))}
    {fresh > 0 && tog(ui.secNew, "new", "새 글만", fresh, () => setUi({ secNew: !ui.secNew }))}
  </span> : null;
  return (
    <div className="filter-bar" role="search">
      <input type="search" id="sec-q" className="sec-q" placeholder="이 분류에서 찾기" aria-label="이 분류에서 찾기" value={ui.secQ} autoComplete="off" enterKeyHint="search"
        onChange={(e) => setUi({ secQ: e.target.value })} />
      {/* 12/3: 장학은 위에 내 조건·찾기·보기·거르기 네 줄이었다 → '보기'와 '거르기'(둘 다 그때그때 누르는 필터)를 한 줄로 */}
      {modes && <div className="fb-row"><span className="fb-k">보기</span>{modes}{toggles && <span className="fb-sep" aria-hidden="true" />}{toggles}</div>}
      {kinds && <div className="fb-row fb-kinds"><span className="fb-k">종류</span>{kinds}</div>}
      {!modes && toggles && <div className="fb-row"><span className="fb-k">거르기</span>{toggles}</div>}
    </div>
  );
}

// 장학 목록: 내 해당 → 조건 확인 필요 → (전체일 때) 해당 안 됨. 묶음 안 순서는 그대로 (책 7.5.2 분할 메뉴, F18)
function ScholList({ items }) {
  const { L, P, ui } = useApp();
  const shown = L.secActive(ui) ? items.filter(L.secFilter(ui)) : items;
  const g = { yes: [], unk: [], no: [] };
  for (const it of shown) { const st = L.elig(it).state; (st === "yes" ? g.yes : st === "no" ? g.no : g.unk).push(it); }
  const grp = (k, title, sub, arr) => arr.length > 0 && (
    <div key={k} className="grp">
      <h3 className="grp-h">{title} <span className="n">{arr.length}</span>{sub && <small>{sub}</small>}</h3>
      <ul className="items">{L.pinBm(arr).map((it) => <ItemRow key={it.id} it={it} catId="scholar" noElig />)}</ul>
    </div>
  );
  if (!shown.length) return L.secActive(ui) ? <NoMatch /> : <p className="empty">지금 보여 줄 장학 글이 없어요.</p>;
  const unkSub = hasMyCond(P.me) ? "✓ 내 조건과 맞음 · ? 내 정보가 없어 아직 모름. 조건을 더 넣으면 ?가 줄어요" : "내 조건을 넣으면 글마다 맞는지 맞춰 봐요";
  return <>{grp("yes", "내 해당", "조건이 다 맞아요", g.yes)}{grp("unk", "조건 확인 필요", unkSub, g.unk)}{grp("no", "해당 안 됨", "내 조건과 안 맞아요", g.no)}</>;
}

export function ListView({ id }) {
  const { D, L, P, update, ui } = useApp();
  if (id === "dept") {
    const items = L.deptItems();
    return (<><Header /><Catbar current="c-dept" />
      <PageHead title="내 학과" desc={(deptBoardsName(L, D) || "고른 학과") + " 글을 졸업·장학·취업 같은 종류로 나눠 모았어요"} />
      <FilterBar items={items} />
      <div className="list-card"><DeptBlock limit={999} full /></div><Footer /></>);
  }
  let title, desc, items, body, cat = null, top = null, modes = null;
  if (id === "kw") { title = "내 키워드"; desc = P.kwIn.join(", ") + " 이(가) 제목에 든 글"; items = L.kwItems(); }
  else {
    cat = L.catById(id); if (!cat) { location.hash = "home"; return null; }
    title = cat.label; desc = cat.desc; items = L.catItems(cat);
  }
  if (id === "scholar") {
    // 홈 '내게 맞는 장학금' 칸과 같은 묶음 (장학 분류 글 + 소득·평점 조건이 있는 글, 마감 지난 글 뺌) → 두 곳의 숫자가 같다
    const all = L.scholItems(true);
    const n = { yes: 0, fit: 0, all: all.length };
    for (const it of all) { const st = L.elig(it).state; if (st === "yes") n.yes++; if (st !== "no") n.fit++; }
    const mode = P.scholMode || "fit";
    // 12/3: 처음 고른 것(내 해당 + 조건 확인)을 맨 앞에. 0건인 '내 해당만'은 지우지 않고 흐리게 (책 P34)
    modes = <span className="seg view-seg" role="group" aria-label="보기">{[["fit", "내 해당 + 조건 확인", n.fit], ["yes", "내 해당만", n.yes], ["all", "전체", n.all]].map(([k, l, c]) => (
      <button key={k} className={mode === k ? "on" : ""} aria-pressed={mode === k} data-schol-mode={k} disabled={!c && mode !== k} onClick={() => update((p) => { p.scholMode = k; })}>{l}<span className="n">{c}</span></button>))}</span>;
    items = all.filter(scholPick(L, P));
    top = <CondLine />;
    body = <><ScholList items={items} />{mode !== "all" && n.all > n.fit && <p className="hint list-hint">내 조건과 안 맞는 {n.all - n.fit}건은 ‘전체’에서 보여요.</p>}</>;
  } else body = <CatBlock cat={cat} items={items} limit={999} catId={id} full noChips />;
  // 분류 종류 칩도 '보기'처럼 목록 상자 밖 거르기 줄에 (12/2 밤: 장학은 밖, 프로그램은 상자 안이라 자리가 달랐다)
  const kinds = cat && cat.chips ? <CatChips cat={cat} items={L.secActive(ui) ? items.filter(L.secFilter(ui)) : items} /> : null;
  return (
    <>
      <Header /><Catbar current={"c-" + id} />
      <PageHead title={title} desc={desc} />
      {top}
      <FilterBar items={items} modes={modes} kinds={kinds} />
      <div className="list-card">{body}</div>
      <PortalLinks catId={id} />
      <Footer />
    </>
  );
}

export function MealView() {
  return (
    <>
      <Header /><Catbar current="c-meal" />
      <PageHead title="학식" desc="아라·사라캠퍼스 식당 식단. 아래에서 날짜를 넘겨 봐요" />
      <MealPage />
      <p className="hint" style={{ margin: "12px 4px 0" }}>식당을 누르면 홈의 ‘오늘 학식’ 칸에도 그 식당이 떠요. 끼니는 지금 시간에 맞는 것을 먼저 보여 줘요 (10시 전 아침 · 15시 전 점심 · 15시부터 저녁).</p>
      <Footer />
    </>
  );
}

// 제목·게시판·작성 부서에서 찾는다. 띄어 쓴 낱말이 모두 들어간 글만. 숨긴 정보원·뺄 키워드도 무시하고 전부 찾는다
export function SearchView() {
  const { D, ui, setUi } = useApp();
  const q = ui.searchQ;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (txt) => words.every((w) => txt.toLowerCase().includes(w));
  let body = <p className="hint">제목, 게시판 이름, 작성 부서에서 찾아요. 예: 근로장학, 교환학생, 계절수업</p>;
  if (words.length) {
    const items = D.items.filter((it) => hit([it.title, it.source_name, it.dept || "", it.category || ""].join(" ")))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 100);
    const acad = D.academic.events.filter((e) => hit(e.title + " 학사일정")).slice(0, 20);
    body = (
      <>
        <p className="hint">{items.length}건{items.length === 100 ? " 넘게 (최근 100건만)" : ""}{acad.length ? ` · 학사일정 ${acad.length}건` : ""}</p>
        {acad.length > 0 && <ul className="items">{acad.map((e, i) => <AcadRow key={i} e={e} />)}</ul>}
        {items.length ? <ul className="items">{items.map((it) => <ItemRow key={it.id} it={it} catId="search" />)}</ul> : <p className="empty">찾는 글이 없어요. 낱말을 줄이거나 바꿔 보세요.</p>}
      </>
    );
  }
  return (
    <>
      <Header /><Catbar current="search" />
      <PageHead title="검색" desc="모은 글 전부와 학사일정에서 찾아요 (숨긴 글 포함)" />
      <div className="list-card">
        <input type="search" id="search-q" className="search-q" placeholder="찾을 낱말 (예: 근로장학)" value={q} autoComplete="off" enterKeyHint="search" autoFocus
          onChange={(e) => setUi({ searchQ: e.target.value })} />
        {body}
      </div>
      <Footer />
    </>
  );
}
