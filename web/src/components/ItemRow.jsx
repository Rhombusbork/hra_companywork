import { useApp } from "./ctx.js";
import { diffDays, md, cleanTitle, srcLabel } from "../lib/util.js";
import { Star, Clip } from "./icons.jsx";

const KIND_L = { school: "학교", dept: "학과", out: "제주·대외" };   // 12/3 홈 '전체'에서 어디 글인지 색 글자로
const OUT_SRC = ["youth", "jiles", "ontong", "wevity"];
const kindOf = (it) => it._kind || (it.source === "dept" ? "dept" : OUT_SRC.includes(it.source) ? "out" : "school");

// 장학 조건 맞추기에 쓰는 내 조건을 하나라도 넣었는지
export const hasMyCond = (me) => !!me && ["income", "gpa", "year", "status", "age", "jeju", "gender", "intl"].some((k) => me[k] != null);

// 대상 조건 배지: 조건이 있고 다 맞으면 '내 해당', 내 정보가 모자라면 '조건 확인', 안 맞으면(숨기기를 껐을 때만 보임) '해당 안 됨'
export function EligBadge({ it }) {
  const { L } = useApp();
  const e = L.elig(it);
  if (e.state === "none") return null;
  const tip = e.rows.map((r) => `${r.label}: ${r.need}${r.ok === false ? " (안 맞음)" : r.ok === null ? " (내 정보 없음)" : ""}`).join(" / ");
  if (e.state === "yes") return <span className="badge el-yes" title={tip}>내 해당</span>;
  if (e.state === "no") return <span className="badge el-no" title={tip}>해당 안 됨</span>;
  return <span className="badge el-unk" title={tip}>조건 확인</span>;
}

