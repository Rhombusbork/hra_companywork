// 화면 테두리: 머리(제목·북마크·검색·설정), 분류 탭, 바닥
import { useEffect, useRef, useState } from "react";
import { useApp } from "./ctx.js";
import { md } from "../lib/util.js";
import { shareSite } from "../lib/share.js";
import { APP_VERSION, GC_CODE } from "../lib/metrics.js";
import { Star, Search, Gear } from "./icons.jsx";

const FEEDBACK_URL = ""; // 의견 받을 구글 폼 주소. 비어 있으면 "의견 보내기" 링크를 숨긴다

export function Header({ title, home }) {
  const { D, P, openBm } = useApp();
  const g = D.meta.generated_at;
  const n = Object.keys(P.bm || {}).length;
  return (
    <header className={"top" + (home ? " home-band" : "")}>
      <div className="brand"><h1>{title || "제주대 모아보기"}</h1><small>마지막 갱신 <span className="mono">{md(g)} {g.slice(11, 16)}</span></small></div>
      <div className="top-btns">
        <button className="icon-btn" data-act="bm-open" aria-haspopup="dialog" aria-label={`북마크 ${n}개`} onClick={openBm}>
          <Star on={false} /><span className="lbl-sm">북마크</span> <span className="num">{n}</span>
        </button>
        <a className="icon-btn sq" href="#search" aria-label="검색" title="검색"><Search /></a>
        <a className="icon-btn sq" href="#setup" aria-label="설정" title="설정"><Gear /></a>
      </div>
      {home && <MeChips />}
    </header>
  );
}

// 홈 머리의 내 조건 줄 (12/2 M1): 내 학과 · 학년 · 소득분위 · 평점. 누르면 설정. 아무것도 없으면 넣으라는 한 칩
function MeChips() {
  const { D, P } = useApp();
  const me = P.me || {};
  const dep = (id) => { const d = (D.deps || []).find((x) => x.id === id); return d ? d.name : null; };
  const chips = [...(P.depts || []).map(dep).filter(Boolean),
    me.year ? me.year + "학년" : null,
    me.income != null ? (me.income === 0 ? "기초·차상위" : "소득 " + me.income + "구간") : null,
    me.gpa != null ? "평점 " + me.gpa : null].filter(Boolean);
  if (!chips.length) {
    // 처음 온 사람 (12/2 20 문서 ①): 무엇을 하는 곳인지 한 줄. 숫자는 데이터에서 센다
    const boards = (D.deps || []).filter((x) => x.has_board).length;
    const others = Object.keys((D.meta && D.meta.sources) || {}).filter((k) => k !== "dept").length;
    return (
      <span className="vp-line">
        <b>학과 게시판 {boards}곳 + 본부·생활관·국제교류 등 {others}곳을 하루 4번 모아요</b>
        <small>모든 글은 학교 원문으로 연결돼요 · 비공식 · <a href="#setup">내 학과·조건 넣기</a></small>
      </span>
    );
  }
  return (
    <span className="me-chips">
      {chips.map((c) => <i key={c}>{c}</i>)}
      <a href="#setup">{chips.length ? "조건 바꾸기" : "내 학과·조건 넣기"}</a>
    </span>
  );
}

