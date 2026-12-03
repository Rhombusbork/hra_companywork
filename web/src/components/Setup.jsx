// 학과 넣기 · 설정 화면. 고치는 동안은 draft 에 두고, '저장' 을 눌러야 P 에 들어간다.
import { useState } from "react";
import { useApp } from "./ctx.js";
import { Header, Back } from "./Chrome.jsx";
import { deptMatch, clone } from "../lib/util.js";
import { defaultsFor, recommendedBy, applyDefaults } from "../lib/logic.js";
import { blankPrefs, upgrade } from "../lib/prefs.js";
import { CategoryCards, RestaurantCards, TileCards } from "./Cards.jsx";
import { currentTheme, setTheme } from "../lib/theme.js";
import { AgeSelect, GpaSelect } from "./Pickers.jsx";

function DeptPicker({ which }) {
  const { D, draft, setDraft, ui, setUi } = useApp();
  const key = which === 2 ? "deptQuery2" : "deptQuery";
  const q = ui[key];
  const taken = new Set(draft.depts);
  const got = new Set(D.meta.dept_boards || []);
  const [all, setAll] = useState(false);   // 12/1: 글자를 쓰기 전엔 104개 목록을 펼치지 않는다
  const list = D.deps.filter((d) => !d.is_college_board && (!q.trim() || deptMatch(d, q.trim())));
  const showList = all || q.trim().length > 0;
  const groups = {};
  list.forEach((d) => (groups[d.college] = groups[d.college] || []).push(d));
  const pick = (id) => {
    setDraft((dr) => {
      const n = clone(dr);
      if (!n.depts.includes(id)) n.depts.push(id);
      const main = n.depts[0] && D.deps.find((x) => x.id === n.depts[0]);
      if (main) { n.level = main.level; n.campus = main.campus; }
      return applyDefaults(D, n);
    });
    setUi({ deptQuery: "", deptQuery2: "", open2: false });
  };
  const onKey = (e) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return; // 한글 조합 중 Enter
    if (e.key === "Enter") {
      const opts = list.filter((d) => !taken.has(d.id));
      if (opts.length === 1) { e.preventDefault(); pick(opts[0].id); }
    }
  };
  return (
    <>
      <input type="search" id={"dept-q-" + which} placeholder="학과 이름이나 초성 (예: 약학, ㄱㅇ)" value={q} autoComplete="off" enterKeyHint="done" aria-label="학과 찾기"
        onChange={(e) => setUi({ [key]: e.target.value })} onKeyDown={onKey} />
      {!showList && <p className="hint dept-hint">학과 이름을 쓰면 바로 찾아 줘요. ‘학과 공지 모음’이 붙은 학과는 학과 게시판 글까지 모아요. <button className="btn link inline" data-act="dept-all" onClick={() => setAll(true)}>전체 목록 보기</button></p>}
      {showList && <div className="dept-list">
        {Object.keys(groups).length ? Object.entries(groups).map(([col, ds]) => (
          <div key={col} className="dept-group-wrap">
            <div className="dept-group">{col}</div>
            {ds.map((d) => (
              <button key={d.id} className="dept-opt" data-pick={which} data-id={d.id} disabled={taken.has(d.id)} onClick={() => pick(d.id)}>
                {d.name}{got.has(d.board) && <> <small className="got" title="이 학과는 학과 게시판 글도 모아 보여 줘요">학과 공지 모음</small></>}{taken.has(d.id) && " · 선택함"}
              </button>
            ))}
          </div>
        )) : <p className="empty" style={{ padding: 10 }}>찾는 학과가 없어요.</p>}
      </div>}
    </>
  );
}

