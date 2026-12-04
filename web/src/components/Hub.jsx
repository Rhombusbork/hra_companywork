// 12/4 c2 판 다시 짬 (사용자: 레퍼런스 "어떤 서비스라도 가능해요" 처럼 파란 바탕 + 흰 칸, 그림은 색 여러 개.
// "위에 홈 공지 장학 일정 이런 바도 없고 … 공지는 그 안에서도 큰 버튼들 … 공지들 정보도 훨씬 간결히 … 눌러서 세부사항").
// 단계: 첫 화면(큰 칸 여섯) → 공지(큰 칸 여섯) → 학교(분류 칸) → 간결한 목록 → 상세 창. 세분화는 마지막 단계에서만.
// 책(Shneiderman): 메뉴 나무는 넓고 얕게 + 단계마다 6~15개 묶음(7.3, P11·P12), 큰 목표(Box 7.4),
// 어디 있는지·어떻게 돌아가는지 늘 보이게(황금률 '사용자가 주도', 뒤로 단추), 같은 꼴(황금률 1).
import { useMemo, useState, useEffect, useRef } from "react";
import { useApp } from "./ctx.js";
import { Art } from "./Art.jsx";
import { StaleNote, Footer, TopRow } from "./Chrome.jsx";
import { useFeed, KeepStrip, KIND, SCHOOL_SRC, viewFilter } from "./Home.jsx";
import { diffDays, md, cleanTitle } from "../lib/util.js";
import { homeFor, deviceKind } from "../lib/device.js";
import { libraryLinks } from "../lib/colleges.js";

// 큰 칸 하나: 흰 네모, 이름은 왼쪽 위, 그림은 오른쪽 아래 (레퍼런스 1)
function Tile({ t }) {
  return (
    <a className={"bt bt-" + t.k + (t.open ? " open" : "")} href={t.href} data-tile={t.k} aria-label={t.label + (t.open ? " (펼침, 누르면 접힘)" : "")} aria-expanded={t.fold ? !!t.open : undefined}>
      <span className="bt-l">{t.label}{t.fold && <span className="bt-car" aria-hidden="true">{t.open ? "▴" : "▾"}</span>}</span>
      <span className="bt-a"><Art k={t.art || t.k} /></span>
    </a>
  );
}

// 파란 화면 틀: 가운데 큰 흰 제목 + 연한 설명 + 칸들
function BlueScreen({ title, desc, back, tiles, stagger, edit, children }) {
  const half = Math.ceil(tiles.length / 2);   // 위 줄 앞 절반, 아래 줄 뒤 절반 (공지·장학·일정 / 학식·버스·단과대)
  const rows = stagger ? [tiles.slice(0, half), tiles.slice(half)] : null;
  return (
    <div className="blue-screen">
      <TopRow back={back} edit={edit} />
      <header className="bs-head">
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </header>
      {stagger ? (
        // 두 줄 엇갈림. 휴대폰은 옆으로 넘기고 양 끝은 흐리게, 넓은 화면은 한눈에
        <nav className="bs-rows" aria-label={title + " 메뉴"}>
          <div className="bs-track">
            {rows.map((row, ri) => <div key={ri} className={"bs-row r" + ri}>{row.map((t) => <Tile key={t.k} t={t} />)}</div>)}
          </div>
        </nav>
      ) : (
        <nav className={"bs-grid" + (tiles.length > 6 ? " many" : "")} aria-label={title + " 메뉴"}>{tiles.map((t) => <Tile key={t.k} t={t} />)}</nav>
      )}
      {children}
    </div>
  );
}