// 분류 탭. PC 에서는 옆으로 넘기기 어려워서: 좌우 화살표 버튼, 마우스 휠로 옆 이동, 끌어서 넘기기, 지금 탭은 늘 보이게.
export function Catbar({ current }) {
  const { D, P } = useApp();
  const ref = useRef(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const tabs = [["home", "홈"], ["schedule", "일정"], ["c-dept", "내 학과"]];
  if (P.kwIn.length) tabs.push(["c-kw", "내 키워드"]);
  D.cfg.categories.forEach((c) => { if (P.cats.includes(c.id)) tabs.push(["c-" + c.id, c.label]); });
  tabs.push(["c-meal", "학식"]);
  const measure = () => { const el = ref.current; if (!el) return; setEdge({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 }); };
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const cur = el.querySelector("[aria-current='page']");
    if (cur) el.scrollLeft = Math.max(0, cur.offsetLeft - el.clientWidth / 2 + cur.offsetWidth / 2);
    measure();
    // 세로 휠을 옆 이동으로 (트랙패드 가로 스크롤은 그대로)
    const wheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { el.scrollLeft += e.deltaY; e.preventDefault(); } };
    el.addEventListener("wheel", wheel, { passive: false });
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => { el.removeEventListener("wheel", wheel); ro.disconnect(); };
  }, [current, tabs.length]);
  // 마우스로 끌어서 넘기기 (끌었으면 클릭은 무시)
  const drag = useRef(null);
  const down = (e) => { if (e.pointerType !== "mouse") return; drag.current = { x: e.clientX, s: ref.current.scrollLeft, moved: false }; };
  const move = (e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; if (d.moved) ref.current.scrollLeft = d.s - dx; };
  const up = () => { setTimeout(() => { drag.current = null; }, 0); };
  const click = (e) => { if (drag.current && drag.current.moved) { e.preventDefault(); e.stopPropagation(); } };
  const by = (dir) => ref.current && ref.current.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: "smooth" });
  return (
    <div className={"catbar-wrap" + (edge.l ? " can-l" : "") + (edge.r ? " can-r" : "")}>
      <button className="cat-arrow l" aria-label="탭 왼쪽으로" tabIndex={-1} onClick={() => by(-1)} hidden={!edge.l}>‹</button>
      <nav className="catbar" aria-label="분류" ref={ref} onScroll={measure} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onClickCapture={click}>
        {tabs.map(([h, l]) => <a key={h} className="chip" href={"#" + h} aria-current={h === current ? "page" : undefined} draggable={false}>{l}</a>)}
      </nav>
      <button className="cat-arrow r" aria-label="탭 오른쪽으로" tabIndex={-1} onClick={() => by(1)} hidden={!edge.r}>›</button>
    </div>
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
  return <p className="stale-note big" role="alert"><b>학교 공지가 {ago}째 갱신되지 않았어요</b> (마지막 {md(last)} {last.slice(11, 16)}). 그 뒤에 올라온 학교·학과 공지는 아직 여기 없어요. 급한 건 <a href="https://www.jejunu.ac.kr/" target="_blank" rel="noopener">학교 홈페이지</a>에서 확인해 주세요.</p>;
}

export function Footer() {
  const { D, P, openBm } = useApp();
  const [shareMsg, setShareMsg] = useState("");
  const openSubs = () => { openBm(); setTimeout(() => { const el = document.getElementById("subs"); if (el) el.scrollIntoView({ block: "start" }); }, 60); };
  const at = (iso) => (iso ? `${md(iso)} ${iso.slice(11, 16)}` : "아직 없음");
  return (
    <footer className="foot">
      <span>제주대학교 공식 서비스가 아닙니다. 글 제목과 날짜만 모으고, 내용은 모두 원문 게시판 링크로 봅니다.</span>
      <span className="sub-links">구독(캘린더·RSS): <button className="btn link inline" onClick={openSubs}>북마크 창에서 받기</button></span>
      <span className="src">정보원별 갱신: {Object.values(D.meta.sources).map((s) => `${s.name} ${at(s.updated)}`).join(" · ")}</span>
      <span className="sub-links">친구에게: <button className="btn link inline" data-act="share-foot" onClick={() => shareSite(D, P, setShareMsg)}>이 사이트 보내기</button>{shareMsg && <> · {shareMsg}</>}</span>
      <span className="src">판 {APP_VERSION}{GC_CODE ? " · 더 낫게 고치려고 버튼을 누른 횟수만 세요. 쿠키·이름·학번·학과는 쓰지 않아요" : ""}</span>
      {FEEDBACK_URL && <a className="feedback" href={FEEDBACK_URL} target="_blank" rel="noopener">의견 보내기</a>}
    </footer>
  );
}

export const SampleNote = () => <p className="sample-note"><span className="pill">비공식</span>학교 게시판 제목·날짜만 모았어요. 마감은 원문에서 꼭 확인하세요.</p>;
export const Back = ({ children }) => <div className="view-head"><a className="back" href="#home">← 홈</a>{children}</div>;