// 글 카드 (12/4 파란 디자인, 디자인_예시자료): 카드 그리드(넓은 화면 3열 · 태블릿 2열 · 휴대폰 1열) 안의 한 칸.
//   위: [어디 글(또는 분류) · D-day 배지 왼쪽 / 북마크 오른쪽]  가운데: 제목(2줄) · 한 줄 요약 · 대상 조건 꼬리표
//   아래: [마감일·게시일 + 게시판 왼쪽 / 자세히 오른쪽]. 줄 수가 달라도 아래 줄은 늘 카드 맨 아래(같은 줄의 카드끼리 높이 같음).
// h (12/2): 새 글은 "새 글" 글자(F17). 같은 뜻 배지는 한 번만(F10): noElig·ctxTag.
export function ItemRow({ it, catId, why: whyIn, noElig, ctxTag, showKind }) {
  const { D, P, L, openItem, toggleBm } = useApp();
  // 장학 화면에선 글마다 소득·평점·학년·학적 조건을 ✓✗? 로 (내 조건을 하나도 안 넣었으면 뺀다)
  const why = whyIn || (catId === "scholar" && hasMyCond(P.me) ? L.elig(it).rows.filter((r) => ["income_max", "gpa_min", "year", "status", "level", "age_max", "jeju"].includes(r.k)) : null);
  const marksOff = P.marks.off.includes(catId);
  const dueOn = it.deadline && P.marks.dueOn && !marksOff;
  const d = it.deadline ? diffDays(it.deadline, L.TODAY) : null;
  const over = dueOn && (d < 0 || it._closed);
  // 위 배지: 마감이 있으면 D-day(7일 안이면 진하게), 지났으면 '마감 지남', 모집이 끝난 글은 '모집 끝'
  let dd = null;
  if (over) dd = <span className="ic-dd closed">마감 지남</span>;
  else if (dueOn) dd = <span className={"ic-dd" + (d <= 7 ? " hot" : "")}>{d === 0 ? "오늘 마감" : "D-" + d}</span>;
  else if (it._closed) dd = <span className="ic-dd closed">모집 끝</span>;
  // 아래 왼쪽: 날짜 하나 (마감일이 있으면 마감일, 없으면 게시일)
  const date = dueOn
    ? <span className="ic-date due"><b>{md(it.deadline)}</b> {it.apply_start && it.apply_start > L.TODAY.slice(0, 10) ? md(it.apply_start) + "부터" : "마감"}</span>
    : <span className="ic-date posted" title="게시판에 올라온 날"><b>{md(it.date)}</b> 게시</span>;
  const fresh = P.marks.newOn && !marksOff && L.isNew(it);
  const multi = it._tags && P.depts.length > 1 && !["교직", "졸업요건"].includes(it._who);
  const tag0 = it._tags && D.cfg.dept_tags.find((t) => t.id === it._tags[0]);
  const tag = tag0 && tag0.id !== ctxTag ? tag0 : null;
  const src = it.source === "dept" ? it._who || "학과 게시판" : it.dept || srcLabel(it.source_name);
  const bm = !!P.bm[it.id];
  const title = cleanTitle(it.title);
  const open = (e) => { e.preventDefault(); openItem(it.id); };
  const summary = it._ai && it._ai.summary && it._ai.summary[0];
  const catL = showKind === false ? (D.cfg.categories.find((c) => c.id !== "general" && L.inCat(c, it)) || {}).label : null;
  const tags = [
    fresh && <span key="new" className="badge new">새 글</span>,
    !noElig && <EligBadge key="el" it={it} />,
    it.apply_start && it.deadline && dueOn && <span key="pd" className="badge period">신청 {md(it.apply_start)}~{md(it.deadline)}</span>,
    it.deadline && it.deadline_src === "ai" && dueOn && <span key="ai" className="badge ai" title="첨부 문서를 AI 가 읽어 추정한 마감일이에요. 원문에서 꼭 확인하세요">마감일 AI 추정</span>,
    multi && <span key="mu" className="badge tag">{it._who}</span>,
    tag && <span key="tg" className="badge tag">{tag.label}</span>,
    it._note && <span key="no" className="badge tag note">{it._note}</span>,
    it.attachments && it.attachments.length > 0 && <span key="at" className="att-n" title={it.attachments.map((a) => a.name).join(", ")}><Clip />첨부 {it.attachments.length}</span>,
  ].filter(Boolean);
  return (
    <li className={"item icard" + (over ? " is-over" : "") + (dueOn && !over && d <= 7 ? " is-hot" : "")}>
      <div className="ic-top">
        <span className="ic-badges">
          {/* 카드 왼쪽 위 배지: 어디 글인지 (홈에서 학교·학과·제주·대외 중 하나를 골랐을 땐 대신 분류 이름) */}
          {showKind !== false ? <span className={"kind k-" + kindOf(it)}>{KIND_L[kindOf(it)]}</span> : catL && <span className="badge cat">{catL}</span>}
          {dd}
        </span>
        <button className={"star" + (bm ? " on" : "")} data-bm={it.id} aria-pressed={bm} aria-label={bm ? "북마크 빼기" : "북마크"} title={bm ? "북마크 빼기" : "북마크해서 달력에 넣기"} onClick={() => toggleBm(it.id)}>
          <Star on={bm} />
        </button>
      </div>
      <a className={"t" + (fresh ? " fresh" : "")} href={it.url} data-open={it.id} title={title} onClick={open}>{title}</a>
      {summary && <p className="ai-line" title="공고문을 AI 가 읽고 뽑은 대상이에요. 원문에서 확인하세요">{summary}</p>}
      {tags.length > 0 && <div className="meta">{tags}</div>}
      {why && why.length > 0 && <div className="why">{why.map((r) => <span key={r.k} className={r.ok === true ? "ok" : r.ok === false ? "bad" : "unk"}>{r.ok === true ? "✓" : r.ok === false ? "✗" : "?"} {r.label} {r.need}{r.ok === null && <span className="sr"> (내 정보 없음)</span>}</span>)}</div>}
      <div className="ic-foot">
        <span className="ic-hl">{date}<span className="src" title={src}>{src}</span></span>
        <a className="ic-more" href={it.url} onClick={open} aria-label={title + " 자세히"}>자세히<span aria-hidden="true"> ›</span></a>
      </div>
    </li>
  );
}

export function AcadRow({ e }) {
  const { D } = useApp();
  return (
    <li className="item icard item-acad">
      <div className="ic-top"><span className="ic-badges"><span className="badge k-acad">학사일정</span></span></div>
      <a className="t" href={D.academic.source} target="_blank" rel="noopener" title={e.title}>{e.title}</a>
      <div className="ic-foot"><span className="ic-hl"><span className="ic-date"><b>{md(e.start)}{e.end !== e.start ? "~" + md(e.end) : ""}</b></span><span className="src">학사일정</span></span></div>
    </li>
  );
}
