// 화면 테두리: 머리(제목·북마크·검색·설정), 분류 탭, 바닥
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "./ctx.js";
import { md, srcLabel } from "../lib/util.js";
import { shareSite } from "../lib/share.js";
import { APP_VERSION, GC_CODE } from "../lib/metrics.js";
import { Star, Search, Gear, Bell, Cap, Cal, Bowl, Menu, Key, HomeI } from "./icons.jsx";

const FEEDBACK_URL = ""; // 의견 받을 구글 폼 주소. 비어 있으면 "의견 보내기" 링크를 숨긴다

// 머리 (12/4 파란 디자인): 왼쪽 로고 · 가운데 내 맞춤 조건 요약 칩 + 수정 (넓은 화면만) · 오른쪽 포털·북마크·검색·설정
function CondChips() {
  const { P, L } = useApp();
  const b = L.myBoards();
  const me = P.me || {};
  const chips = [
    b.length ? (b[0].college && b[0].college !== b[0].label ? b[0].college : b[0].label) + (b.length > 1 ? ` 외 ${b.length - 1}` : "") : "학과 없음",
    me.year != null ? (me.year >= 5 ? "5학년+" : me.year + "학년") : "학년 없음",
    P.kwIn && P.kwIn.length ? P.kwIn[0] + (P.kwIn.length > 1 ? ` 외 ${P.kwIn.length - 1}` : "") : `관심 분류 ${(P.cats || []).length}`,
  ];
  return (
    <a className="cond-chips" href="#setup" aria-label={"내 맞춤 조건: " + chips.join(", ") + ". 수정하기"}>
      {chips.map((c, i) => <span key={i} className="cc">{c}</span>)}
      <span className="cc-edit">수정</span>
    </a>
  );
}

export function Header({ title }) {
  const { D, P, openBm } = useApp();
  const g = D.meta.generated_at;
  const n = Object.keys(P.bm || {}).length;
  return (
    <header className="top">
      <a className="brand" href="#home" aria-label="제주대 모아보기 홈으로">
        <span className="logo-mark" aria-hidden="true"><Cap /></span>
        <span className="brand-tt"><h1>{title || "제주대 모아보기"}</h1><small>마지막 갱신 <span className="mono">{md(g)} {g.slice(11, 16)}</span></small></span>
      </a>
      <CondChips />
      <div className="top-btns">
        {/* 12/3 친구 피드백 "학교 포털 로그인 링크를 눈에 잘 보이는 곳에" */}
        <a className="icon-btn portal" href="https://portal.jejunu.ac.kr/" target="_blank" rel="noopener" data-act="portal" title="제주대 포털 (새 창)"><Key /><span>포털<span className="lbl-sm"> 로그인</span></span></a>
        <button className="icon-btn bm-btn" data-act="bm-open" aria-haspopup="dialog" aria-label={`북마크 ${n}개`} onClick={openBm}>
          <Star on={n > 0} /><span className="lbl-sm">북마크</span> <span className="num">{n}</span>
        </button>
        <a className="icon-btn sq" href="#search" aria-label="검색" title="검색"><Search /></a>
        <a className="icon-btn sq" href="#setup" aria-label="설정" title="설정"><Gear /></a>
      </div>
      <TabNav />
    </header>
  );
}

