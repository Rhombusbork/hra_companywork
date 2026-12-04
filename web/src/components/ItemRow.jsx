import { useApp } from "./ctx.js";
import { diffDays, md, cleanTitle, srcLabel } from "../lib/util.js";
import { Star, Clip } from "./icons.jsx";

const KIND_L = { school: "학교", dept: "학과", out: "제주·대외" };   // 12/3 홈 '전체'에서 어디 글인지 색 글자로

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

// 글 한 줄: [언제 칸] 제목 2줄 / 출처. 마감이 있으면 D-day, 없으면 게시일.
// h (12/2): 새 글은 초록 점 대신 "새 글" 글자(F17, 색만으로 알리지 않기). 같은 뜻 배지는 한 번만(F10):
//   noElig — 묶음 제목이 이미 "내 해당"·"조건 확인"이면 배지를 빼고, ctxTag — 고른 칩과 같은 꼬리표는 빼고.
export function ItemRow({ it, catId, why: whyIn, noElig, ctxTag, showKind }) {
  const { D, P, L, openItem, toggleBm } = useApp();
  // 장학 화면에선 글마다 소득·평점·학년·학적 조건을 ✓✗? 로
  // 12/3: 내 조건을 하나도 안 넣었으면 줄마다 "? …"만 되풀이돼서(책 P7·P10) 줄을 빼고, 위 묶음 설명에서 한 번만 말한다
  const why = whyIn || (catId === "scholar" && hasMyCond(P.me) ? L.elig(it).rows.filter((r) => ["income_max", "gpa_min", "year", "status", "level", "age_max", "jeju"].includes(r.k)) : null);
  const marksOff = P.marks.off.includes(catId);
  const dueOn = it.deadline && P.marks.dueOn && !marksOff;
  const d = it.deadline ? diffDays(it.deadline, L.TODAY) : null;
  let when;
  // 날짜 칸은 늘 "날짜 / 무슨 날짜인지" 한 꼴 (12/2 밤: 게시일 "26 / 11월"과 마감일 "12/31 / 마감"이 섞여 헷갈림)
  if (dueOn && (d < 0 || it._closed)) when = <span className="when closed"><b>{md(it.deadline)}</b><small>마감 지남</small></span>;
  else if (dueOn && d <= 7) when = <span className="when hot"><b>{d === 0 ? "오늘" : "D-" + d}</b><small>마감</small></span>;
  else if (dueOn) when = <span className="when due"><b>{md(it.deadline)}</b><small>{it.apply_start && it.apply_start > L.TODAY.slice(0, 10) ? md(it.apply_start) + "부터" : "마감"}</small></span>;
  else when = <span className="when posted" title="게시판에 올라온 날"><b>{md(it.date)}</b><small>{it._closed ? "모집 끝" : "게시"}</small></span>;
  const fresh = P.marks.newOn && !marksOff && L.isNew(it);
  const multi = it._tags && P.depts.length > 1 && !["교직", "졸업요건"].includes(it._who);
  const tag0 = it._tags && D.cfg.dept_tags.find((t) => t.id === it._tags[0]);
  const tag = tag0 && tag0.id !== ctxTag ? tag0 : null;
  const src = it.source === "dept" ? it._who || "학과 게시판" : it.dept || srcLabel(it.source_name);
  const bm = !!P.bm[it.id];
  return (
    <li className="item">
      {when}
      <div className="item-body">
        <div className="t-row">
          <a className={"t" + (fresh ? " fresh" : "")} href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}>
            {cleanTitle(it.title)}
          </a>
          <button className={"star" + (bm ? " on" : "")} data-bm={it.id} aria-pressed={bm} aria-label={bm ? "북마크 빼기" : "북마크"} title={bm ? "북마크 빼기" : "북마크해서 달력에 넣기"} onClick={() => toggleBm(it.id)}>
            <Star on={bm} />
          </button>
        </div>
        {it._ai && it._ai.summary && it._ai.summary[0] && <p className="ai-line" title="공고문을 AI 가 읽고 뽑은 대상이에요. 원문에서 확인하세요">{it._ai.summary[0]}</p>}
        <div className="meta">
          {fresh && <span className="badge new">새 글</span>}
          {it.apply_start && it.deadline && dueOn && <span className="period">신청 {md(it.apply_start)}~{md(it.deadline)}</span>}
          {it.deadline && it.deadline_src === "ai" && dueOn && <span className="badge ai" title="첨부 문서를 AI 가 읽어 추정한 마감일이에요. 원문에서 꼭 확인하세요">마감일 AI 추정</span>}
          {!noElig && <EligBadge it={it} />}
          {multi && <span className="badge tag">{it._who}</span>}
          {tag && <span className="badge tag">{tag.label}</span>}
          {showKind && it._kind && <span className={"kind k-" + it._kind}>{KIND_L[it._kind]}</span>}
          <span className="src">{src}</span>
          {it._note && <span className="src note">{it._note}</span>}
          {!it.deadline && it.attachments && it.attachments.length > 0 && P.marks.dueOn && !marksOff && it.source !== "library" && <span className="src due-att" title="제목·게시판 칸에 마감일이 없어요. 대개 첨부 공고문에 있어요">마감일은 첨부 공고문에</span>}
          {it.attachments && it.attachments.length > 0 && <span className="att-n" title={it.attachments.map((a) => a.name).join(", ")}><Clip />{it.attachments.length}</span>}
        </div>
        {why && why.length > 0 && <div className="why">{why.map((r) => <span key={r.k} className={r.ok === true ? "ok" : r.ok === false ? "bad" : "unk"}>{r.ok === true ? "✓" : r.ok === false ? "✗" : "?"} {r.label} {r.need}{r.ok === null && <span className="sr"> (내 정보 없음)</span>}</span>)}</div>}
      </div>
    </li>
  );
}

export function AcadRow({ e }) {
  const { D } = useApp();
  return (
    <li className="item item-acad">
      <div className="item-body">
        <div className="t-row"><a className="t" href={D.academic.source} target="_blank" rel="noopener">{e.title}</a></div>
        <div className="meta"><span className="badge k-acad">학사일정</span><span>{md(e.start)}{e.end !== e.start ? "~" + md(e.end) : ""}</span></div>
      </div>
    </li>
  );
}