function DeptFields({ requiredMain }) {
  const { D, draft, setDraft, ui, setUi } = useApp();
  const dep = (id) => D.deps.find((d) => d.id === id);
  const main = draft.depts[0] ? dep(draft.depts[0]) : null;
  const extra = draft.depts.slice(1).map(dep).filter(Boolean);
  const unpick = (id) => setDraft((dr) => {
    const n = clone(dr); n.depts = n.depts.filter((x) => x !== id);
    const m = n.depts[0] && dep(n.depts[0]); if (m) { n.level = m.level; n.campus = m.campus; }
    return applyDefaults(D, n);
  });
  return (
    <>
      <div className="field">
        <div className="lbl">주전공 {requiredMain && <span className="req">추천</span>}</div>
        {main ? <div className="picked"><span className="chip on">{main.college} · {main.name}<button data-unpick={main.id} aria-label="주전공 지우기" onClick={() => unpick(main.id)}>×</button></span></div> : <DeptPicker which={1} />}
      </div>
      <div className="field">
        <div className="lbl">복수전공·부전공 <small>선택, 여러 개</small></div>
        {extra.length > 0 && <div className="picked">{extra.map((d) => <span key={d.id} className="chip on">{d.name}<button data-unpick={d.id} aria-label={d.name + " 지우기"} onClick={() => unpick(d.id)}>×</button></span>)}</div>}
        {main ? (ui.open2 ? <DeptPicker which={2} /> : <button className="btn" data-act="open2" style={{ marginTop: 6 }} onClick={() => setUi({ open2: true })}>+ 학과 추가</button>) : <p className="hint">주전공을 먼저 골라 주세요.</p>}
      </div>
    </>
  );
}

export function DeptPick() {
  const { draft, saveDept } = useApp();
  return (
    <>
      <Header title="내 학과 넣기" />
      <Back />
      <div className="setup" style={{ paddingTop: 0 }}>
        <h2>내 학과</h2><p className="lead">고르면 학과 게시판 글이 홈 맨 위에 떠요. 나머지는 설정에서 바꿀 수 있어요.</p>
        <DeptFields />
        <div className="actions">
          <a className="btn link" href="#home">나중에</a>
          <button className="btn primary" data-act="dept-save" disabled={!draft.depts.length} onClick={saveDept}>저장하고 홈으로</button>
        </div>
        <p className="hint">이름·학번은 묻지 않아요.</p>
      </div>
    </>
  );
}

const Seg = ({ options, value, onPick }) => (
  <div className="seg" role="group">{options.map((o) => <button key={o} className={o === value ? "on" : ""} aria-pressed={o === value} onClick={() => onPick(o)}>{o}</button>)}</div>
);

export function Step1() {
  const { D, draft, setDraft } = useApp();
  const main = draft.depts[0];
  const teachAuto = defaultsFor(D, draft).teachAuto;
  const set = (fn) => setDraft((dr) => { const n = clone(dr); fn(n); return n; });
  return (
    <>
      <DeptFields requiredMain />
      <details className="field more-me">
        <summary>학부·캠퍼스·기숙사·교직 <small>{draft.level} · {draft.campus}캠퍼스{draft.dorm ? " · 기숙사" : ""}{draft.teach ? " · 교직" : ""}</small></summary>
        <div className="row"><div className="k">학부 / 대학원<small>{main ? "학과에 맞춰 골라 뒀어요. 다르면 바꿔 주세요." : ""}</small></div><Seg options={["학부", "대학원"]} value={draft.level} onPick={(v) => set((n) => { n.level = v; })} /></div>
        <div className="row"><div className="k">캠퍼스<small>학식 식당을 고르는 데 써요</small></div><Seg options={["아라", "사라"]} value={draft.campus} onPick={(v) => set((n) => { n.campus = v; if (!n.touched) n.rest = D.cfg.restaurants.filter((r) => r.campus === v).map((r) => r.id); })} /></div>
        <div className="row"><div className="k">학생생활관(기숙사)<small>예라고 하면 생활관 공지를 위쪽에 보여 줘요</small></div><Seg options={["예", "아니오"]} value={draft.dorm ? "예" : "아니오"} onPick={(v) => set((n) => { n.dorm = v === "예"; const s = new Set(n.cats); n.dorm ? s.add("dorm") : s.delete("dorm"); n.cats = [...s]; })} /></div>
        <div className="row"><div className="k">교직 이수<small>{teachAuto ? "사범·교육 계열이라 켜 뒀어요" : "교직 글을 학과 공지에 함께 모아요"}</small></div><Seg options={["예", "아니오"]} value={draft.teach ? "예" : "아니오"} onPick={(v) => set((n) => { n.teach = v === "예"; })} /></div>
      </details>
    </>
  );
}

