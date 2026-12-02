import { useApp } from "./ctx.js";
import { diffDays, md, cleanTitle } from "../lib/util.js";
import { Star, Clip } from "./icons.jsx";

// 대상 조건 배지: 조건이 있고 다 맞으면 '내 해당', 내 정보가 모자라면 '조건 확인', 안 맞으면(숨기기를 껐을 때만 보임) '해당 안 됨'
export function EligBadge({ it }) {
  const { L } = useApp();
  const e = L.elig(it);
  if (e.state === "none") return null;
  const tip = e.rows.map((r) => `${r.label}: ${r.need}${r.ok === false ? " (안 맞음)" : r.ok === null ? " (내 정보 없음)" : ""}`).join(" / ");
  if (e.state === "yes") return <span className="badge el-yes" title={tip}>신청 가능</span>;
  if (e.state === "no") return <span className="badge el-no" title={tip}>해당 안 됨</span>;
  return <span className="badge el-unk" title={tip}>조건 확인</span>;
}

// g 판: AI 요약 첫 줄이 제목을 거의 그대로 되풀이하면 숨긴다 (같은 정보 두 번, 책 2.2.2)
const norm = (s) => (s || "").replace(/[^0-9A-Za-z가-힣]/g, "").toLowerCase();
function aiRepeats(it) {
  const a = norm(it._ai.summary[0]), t = norm(cleanTitle(it.title));
  if (!a || !t) return false;
  const head = t.slice(0, Math.min(14, t.length));
  return a.includes(head) || t.includes(a.slice(0, Math.min(14, a.length)));
}

// 글 한 줄: [언제 칸] 제목 2줄 / 출처. 마감이 있으면 D-day, 없으면 게시일.
export function ItemRow({ it, catId, why: whyIn }) {
  const { D, P, L, openItem, toggleBm } = useApp();
  // 장학 화면에선 글마다 소득·평점·학년·학적 조건을 ✓✗? 로
  const why = whyIn || (catId === "scholar" ? L.elig(it).rows.filter((r) => ["income_max", "gpa_min", "year", "status", "level", "age_max", "jeju"].includes(r.k)) : null);
  const marksOff = P.marks.off.includes(catId);
  const dueOn = it.deadline && P.marks.dueOn && !marksOff;
  const d = it.deadline ? diffDays(it.deadline, L.TODAY) : null;
  let when;
  if (dueOn && d < 0) when = <span className="when closed"><b>지남</b><small>{md(it.deadline)}</small></span>;   // g 판: 마감이 지난 글은 "지남"
  else if (dueOn && d <= 7) when = <span className="when hot"><b>{d === 0 ? "오늘" : "D-" + d}</b><small>마감</small></span>;
  else if (dueOn) when = <span className="when due"><b>{md(it.deadline)}</b><small>{it.apply_start && it.apply_start > L.TODAY.slice(0, 10) ? md(it.apply_start) + "부터" : "마감"}</small></span>;
  else { const [, m, dd] = it.date.slice(0, 10).split("-"); when = <span className="when"><b>{+dd}</b><small>{+m}월</small></span>; }
  const fresh = P.marks.newOn && !marksOff && L.isNew(it);
  const multi = it._tags && P.depts.length > 1 && !["교직", "졸업요건"].includes(it._who);
  const tag = it._tags && D.cfg.dept_tags.find((t) => t.id === it._tags[0]);
  const src = it.source === "dept" ? it._who || "학과 게시판" : it.dept || it.source_name;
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
        {it._ai && it._ai.summary && it._ai.summary[0] && !aiRepeats(it) && <p className="ai-line" title="AI 가 공고문을 읽고 쓴 요약 첫 줄. 원문에서 확인하세요">{it._ai.summary[0]}</p>}
        <div className="meta">
          {it.apply_start && it.deadline && dueOn && <span className="period">신청 {md(it.apply_start)}~{md(it.deadline)}</span>}
          {it.deadline && it.deadline_src === "ai" && dueOn && <span className="badge ai" title="첨부 문서를 AI 가 읽어 추정한 마감일이에요. 원문에서 꼭 확인하세요">AI 추정</span>}
          {it.deadline && it.deadline_src === "body" && dueOn && <span className="badge ai" title="제목엔 없고 공고문(본문·첨부)에서 자동으로 읽은 마감일이에요. 원문에서 확인하세요">공고문에서</span>}
          {fresh && <span className="badge new" title="지난번 들어온 뒤 올라온 글">새 글</span>}
          {catId !== "schol" && <EligBadge it={it} />}
          {multi && <span className="badge tag">{it._who}</span>}
          {tag && <span className="badge tag">{tag.label}</span>}
          <span className="src">{src}</span>
          {it._note && <span className="src note">{it._note}</span>}
          {!it.deadline && it.attachments && it.attachments.length > 0 && P.marks.dueOn && !marksOff && it.source !== "library" && <span className="due-att" title="제목·게시판 칸에 마감일이 없어요. 대개 첨부 공고문에 있어요">마감일은 첨부에서</span>}
          {it.attachments && it.attachments.length > 0 && <span className="att-n" title={it.attachments.map((a) => a.name).join(", ")}><Clip />{it.attachments.length}</span>}
        </div>
        {why && why.length > 0 && <div className="why">{why.map((r) => <span key={r.k} className={r.ok === true ? "ok" : r.ok === false ? "bad" : "unk"}>{r.ok === true ? "✓" : r.ok === false ? "✗" : "?"} {r.label} {r.need}</span>)}</div>}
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