// 12/3 (친구 피드백: 탭 칩 15개가 다섯 줄로 쌓여 정신없음): 분류 탭 줄 대신
// 휴대폰은 화면 아래 고정 탭 다섯 개(공지·장학·일정·학식·전체), PC 는 머리 아래 한 줄.
// 나머지 분류(국제교류·도서관 등)는 '전체'를 누르면 한 화면에 모아 보여 준다.
// 12/4 c2 판: 첫 화면이 큰 칸 여섯 개라 아래 탭 맨 앞은 홈. 학식·버스·단과대는 첫 화면 칸과 전체 메뉴에서
const MAIN = [["home", "홈", HomeI], ["notice", "공지", Bell], ["c-scholar", "장학", Cap], ["schedule", "일정", Cal]];
// 화면마다 Catbar 를 부르던 자리는 그대로 두고(아무것도 안 그림), 메뉴는 머리(Header)가 한 번만 그린다
export const Catbar = () => null;
export function TabNav() {
  const current = (location.hash || "#home").slice(1) || "home";
  const { D, P } = useApp();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open]);
  if (current === "setup" || current === "dept") return null;   // 설정·학과 고르기는 아래 '저장' 줄이 있어서 메뉴를 감춘다
  const inMain = MAIN.some(([h]) => h === current);
  const more = [["timetable", "시간표"], ["c-meal", "학식"], ["bus", "버스"], ["college", "단과대"], ["c-dept", "내 학과"]];
  if (P.kwIn.length) more.push(["c-kw", "내 키워드"]);
  D.cfg.categories.forEach((c) => { if (c.id !== "scholar") more.push(["c-" + c.id, c.label]); });
  return (
    <>
      <nav className="tabnav" aria-label="메뉴">
        {MAIN.map(([h, l, Ic]) => (
          <a key={h} href={"#" + h} className="tn" aria-current={h === current ? "page" : undefined}><Ic /><span>{l}</span></a>
        ))}
        <button className="tn" aria-expanded={open} aria-current={!inMain && current !== "search" ? "page" : undefined} onClick={() => setOpen(true)}><Menu /><span>전체</span></button>
      </nav>
      {open && createPortal(
        <div className="menu-scrim" onClick={() => setOpen(false)}>
          <div className="menu-sheet" role="dialog" aria-modal="true" aria-label="전체 메뉴" onClick={(e) => e.stopPropagation()}>
            <div className="ms-head"><b>전체 메뉴</b><button className="x" aria-label="닫기" onClick={() => setOpen(false)}>×</button></div>
            <ul className="ms-list">
              {more.map(([h, l]) => (
                <li key={h}><a href={"#" + h} aria-current={h === current ? "page" : undefined} onClick={() => setOpen(false)}>{l}</a></li>
              ))}
            </ul>
            <a className="ms-set" href="#setup" onClick={() => setOpen(false)}><Gear /> 설정 <small>학과·나의 조건·볼 분류</small></a>
          </div>
        </div>, document.body
      )}
    </>
  );
}

// 학교 공지가 멈췄을 때 눈에 띄게 (12/1). 학교 사이트 수집은 PC 가 해서, PC 가 꺼지면 학교 공지만 멈추고
// 전체 갱신 시각(학교 밖 정보원)은 계속 바뀔 수 있다. 그래서 학교 쪽 정보원의 마지막 성공 시각으로 본다
const SCHOOL = ["jnu", "dormitory", "intl", "clip", "dept"];
export function StaleNote() {
  const { D } = useApp();
  const src = (D.meta && D.meta.sources) || {};
  const last = SCHOOL.map((k) => src[k] && src[k].updated).filter(Boolean).sort().pop() || D.meta.generated_at;
  const h = (Date.now() - new Date(last).getTime()) / 3600000;
  if (!(h > 12)) return null;
  const ago = h >= 48 ? Math.floor(h / 24) + "일" : Math.floor(h) + "시간";
  return <p className="stale-note" role="alert"><b>학교 공지를 {ago}째 못 가져왔어요</b> ({md(last)} {last.slice(11, 16)} 뒤 글은 아직 없어요) · <a href="https://www.jejunu.ac.kr/" target="_blank" rel="noopener">학교 홈페이지</a></p>;
}


export function Footer() {
  const { D, P, openBm } = useApp();
  const [shareMsg, setShareMsg] = useState("");
  const openSubs = () => { openBm(); setTimeout(() => { const el = document.getElementById("subs"); if (el) el.scrollIntoView({ block: "start" }); }, 60); };
  const at = (iso) => (iso ? `${md(iso)} ${iso.slice(11, 16)}` : "아직 없음");
  return (
    <footer className="foot">
      {/* 12/3: 해요체로 통일. 정보원별 갱신·판·셈 안내는 쓰는 데 필요 없어서(책 P7) '이 사이트에 대해'에 접어 둔다 */}
      <span>제주대학교 공식 서비스가 아니에요. 학교 게시판의 글 제목과 날짜만 모으고, 내용은 원문 게시판에서 봐요. 마감은 원문에서 꼭 확인하세요.</span>
      <span className="sub-links">구독(캘린더·RSS): <button className="btn link inline" onClick={openSubs}>북마크 창에서 받기</button></span>
      <span className="sub-links"><button className="btn link inline" data-act="share-foot" onClick={() => shareSite(D, P, setShareMsg)}>공유하기</button>{shareMsg && <> · {shareMsg}</>}</span>
      <details className="foot-about">
        <summary>이 사이트에 대해</summary>
        <span className="src">정보원별 갱신: {Object.values(D.meta.sources).map((s) => `${srcLabel(s.name)} ${at(s.updated)}`).join(" · ")}</span>
        <span className="src">판 {APP_VERSION}{GC_CODE ? " · 더 낫게 고치려고 버튼을 누른 횟수만 세요. 쿠키·이름·학번·학과는 쓰지 않아요" : ""}</span>
      </details>
      {FEEDBACK_URL && <a className="feedback" href={FEEDBACK_URL} target="_blank" rel="noopener">의견 보내기</a>}
    </footer>
  );
}

export const Back = ({ children }) => <div className="view-head"><a className="back" href="#home">← 홈</a>{children}</div>;