function Step2() {
  // 볼 것: 고르기 카드 (처음 설정과 같은 카드)
  const { draft, setDraft } = useApp();
  const set = (fn) => setDraft((dr) => { const n = clone(dr); fn(n); return n; });
  return (
    <>
      <div className="field"><div className="lbl">내 학과 공지 <span className="req">항상 보여요</span></div>
        <div className="opt locked"><input type="checkbox" checked disabled readOnly /><span className="k">학과 게시판 글<small>졸업·학사, 졸업요건·자격, 근로·학과장학, 교직, 취업·채용, 실습·특강, 행사로 나눠 보여 줘요</small></span></div>
        <label className="opt"><input type="checkbox" id="gradin" checked={draft.gradInDept !== false} onChange={(e) => set((n) => { n.gradInDept = e.target.checked; })} /><span className="k">졸업요건·자격 글<small>본부·진로취업에 올라온 토익·자격증·모의고사 글을 학과 칸의 '졸업요건·자격' 칩으로 모아요</small></span></label>
      </div>
      <CategoryCards layer={1} title="모두에게 필요한 것" />
      <CategoryCards layer={2} title="내 학과와 가까운 것" />
      <CategoryCards layer={3} title="그 밖" />
      <RestaurantCards />
    </>
  );
}

export function Step3() {
  const { D, draft, setDraft } = useApp();
  const set = (fn) => setDraft((dr) => { const n = clone(dr); fn(n); return n; });
  const chosen = [{ id: "dept", label: "내 학과 공지" }].concat(D.cfg.categories.filter((c) => draft.cats.includes(c.id)));
  return (
    <>
      <div className="field">
        <div className="row"><div className="k">새 글 표시<small>지난번에 들어온 뒤 올라온 글에 붙여요</small></div><Seg options={["켜기", "끄기"]} value={draft.marks.newOn ? "켜기" : "끄기"} onPick={(v) => set((n) => { n.marks.newOn = v === "켜기"; })} /></div>
        <div className="row"><div className="k">마감 임박 표시<small>마감 7일 안이면 D-day 를 붙여요</small></div><Seg options={["켜기", "끄기"]} value={draft.marks.dueOn ? "켜기" : "끄기"} onPick={(v) => set((n) => { n.marks.dueOn = v === "켜기"; })} /></div>
      </div>
      <div className="field"><div className="lbl">표시를 붙일 분류 <small>끄면 그 분류엔 표시가 안 붙어요</small></div>
        {chosen.map((c) => (
          <label key={c.id} className="opt"><input type="checkbox" id={"mark-" + c.id} checked={!draft.marks.off.includes(c.id)} onChange={(e) => set((n) => { const s = new Set(n.marks.off); e.target.checked ? s.delete(c.id) : s.add(c.id); n.marks.off = [...s]; })} /><span className="k">{c.label}</span></label>
        ))}
      </div>
      <p className="hint">휴대폰 알림은 보내지 않아요. 사이트에 들어오면 화면에 표시해요.</p>
    </>
  );
}

