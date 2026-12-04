// 12/4 c2 판 다시 짬 (사용자: 레퍼런스 "어떤 서비스라도 가능해요" 처럼 파란 바탕 + 흰 칸, 그림은 색 여러 개.
// "위에 홈 공지 장학 일정 이런 바도 없고 … 공지는 그 안에서도 큰 버튼들 … 공지들 정보도 훨씬 간결히 … 눌러서 세부사항").
// 단계: 첫 화면(큰 칸 여섯) → 공지(큰 칸 여섯) → 학교(분류 칸) → 간결한 목록 → 상세 창. 세분화는 마지막 단계에서만.
// 책(Shneiderman): 메뉴 나무는 넓고 얕게 + 단계마다 6~15개 묶음(7.3, P11·P12), 큰 목표(Box 7.4),
// 어디 있는지·어떻게 돌아가는지 늘 보이게(황금률 '사용자가 주도', 뒤로 단추), 같은 꼴(황금률 1).
import { useMemo, useState, useEffect } from "react";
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
    <a className={"bt bt-" + t.k} href={t.href} data-tile={t.k} aria-label={t.label}>
      <span className="bt-l">{t.label}</span>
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
export function Home() {
  const { P } = useApp();
  const mine = homeFor(P, deviceKind());
  const byK = Object.fromEntries(HOME_TILES.map((t) => [t.k, t]));
  const tiles = mine ? (mine.order || HOME_TILES.map((t) => t.k)).filter((k) => byK[k] && !(mine.hidden || []).includes(k)).map((k) => byK[k]) : HOME_TILES;
  return (
    <BlueScreen title="제주대 모아보기" desc={<>공지·장학·학식을 한곳에서<br />필요한 것만 골라 보세요</>} tiles={tiles.length ? tiles : HOME_TILES} stagger edit>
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