// ---------- 첫 화면 ----------
export const HOME_TILES = [
  { k: "notice", href: "#notice", label: "공지" },
  { k: "scholar", href: "#c-scholar", label: "장학" },
  { k: "schedule", href: "#schedule", label: "일정" },
  { k: "meal", href: "#c-meal", label: "학식" },
  { k: "bus", href: "#bus", label: "버스" },
  { k: "college", href: "#college", label: "단과대" },
];
// 첫 화면: 이 기기(휴대폰/PC)에 맞춘 칸 순서·숨김이 있으면 그대로 (기능 세션 device.js, ✎ 로 바꿈)
export function Home({ path = "home" }) {
  const { P } = useApp();
  const open = path !== "home" && path !== "";
  const mine = homeFor(P, deviceKind());
  const byK = Object.fromEntries(HOME_TILES.map((t) => [t.k, t]));
  const base = mine ? (mine.order || HOME_TILES.map((t) => t.k)).filter((k) => byK[k] && !(mine.hidden || []).includes(k)).map((k) => byK[k]) : HOME_TILES;
  // 12/4 d 판: '공지'는 화면을 넘기지 않고 아래로 펼친다. 펼쳐져 있으면 다시 눌러 접음
  const tiles = base.map((t) => (t.k === "notice" ? { ...t, fold: true, open, href: open ? "#home" : "#notice" } : t));
  return (
    <BlueScreen title="제주대 모아보기" desc={<>공지·장학·학식을 한곳에서<br />필요한 것만 골라 보세요</>} tiles={tiles.length ? tiles : HOME_TILES} stagger edit>
      {open && <NoticeFold path={path} />}
      <p className="bs-note">제주대학교 공식 서비스가 아니에요 · 마감은 원문에서 꼭 확인하세요</p>
    </BlueScreen>
  );
}

// ---------- 공지 ----------
const NOTICE_TILES = [
  { k: "school", href: "#n/school", label: "학교" },
  { k: "dept", href: "#n/dept", label: "내 학과" },
  { k: "jeju", href: "#n/out", label: "제주·대외" },
  { k: "soon", href: "#n/soon", label: "마감 임박" },
  { k: "mine", href: "#n/mine", label: "내 맞춤" },
  { k: "bookmark", href: "#n/bm", label: "북마크" },
];
export function NoticeHub() {
  return (
    <BlueScreen title="공지" desc="어떤 공지를 볼까요?" back={{ href: "home", label: "처음" }} tiles={NOTICE_TILES}>
      <div className="bs-below">
        <StaleNote />
        <KeepStrip />
      </div>
    </BlueScreen>
  );
}

// 학교 공지 안: 분류 칸 (학교 게시판 글이 있는 분류만). 장학은 첫 화면 '장학'으로 따로 있어 뺀다
const CAT_ART = { haksa: "haksa", dorm: "dorm", intl: "intl", program: "program", career: "career", youth: "youth", edu: "edu", contest: "contest", library: "library", general: "general", staff: "staff" };
function useSchoolCats() {
  const { D, L } = useApp();
  return useMemo(() => {
    const school = D.items.filter((it) => SCHOOL_SRC.includes(it.source) && L.visible(it));
    return D.cfg.categories.filter((c) => c.id !== "scholar" && school.some((it) => L.inCat(c, it)))
      .map((c) => ({ k: "c-" + c.id, art: CAT_ART[c.id] || "all", href: "#n/school/" + c.id, label: c.label }));
  }, [D, L]);
}
export function SchoolHub() {
  const cats = useSchoolCats();
  const tiles = [{ k: "all", art: "all", href: "#n/school/all", label: "학교 전체" }, ...cats];
  return <BlueScreen title="학교 공지" desc="분류를 고르면 그 공지만 보여 줘요" back={{ href: "notice", label: "공지" }} tiles={tiles} />;
}

// ---------- 마지막 단계: 간결한 목록 (D-day·날짜 · 제목 · 어디 글). 누르면 상세 창 ----------
const PAGE = 30;
function useLeaf(key) {
  const { D, P, L } = useApp();
  const feed = useFeed();
  return useMemo(() => {
    const byDue = (a, b) => a.deadline.localeCompare(b.deadline);
    if (key === "dept") return { title: "내 학과", items: feed.dept, back: "notice", empty: P.depts.length ? "내 학과 게시판에 최근 글이 없어요." : "학과를 넣으면 학과 게시판 글이 여기에 모여요." };
    if (key === "out") return { title: "제주·대외", items: feed.out, back: "notice" };
    if (key === "soon") return { title: "마감 임박", desc: "7일 안에 마감되는 글, 가까운 순", items: feed.all.filter(viewFilter(L, "soon")).sort(byDue), back: "notice", empty: "7일 안에 마감되는 글이 없어요." };
    if (key === "mine") return { title: "내 맞춤", desc: "내 학과 글과 내 조건에 맞는 글", items: feed.all.filter(viewFilter(L, "mine")), back: "notice", empty: P.depts.length ? "조건이 맞는 글이 아직 없어요." : "학과·조건을 넣으면 여기에 모여요." };
    if (key === "bm") {
      const items = Object.keys(P.bm || {}).map((id) => L.findItem(id)).filter(Boolean);
      return { title: "북마크", desc: "상세 창에서 ☆ 를 누르면 여기에 모여요", items, back: "notice", empty: "아직 북마크한 글이 없어요." };
    }
    if (key.startsWith("school/")) {
      const id = key.slice(7);
      if (id === "all") return { title: "학교 전체", items: feed.school, back: "n/school" };
      const cat = L.catById(id);
      if (!cat) return null;
      return { title: cat.label, items: feed.school.filter((it) => L.inCat(cat, it)), back: "n/school" };
    }
    return null;
  }, [key, feed, D, P, L]);
}