function KwField({ field, label, ph }) {
  const { draft, setDraft } = useApp();
  const [v, setV] = useState("");
  const add = () => { const words = v.split(",").map((w) => w.trim()).filter(Boolean); if (!words.length) return; setDraft((dr) => ({ ...dr, [field]: [...new Set(dr[field].concat(words))] })); setV(""); };
  return (
    <div className="field"><div className="lbl">{label}</div>
      <div className="kw-add">
        <input type="text" id={field === "kwIn" ? "kw-in" : "kw-out"} placeholder={ph} value={v} onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => { if (e.nativeEvent.isComposing || e.keyCode === 229) return; if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button className="btn" onClick={add}>추가</button>
      </div>
      <div className="picked">{draft[field].map((w) => <span key={w} className="chip on">{w}<button aria-label={w + " 지우기"} onClick={() => setDraft((dr) => ({ ...dr, [field]: dr[field].filter((x) => x !== w) }))}>×</button></span>)}</div>
    </div>
  );
}

function copyText(text, el, setMsg) {
  try { navigator.clipboard.writeText(text).then(() => setMsg("복사했어요"), () => { el && el.select(); setMsg("선택해 뒀어요. 길게 눌러 복사하세요"); }); }
  catch (err) { el && el.select(); setMsg("선택해 뒀어요. 길게 눌러 복사하세요"); }
}

// 나의 조건 (선택): 공지의 대상 조건(학년·학적·성별·유학생·소득분위·평점)과 맞춰 '내 해당'만 보여 준다.
// 안 넣은 칸은 아무것도 안 고른 채로 두고(12/3: '모름' 단추는 뺌, 고른 것을 다시 누르면 풀림), 그 조건이 걸린 글은 숨기지 않고 '조건 확인'으로 표시한다.
export function EligFields({ compact }) {
  const { draft, setDraft, L } = useApp();
  const me = draft.me || {};
  const set = (k, v) => setDraft((dr) => ({ ...dr, me: { ...(dr.me || {}), [k]: v } }));
  const opt = (k, options, toVal) => <Seg options={options} value={me[k] == null ? null : options.find((o) => toVal(o) === me[k])} onPick={(o) => set(k, me[k] === toVal(o) ? null : toVal(o))} />;
  // 12/3: 라벨은 모두 낱말(학년·학적처럼), 설명은 해요체 한 문장. 나이·평점은 직접 쓰지 않고 고르기로 (책 P47)
  // 처음 설정(compact)에서는 장학 조건에 자주 걸리는 네 가지만 펼치고, 나머지 넷은 접어 둔다 (펼치면 길다는 점검, 책 P48)
  const core = <>
    <div className="row"><div className="k">학년</div>{opt("year", ["1", "2", "3", "4", "5+"], (o) => (o === "5+" ? 5 : +o))}</div>
    <div className="row"><div className="k">학적</div>{opt("status", ["재학", "휴학", "졸업예정"], (o) => o)}</div>
    <div className="row"><div className="k">소득분위<small>한국장학재단 학자금 지원구간이에요</small></div>
      <select id="me-income" value={me.income == null ? "" : String(me.income)} onChange={(e) => set("income", e.target.value === "" ? null : +e.target.value)}>
        <option value="">고르기</option><option value="0">기초·차상위</option>
        {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}구간</option>)}
      </select></div>
    <div className="row"><div className="k">직전 학기 평점<small>4.5 만점이에요</small></div>
      <GpaSelect id="me-gpa" value={me.gpa} onPick={(v) => set("gpa", v)} /></div>
  </>;
  const extra = <>
    <div className="row"><div className="k">성별<small>여학생·남학생만 뽑는 근로·생활관 공지가 있어요</small></div>{opt("gender", ["여", "남"], (o) => o)}</div>
    <div className="row"><div className="k">외국인 유학생</div>{opt("intl", ["예", "아니오"], (o) => o === "예")}</div>
    <div className="row"><div className="k">만 나이<small>"만 39세 이하" 같은 조건이 있어요</small></div>
      <AgeSelect id="me-age" value={me.age} onPick={(v) => set("age", v)} /></div>
    <div className="row"><div className="k">제주 출신<small>제주 출신·도내 고교 졸업만 뽑는 장학이 있어요</small></div>{opt("jeju", ["예", "아니오"], (o) => o === "예")}</div>
  </>;
  return (
    <div className="field elig-fields">
      {core}
      {compact ? <details className="elig-extra"><summary>더 넣기 <small>성별·유학생·나이·제주 출신</small></summary>{extra}</details> : extra}
      <label className="opt"><input type="checkbox" id="elig-hide" checked={draft.eligHide !== false} onChange={(e) => setDraft((dr) => ({ ...dr, eligHide: e.target.checked }))} />
        <span className="k">내게 해당하지 않는 글 숨기기<small>조건이 하나라도 안 맞는 글(다른 학과 전용, 교직원 채용 등)을 홈·분류에서 빼요. 지금 {L ? L.eligHiddenCount() : 0}개. 검색에는 다 나와요</small></span></label>
      <p className="hint">소득·학점 조건은 대개 첨부 공고문에만 있어요. 공고문을 읽고 채운 글만 맞춰 볼 수 있고, 나머지는 ‘조건 확인 필요’로 보여요.</p>
    </div>
  );
}

