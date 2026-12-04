// 화면 테두리: 머리(제목·북마크·검색·설정), 분류 탭, 바닥
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "./ctx.js";
import { md, srcLabel } from "../lib/util.js";
import { shareSite } from "../lib/share.js";
import { APP_VERSION, GC_CODE } from "../lib/metrics.js";
import { Star, Search, Gear, Bell, Cap, Cal, Bowl, Menu, Key, HomeI, Pencil } from "./icons.jsx";

const FEEDBACK_URL = ""; // 의견 받을 구글 폼 주소. 비어 있으면 "의견 보내기" 링크를 숨긴다

// 12/4 c2 판 다시 짬: 위 바(로고·탭 줄)를 없앰 (사용자 "위에 막 홈 공지 장학 일정 이런 바도 없고").
// 모든 화면 맨 위는 바탕 위 글자·아이콘 한 줄: 왼쪽 '‹ 뒤로', 오른쪽 포털·검색·설정 작은 아이콘 (책: 늘 돌아갈 길이 보이게)
export function TopRow({ back, light, edit }) {
  return (
    <div className={"toprow" + (light ? " light" : "")}>
      {back ? <a className="tr-back" href={"#" + back.href} data-act="back"><span aria-hidden="true">‹</span> {back.label}</a> : <span />}
      <span className="tr-r">
        {edit && <a className="tr-ic" href="#home-edit" aria-label="첫 화면 맞추기" title="첫 화면 맞추기"><Pencil /></a>}
        <a className="tr-ic" href="https://portal.jejunu.ac.kr/" target="_blank" rel="noopener" data-act="portal" title="제주대 포털 (새 창)" aria-label="제주대 포털 (새 창)"><Key /></a>
        <a className="tr-ic" href="#search" aria-label="검색" title="검색"><Search /></a>
        <a className="tr-ic" href="#setup" aria-label="설정" title="설정"><Gear /></a>
      </span>
    </div>
  );
}
// 화면마다 '뒤로'가 갈 곳
const PARENT = { timetable: ["schedule", "일정"] };
export function Header() {
  const r = (location.hash || "#home").slice(1) || "home";
  const [href, label] = PARENT[r] || (r.startsWith("c-") && r !== "c-scholar" && r !== "c-meal" ? ["n/school", "학교 공지"] : ["home", "처음"]);
  return <TopRow back={{ href, label }} light />;
}

// 12/3 (친구 피드백: 탭 칩 15개가 다섯 줄로 쌓여 정신없음): 분류 탭 줄 대신
// 휴대폰은 화면 아래 고정 탭 다섯 개(공지·장학·일정·학식·전체), PC 는 머리 아래 한 줄.
// 나머지 분류(국제교류·도서관 등)는 '전체'를 누르면 한 화면에 모아 보여 준다.
// 12/4 c2 판: 첫 화면이 큰 칸 여섯 개라 아래 탭 맨 앞은 홈. 학식·버스·단과대는 첫 화면 칸과 전체 메뉴에서
const MAIN = [["home", "홈", HomeI], ["notice", "공지", Bell], ["c-scholar", "장학", Cap], ["schedule", "일정", Cal]];
// 화면마다 Catbar 를 부르던 자리는 그대로 두고(아무것도 안 그림), 메뉴는 머리(Header)가 한 번만 그린다
export const Catbar = () => null;
export function TabNav() {
  return null;   // 12/4 c2: 탭 줄 없앰
}
function OldTabNav() {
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

// 12/4 c2: '← 홈'은 맨 위 TopRow 의 '‹ 처음'과 겹쳐서 뺌 (안에 넣은 것만 그림)
export const Back = ({ children }) => (children ? <div className="view-head">{children}</div> : null);