function Row({ it }) {
  const { L, openItem } = useApp();
  const d = it.deadline ? diffDays(it.deadline, L.TODAY) : null;
  const over = it._closed || (d != null && d < 0);
  const when = d != null && !over
    ? <span className={"nr-when due" + (d <= 7 ? " hot" : "")}><b>{d === 0 ? "오늘" : "D-" + d}</b><small>마감</small></span>
    : <span className="nr-when"><b>{md(it.date)}</b><small>{over ? "마감" : "게시"}</small></span>;
  return (
    <li>
      <a className={"nr" + (over ? " over" : "")} href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}>
        {when}
        <span className="nr-body">
          <span className="nr-t">{cleanTitle(it.title)}</span>
          <span className="nr-s">{it._kind ? KIND[it._kind] + " · " : ""}{L.srcOf(it)}</span>
        </span>
        <span className="nr-go" aria-hidden="true">›</span>
      </a>
    </li>
  );
}

export function NoticeList({ k }) {
  const leaf = useLeaf(k);
  const [n, setN] = useState(PAGE);
  useEffect(() => setN(PAGE), [k]);
  if (!leaf) { location.hash = "notice"; return null; }
  const { title, desc, items, back, empty } = leaf;
  const backLabel = back === "n/school" ? "학교 공지" : "공지";
  return (
    <div className="leaf">
      <TopRow back={{ href: back, label: backLabel }} light />
      <header className="leaf-head">
        <h1>{title} <span className="n">{items.length}</span></h1>
        {desc && <p>{desc}</p>}
      </header>
      <StaleNote />
      {k === "school/library" && (
        // 도서관: 이 기기에 맞는 앱·홈페이지 먼저 (기능 세션 colleges.js libraryLinks). 모바일 이용증·좌석 발권은 앱에서
        <section className="lib-card">
          <p><b>도서관 앱</b> 모바일 이용증·열람실 좌석 발권은 앱에서 해요</p>
          <span className="lib-btns">{libraryLinks().map((l, i) => <a key={l.url} className={"btn" + (i === 0 ? " primary" : "")} href={l.url} target="_blank" rel="noopener">{l.label}</a>)}</span>
        </section>
      )}
      {items.length ? (
        <ul className="nl">{items.slice(0, n).map((it) => <Row key={it.id} it={it} />)}</ul>
      ) : <p className="empty">{empty || "아직 올라온 글이 없어요."}</p>}
      {items.length > n && <button className="btn more-btn" data-act="leaf-more" onClick={() => setN((x) => x + PAGE)}>{Math.min(PAGE, items.length - n)}건 더 보기</button>}
      <Footer />
    </div>
  );
}


// ======================================================================
// 12/4 d 판: 공지를 '펼치는 판'으로 (사용자·조원·디자이너 친구: "연결감이 부족", "depth 가늠이 안 됨",
// "공지를 누르고 학교를 누르고 학교 전체를 누르고 이 사이에 흐름을 시각적으로", "접고 펼 수 있는 걸로", "왼쪽 탭은 없는 게").
// 화면을 넘기지 않는다: 첫 화면 칸 아래로 흰 판이 펼쳐지고, 그 안에서 한 단계씩 더 펼친다. 맨 위 경로(공지 › 학교 › 학사)로
// 지금 깊이를 늘 보여 주고, 경로를 누르면 거기까지 접힌다. 주소(#notice → #n/school → #n/school/haksa)가 단계를 기억해서
// 휴대폰 뒤로 단추가 한 단계씩 접는다. 책: 지금 어디인지·어떻게 돌아가는지 늘 보이게(황금률 '사용자가 주도'·'닫힘'), 메뉴 나무 위치 표시(7.3).
// 분류: 글이 확실히 적은 것만 '기타'로 (12/4 데이터: 공모전·대외활동 5, 교직원 3, 온라인 교육 1, 생활관 2(기숙사 안 켠 사람)).
//   학사는 글이 6건이지만 열람 2위·모두에게 중요해서 남김. 비슷하게 많은 것은 그대로 둔다.
const KEEP = ["haksa", "general", "intl", "program", "career", "library"];
const FOLD_TILES = [
  { k: "school", label: "학교" }, { k: "dept", label: "내 학과" }, { k: "jeju", label: "제주·대외", key: "out" },
  { k: "soon", label: "마감 임박" }, { k: "mine", label: "내 맞춤" }, { k: "bookmark", label: "북마크", key: "bm" },
];
const keyOf = (t) => t.key || t.k;
const LABEL1 = Object.fromEntries(FOLD_TILES.map((t) => [keyOf(t), t.label]));