// 설정 (h, F16 "스크롤로 좌르륵 → 화면 분할"): 여섯 부분으로 나눠 한 번에 하나만 보인다.
// PC 는 왼쪽 목차 + 오른쪽 한 부분, 휴대폰은 위 목차 줄 + 한 부분 + 아래 이전·다음. 저장 단추는 늘 같은 자리 (책 G4·P17·P40)
const SECS = [
  { id: "dept", t: "학과", lead: "학과를 바꾸면 추천 분류도 다시 맞춰져요. 비워 둬도 돼요." },
  { id: "me", t: "나의 조건", lead: "넣으면 장학·모집 공지 중 내게 해당하는 것을 골라 보여 줘요. 모두 선택이고, 고른 단추를 다시 누르면 풀려요." },
  { id: "cats", t: "볼 것", lead: "오른쪽 위 ✓ 로 넣고 빼요. ‘미리보기’로 요즘 올라오는 글을 볼 수 있어요." },
  { id: "home", t: "표시·화면", lead: "글에 붙일 표시와 화면 밝기를 골라요." },
  { id: "kw", t: "키워드", lead: "제목에 이 말이 있으면 따로 모으거나 숨겨요." },
  { id: "move", t: "다른 기기로 옮기기", lead: "로그인이 없어서, 코드를 복사해 다른 기기에 붙여 넣어요." },
];

// 12/3: 일반·다크는 옛 홈 편집에 있던 것을 여기로 (홈이 공지 목록 하나가 돼서 홈 편집이 없어짐)
function ThemeField() {
  const [t, setT] = useState(currentTheme);
  return <div className="field"><div className="row"><div className="k">화면 밝기</div><Seg options={["일반", "다크"]} value={t === "dark" ? "다크" : "일반"} onPick={(v) => { const m = v === "다크" ? "dark" : "light"; setTheme(m); setT(m); }} /></div></div>;
}

export function SetupView() {
  const { D, draft, setDraft, saveSetup, resetAll, ui, setUi } = useApp();
  const [msgs, setMsgs] = useState({});
  const [codeIn, setCodeIn] = useState("");
  const [confirm, setConfirm] = useState(false);
  const i = Math.max(0, SECS.findIndex((x) => x.id === ui.setSec));
  const sec = SECS[i];
  const goSec = (n) => { setUi({ setSec: SECS[n].id }); window.scrollTo(0, 0); };
  const say = (k) => (m) => setMsgs((x) => ({ ...x, [k]: m }));
  const code = (() => { try { return btoa(unescape(encodeURIComponent(JSON.stringify({ ...draft, touched: true, _imported: undefined })))); } catch (e) { return ""; } })();
  const link = draft.depts[0] ? location.origin + location.pathname + "?dept=" + encodeURIComponent(draft.depts[0]) : null;
  const doImport = () => {
    try {
      const p = JSON.parse(decodeURIComponent(escape(atob(codeIn.trim()))));
      if (!Array.isArray(p.depts)) throw new Error("bad");
      setDraft({ ...upgrade({ ...blankPrefs(), ...p, done: true }), _imported: true });
      say("imp")("불러왔어요. 아래 ‘저장하고 홈으로’를 누르세요.");
    } catch (err) { say("imp")("코드를 읽지 못했어요. 처음부터 끝까지 다 복사했는지 확인해 주세요."); }
  };
  let body;
  if (sec.id === "dept") body = <>
    <Step1 />
    {link && (
      <div className="field"><div className="lbl">내 학과 링크 <small>이 링크로 들어오면 학과를 고르지 않아도 바로 내 학과로 보여요</small></div>
        <input type="text" id="link-out" readOnly value={link} />
        <div className="actions" style={{ marginTop: 8 }}><button className="btn" onClick={() => copyText(link, document.getElementById("link-out"), say("link"))}>내 학과 링크 복사</button><span className="hint">{msgs.link}</span></div>
      </div>
    )}
  </>;
  else if (sec.id === "me") body = <EligFields />;
  else if (sec.id === "cats") body = <Step2 />;
  else if (sec.id === "home") body = <><ThemeField /><Step3 /></>;
  else if (sec.id === "kw") body = <>
    <KwField field="kwIn" label="모아 볼 키워드" ph="예: 근로, 튜터링" />
    <KwField field="kwOut" label="숨길 키워드" ph="예: 대학원" />
    <div className="field"><div className="lbl">숨긴 정보원</div>
      {draft.hidden.length ? <div className="picked">{draft.hidden.map((s) => <span key={s} className="chip">{D.meta.sources[s]?.name || s}<button aria-label="다시 보기" onClick={() => setDraft((dr) => ({ ...dr, hidden: dr.hidden.filter((x) => x !== s) }))}>×</button></span>)}</div>
        : <p className="hint" style={{ margin: 0 }}>글 상세 창의 ‘이 정보원 글 숨기기’를 누르면 여기에 모여요.</p>}
    </div>
  </>;
  else body = <>
    <div className="field">
      <textarea id="code-out" readOnly value={code} />
      <div className="actions" style={{ marginTop: 8 }}><button className="btn" data-act="copy" onClick={() => copyText(code, document.getElementById("code-out"), say("copy"))}>코드 복사</button><span className="hint">{msgs.copy}</span></div>
      <textarea id="code-in" placeholder="다른 기기에서 복사한 코드를 붙여 넣으세요" style={{ marginTop: 10 }} value={codeIn} onChange={(e) => setCodeIn(e.target.value)} />
      <div className="actions" style={{ marginTop: 8 }}><button className="btn" data-act="import" onClick={doImport}>코드로 설정 불러오기</button><span className="hint">{msgs.imp}</span></div>
    </div>
    <div className="field"><div className="lbl">처음 상태로</div>
      {confirm ? (
        <div className="actions"><span className="hint">설정을 모두 지우고 처음 상태로 돌릴까요?</span><span><button className="btn" onClick={() => setConfirm(false)}>취소</button> <button className="btn danger" onClick={resetAll}>지우기</button></span></div>
      ) : <button className="btn" data-act="reset" onClick={() => setConfirm(true)}>설정 초기화</button>}
    </div>
  </>;
  return (
    <>
      <Header title="설정" />
      <Back />
      <div className="set-wrap">
        <nav className="set-nav" aria-label="설정 목차">
          {SECS.map((x, n) => <button key={x.id} className="sn-item" data-sec={x.id} aria-current={n === i ? "step" : undefined} onClick={() => goSec(n)}><span className="sn-n">{n + 1}</span>{x.t}</button>)}
        </nav>
        <div className="set-main">
          <section className="set-body setup" aria-labelledby="set-h">
            <p className="set-pos">{i + 1} / {SECS.length}</p>
            <h2 id="set-h">{sec.t}</h2><p className="lead">{sec.lead}</p>
            {body}
          </section>
          <div className="set-bar">
            <span className="grp-btns">
              {i > 0 && <button className="btn" data-act="sec-prev" aria-label={"이전: " + SECS[i - 1].t} onClick={() => goSec(i - 1)}>← <span className="sb-long">{SECS[i - 1].t}</span><span className="sb-short">이전</span></button>}
              {i < SECS.length - 1 && <button className="btn" data-act="sec-next" aria-label={"다음: " + SECS[i + 1].t} onClick={() => goSec(i + 1)}><span className="sb-long">{SECS[i + 1].t}</span><span className="sb-short">다음</span> →</button>}
            </span>
            <button className="btn primary" data-act="save" onClick={saveSetup}>저장하고 홈으로</button>
          </div>
        </div>
      </div>
    </>
  );
}