function useSchoolGroups() {
  const { D, P, L } = useApp();
  const feed = useFeed();
  return useMemo(() => {
    const keep = P.dorm ? KEEP.concat("dorm") : KEEP;
    const cats = D.cfg.categories.filter((c) => c.id !== "scholar");
    const has = (c) => feed.school.some((it) => L.inCat(c, it));
    const main = keep.map((id) => cats.find((c) => c.id === id)).filter((c) => c && has(c));
    const etcCats = cats.filter((c) => !keep.includes(c.id) && has(c));
    const groups = [{ id: "all", label: "학교 전체", items: feed.school }]
      .concat(main.map((c) => ({ id: c.id, label: c.label, items: feed.school.filter((it) => L.inCat(c, it)) })));
    // 기타 = 글이 확실히 적은 분류 + 어느 분류에도 들지 않은 학교 글. 장학 글은 첫 화면 '장학' 칸이 따로 있어 뺀다
    const sch = D.cfg.categories.find((c) => c.id === "scholar");
    const none = (it) => !main.some((c) => L.inCat(c, it)) && !(sch && L.inCat(sch, it));
    const etcItems = feed.school.filter((it) => none(it) && (etcCats.some((c) => L.inCat(c, it)) || !cats.some((c) => L.inCat(c, it))));
    if (etcItems.length) groups.push({ id: "etc", label: "기타", sub: etcCats.map((c) => c.label).concat("분류 없는 글").join(" · "), items: etcItems });
    return groups;
  }, [D, P, L, feed]);
}

function FoldList({ items, empty, lib, note }) {
  const [n, setN] = useState(10);
  return (
    <div className="fold-list">
      {note && <p className="fold-note">{note}</p>}
      {lib && (
        <section className="lib-card">
          <p><b>도서관 앱</b> 모바일 이용증·열람실 좌석 발권은 앱에서 해요</p>
          <span className="lib-btns">{libraryLinks().map((l, i) => <a key={l.url} className={"btn" + (i === 0 ? " primary" : "")} href={l.url} target="_blank" rel="noopener">{l.label}</a>)}</span>
        </section>
      )}
      {items.length ? <ul className="nl">{items.slice(0, n).map((it) => <Row key={it.id} it={it} />)}</ul> : <p className="empty">{empty || "아직 올라온 글이 없어요."}</p>}
      {items.length > n && <button className="btn more-btn" data-act="fold-more" onClick={() => setN((x) => x + 20)}>{Math.min(20, items.length - n)}건 더 보기 <small>({n}/{items.length})</small></button>}
    </div>
  );
}

function NoticeFold({ path }) {
  const { P, L } = useApp();
  const feed = useFeed();
  const groups = useSchoolGroups();
  const parts = path === "notice" ? [] : path.slice(2).split("/");   // n/school/haksa → ["school","haksa"]
  const lv1 = parts[0] || null, lv2 = lv1 === "school" ? parts[1] || null : null;
  const ref = useRef(null);
  // 펼친 단계로 화면을 옮김 (App 이 주소가 바뀔 때 맨 위로 올리므로 그다음에)
  useEffect(() => {
    const el = ref.current && (ref.current.querySelector(".fold-list, .fold-sub") || ref.current);
    if (el) setTimeout(() => el.scrollIntoView({ block: lv1 ? "start" : "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 30);
  }, [path]);   // eslint-disable-line
  // 꼬리(▲)를 실제로 연 칸 바로 아래에: 첫 화면 '공지' 칸 → 판, 판 안 열린 칸 → 분류 줄. 휴대폰에서 칸 줄을 넘기면 따라감
  useEffect(() => {
    const place = () => {
      const f = ref.current; if (!f) return;
      const fr = f.getBoundingClientRect();
      const t = document.querySelector('.bs-rows [data-tile="notice"]');
      if (t) { const r = t.getBoundingClientRect(); f.style.setProperty("--nx", Math.max(24, Math.min(fr.width - 24, r.left + r.width / 2 - fr.left)) + "px"); }
      const sub = f.querySelector(".fold-sub"), o = f.querySelector(".fold-tiles .bt.open");
      if (sub && o) { const sr = sub.getBoundingClientRect(), r = o.getBoundingClientRect(); sub.style.setProperty("--sx", Math.max(20, Math.min(sr.width - 20, r.left + r.width / 2 - sr.left)) + "px"); }
    };
    place();
    const rows = document.querySelector(".bs-rows");
    window.addEventListener("resize", place); rows && rows.addEventListener("scroll", place, { passive: true });
    return () => { window.removeEventListener("resize", place); rows && rows.removeEventListener("scroll", place); };
  }, [path]);
  const crumbs = [["notice", "공지"]];
  if (lv1) crumbs.push(["n/" + lv1, LABEL1[lv1] || lv1]);
  const g = lv2 && groups.find((x) => x.id === lv2);
  if (g) crumbs.push(["n/school/" + g.id, g.label]);
  let list = null;
  const byDue = (a, b) => a.deadline.localeCompare(b.deadline);
  if (lv1 === "dept") list = { items: feed.dept, empty: P.depts.length ? "내 학과 게시판에 최근 글이 없어요." : "학과를 넣으면 학과 게시판 글이 여기에 모여요." };
  else if (lv1 === "out") list = { items: feed.out };
  else if (lv1 === "soon") list = { items: feed.all.filter(viewFilter(L, "soon")).sort(byDue), note: "7일 안에 마감되는 글, 가까운 순", empty: "7일 안에 마감되는 글이 없어요." };
  else if (lv1 === "mine") list = { items: feed.all.filter(viewFilter(L, "mine")), note: "내 학과 글과 내 조건에 맞는 글", empty: P.depts.length ? "조건이 맞는 글이 아직 없어요." : "학과·조건을 넣으면 여기에 모여요." };
  else if (lv1 === "bm") list = { items: Object.keys(P.bm || {}).map((id) => L.findItem(id)).filter(Boolean), note: "글 상세 창에서 ☆ 를 누르면 여기에 모여요", empty: "아직 북마크한 글이 없어요." };
  else if (g) list = { items: g.items, note: g.sub ? "글이 적은 분류를 모았어요: " + g.sub : null, lib: g.id === "library" };
  return (
    <section className="fold" ref={ref} aria-label="공지 펼침">
      <div className="fold-path">
        <nav aria-label="지금 위치">
          {crumbs.map(([h, l], i) => (
            <span key={h} className="fp">{i > 0 && <span className="fp-sep" aria-hidden="true">›</span>}
              {i === crumbs.length - 1 ? <b aria-current="location">{l}</b> : <a href={"#" + h}>{l}</a>}</span>
          ))}
        </nav>
        <a className="fold-x" href={"#" + (crumbs.length > 1 ? crumbs[crumbs.length - 2][0] : "home")} data-act="fold-up" aria-label="한 단계 접기">{crumbs.length > 1 ? "접기 ▴" : "닫기 ×"}</a>
      </div>
      <StaleNote />
      <div className="fold-tiles" role="group" aria-label="공지 종류">
        {FOLD_TILES.map((t) => {
          const on = lv1 === keyOf(t);
          return <Tile key={t.k} t={{ ...t, fold: true, open: on, href: on ? "#notice" : "#n/" + keyOf(t) }} />;
        })}
      </div>
      {lv1 === "school" && (
        <div className="fold-sub">
          <div className="fold-chips" role="group" aria-label="학교 공지 분류">
            {groups.map((x) => {
              const on = lv2 === x.id;
              return <a key={x.id} className={"chip" + (on ? " on" : "")} aria-current={on ? "true" : undefined} data-cat={x.id} href={on ? "#n/school" : "#n/school/" + x.id}>{x.label}<span className="n">{x.items.length}</span></a>;
            })}
          </div>
          {!g && <p className="fold-hint">분류를 고르면 바로 아래에 공지가 펼쳐져요</p>}
        </div>
      )}
      {list && <FoldList key={path} {...list} />}
      <KeepStrip />
    </section>
  );
}
