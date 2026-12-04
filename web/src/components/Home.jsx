// 홈 (h 판, 12/2 · 23 문서 2절): 칸이 내용만큼 늘어나는 카드 목록.
// - 휴대폰 한 줄에 하나, 넓은 화면 두 칸씩. 한 줄의 두 칸은 높이를 맞추고 "모두 보기"는 칸 맨 아래.
// - 같은 글이 두 칸에 나오지 않게 위 칸에 나온 글은 아래 칸에서 뺀다 (F22).
// - '홈 편집': 순서 위·아래, 숨기기·꺼내기, 일반·다크. 배치는 이 브라우저에만 저장된다.
import { useMemo, useState, useEffect } from "react";
import { useApp } from "./ctx.js";
import { catalog, orderOf } from "../lib/layout.js";
import { HCard, More, CalCard, DueCard, MealCard, ScholCard, DeptBlock, CatBlock, scholGroups, deptBoardsName, condSummary } from "./Tiles.jsx";
import { Header, Catbar, StaleNote, Footer } from "./Chrome.jsx";
import { ItemRow } from "./ItemRow.jsx";
import { diffDays, cleanTitle, md } from "../lib/util.js";
import { TodayClasses } from "./Timetable.jsx";
import { Grid as GridIcon, Minus, Plus, Star } from "./icons.jsx";
import { currentTheme, setTheme } from "../lib/theme.js";
import { shareSite } from "../lib/share.js";
import { track, variant, me, setMe } from "../lib/metrics.js";

export const LIMIT = { dept: 5, due: 5, kw: 4, cat: 4 };

// 다시 왔을 때: 지난번 들어온 뒤 새로 올라온 글 (있을 때만, F7: 없다는 말은 뺌)
export function NewSince() {
  const { L, openItem } = useApp();
  if (!L.visitedBefore) return null;
  const fresh = L.sortItems(L.myItems().filter((it) => L.isNew(it)));
  if (!fresh.length) return null;
  return (
    <p className="new-since" role="status">
      <b>지난번 들어온 뒤 새 글 {fresh.length}건</b>
      {fresh.slice(0, 2).map((it) => <button key={it.id} className="ns-item" onClick={() => openItem(it.id)}>{it.title}</button>)}
      {fresh.length > 2 && <span className="ns-more">나머지는 아래 칸에서 ‘새 글’ 표시로</span>}
    </p>
  );
}

// 홈 화면에 추가 + 친구에게 보내기 (기본 판 12/1 그대로, A/B 문구 시험 중)
const KEEP_KEY = "jnu-moa-keep-v1";
const standalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
// PC(마우스 + 넓은 화면)에선 '홈 화면에 추가' 띠를 띄우지 않는다. 휴대폰에선 한 줄로 작게 (12/2 밤: 첫 화면 1/4을 차지)
const bigScreen = () => { try { return matchMedia("(min-width: 900px) and (pointer: fine)").matches; } catch (e) { return false; } };
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export function KeepStrip() {
  const { D, P } = useApp();
  const [gone, setGone] = useState(() => { try { return !!localStorage.getItem(KEEP_KEY); } catch (e) { return false; } });
  const [how, setHow] = useState(false);
  const [msg, setMsg] = useState("");
  const [bip, setBip] = useState(() => window.__bip || null);
  useEffect(() => { const f = () => setBip(window.__bip); window.addEventListener("bip-ready", f); return () => window.removeEventListener("bip-ready", f); }, []);
  const v = variant();
  useEffect(() => { if (!gone && !standalone() && !me().keepSeen) { setMe({ keepSeen: 1 }); track("keep-shown-" + v); } }, [gone, v]);
  if (gone || standalone() || bigScreen()) return null;
  const close = (why) => { if (why === "x") track("keep-close-" + v); try { localStorage.setItem(KEEP_KEY, "1"); } catch (e) {} setGone(true); };
  const add = () => {
    track("install-click-" + v);
    if (bip) { bip.prompt(); bip.userChoice.then((r) => { if (r.outcome === "accepted") { track("install-accept-" + v); close(); } }); window.__bip = null; setBip(null); }
    else setHow((x) => !x);
  };
  return (
    <section className="keep" aria-label="홈 화면에 두기">
      <div className="keep-row">
        {v === "A" ? <p className="keep-t"><b>홈 화면에 두면 앱처럼 열려요</b></p>
          : <p className="keep-t"><b>장학 마감, 아이콘 하나로 확인해요</b></p>}
        <div className="keep-btns">
          <button className="btn primary" data-act="install" onClick={add}>홈 화면에 추가</button>
          <button className="btn keep-share" data-act="share-site" aria-label="친구에게 보내기" onClick={() => { track("share-site-" + v); shareSite(D, P, setMsg); }}>공유</button>
          <button className="x" aria-label="닫기" onClick={() => close("x")}>×</button>
        </div>
      </div>
      {how && (isIOS()
        ? <p className="keep-how">아이폰 사파리: 아래쪽 <b>공유</b> 버튼(네모에 위 화살표) → <b>홈 화면에 추가</b> → <b>추가</b>. 카카오톡 안에서 열었으면 먼저 오른쪽 아래 ⋯ → <b>다른 브라우저로 열기</b>.</p>
        : <p className="keep-how">안드로이드 크롬: 오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b>(또는 <b>앱 설치</b>). 삼성 인터넷: 아래 <b>≡</b> → <b>현재 페이지 추가</b> → <b>홈 화면</b>. PC 크롬은 주소창 오른쪽의 설치 아이콘.</p>)}
      {msg && <p className="hint keep-msg" role="status">{msg}</p>}
    </section>
  );
}

// 추천 질문 (기본 판 12/1 그대로)
const BLOCKS = [
  ["dept", "내 학과 공지가 적어요"], ["due", "마감일을 알기 어려워요"], ["push", "알림이 안 와요"],
  ["enough", "에타·학교 앱으로 충분해요"], ["setup", "설정이 번거로워요"], ["many", "글이 너무 많아요"],
  ["meal", "학식 정보가 부족해요"], ["trust", "공식이 아니라 믿기 어려워요"],
];
export function AskRecommend() {
  const m = me();
  const [step, setStep] = useState(m.days >= 3 && !m.asked ? 0 : -1);
  const [ans, setAns] = useState(null);
  const [sel, setSel] = useState([]);
  if (step < 0) return null;
  const done = (why) => { setMe({ asked: why }); setStep(why === "sent" ? 2 : -1); };
  if (step === 2) return <section className="ask" role="status"><p className="ask-q">고마워요. 다음 판에서 고쳐 볼게요.</p><button className="x" aria-label="닫기" onClick={() => setStep(-1)}>×</button></section>;
  return (
    <section className="ask" aria-label="추천 질문">
      <button className="x" aria-label="닫기" onClick={() => { track("ask-close"); done("closed"); }}>×</button>
      {step === 0 ? <>
        <p className="ask-q">친구에게 제주대 모아보기를 추천하겠어요?</p>
        <div className="ask-btns">
          {[["yes", "추천할래요"], ["maybe", "글쎄요"], ["no", "아니요"]].map(([k, t]) => (
            <button key={k} className="btn" data-ask={k} onClick={() => { track("recommend-" + k); setAns(k); setStep(1); }}>{t}</button>
          ))}
        </div>
      </> : <>
        <p className="ask-q">{ans === "yes" ? "추천할 때 그래도 걸리는 게 있다면요?" : "추천하기 망설여지는 건 뭔가요?"} <small>여러 개 골라도 돼요</small></p>
        <div className="ask-btns">
          {BLOCKS.map(([k, t]) => (
            <button key={k} className={"chip" + (sel.includes(k) ? " on" : "")} aria-pressed={sel.includes(k)} data-block={k}
              onClick={() => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : s.concat(k)))}>{t}</button>
          ))}
        </div>
        <div className="ask-btns end">
          <button className="btn primary" data-ask="send" onClick={() => { (sel.length ? sel : ["none"]).forEach((k) => track("block-" + k)); done("sent"); }}>보내기</button>
        </div>
      </>}
    </section>
  );
}

// 칸마다 보여 줄 글을 위에서부터 정한다 (위 칸에 나온 글은 아래 칸에서 빠짐)
export function useHomeLists(order, byId) {
  const { L, P } = useApp();
  return useMemo(() => {
    const used = new Set(), out = {};
    const add = (arr) => arr.forEach((it) => used.add(it.id));
    const chipPick = (cat, arr) => { const sel = L.chipSel(cat.id); const ch = sel !== "all" && cat.chips && cat.chips.find((x) => x.id === sel); return ch && !ch.academic ? arr.filter((it) => L.chipHit(ch, it, cat)) : arr; };
    for (const id of order) {
      const w = byId[id]; if (!w) continue;
      if (id === "schol") { const sg = scholGroups(L); out.schol = sg; add(sg.shown); }
      else if (id === "dept") {
        const items = L.deptItems().filter((it) => !used.has(it.id)); out.dept = items;
        const sel = L.chipSel("dept"); add((sel === "all" ? items : items.filter((it) => it._tags.includes(sel))).slice(0, LIMIT.dept));
      } else if (id === "due") { const all = L.soonList(); const items = all.filter((it) => !used.has(it.id)).slice(0, LIMIT.due); out.due = { items, total: all.length }; add(items); }
      else if (id === "kw") { const items = L.kwItems(used); out.kw = items; add(items.slice(0, LIMIT.kw)); }
      else if (w.cat) {
        // 홈 칸엔 마감이 지났거나 모집이 끝난 글을 넣지 않는다 (분류 화면에는 남김). 건수는 분류 화면과 같게 전체로 센다
        const full = L.catItems(w.cat);
        const items = full.filter((it) => !used.has(it.id) && !it._closed && !(it.deadline && it.deadline < L.T));
        out[id] = items; out[id + ":all"] = full; add(chipPick(w.cat, items).slice(0, LIMIT.cat));
      }
    }
    return out;
  }, [L, P, order, byId]);
}

export function Card({ w, lists }) {
  const { D, L, P } = useApp();
  switch (w.id) {
    case "meal": return <MealCard />;
    case "schol": return <ScholCard sg={lists.schol} />;
    case "due": return <DueCard items={lists.due.items} total={lists.due.total} />;
    case "cal": return <CalCard />;
    case "dept": {
      const n = lists.dept.length;
      return <HCard id="dept" title="내 학과" desc={deptBoardsName(L, D)} foot={n > LIMIT.dept ? <More href="#c-dept">내 학과 글 {n}건 모두 보기</More> : null}><DeptBlock items={lists.dept} limit={LIMIT.dept} /></HCard>;
    }
    case "kw": {
      const n = lists.kw.length;
      return <HCard id="kw" title="내 키워드" desc={P.kwIn.join(", ")} foot={n > LIMIT.kw ? <More href="#c-kw">키워드 글 {n}건 모두 보기</More> : null}><CatBlock items={lists.kw} limit={LIMIT.kw} catId="kw" /></HCard>;
    }
    default: {
      const all = lists[w.id + ":all"] || lists[w.id];
      const n = all.length;
      return <HCard id={"cat-" + w.cat.id} title={w.cat.label} desc={w.cat.desc} foot={n > Math.min(LIMIT.cat, lists[w.id].length) ? <More href={"#c-" + w.cat.id}>{w.cat.label} 글 {n}건 모두 보기</More> : null}>
        <CatBlock cat={w.cat} items={lists[w.id]} countFrom={all} limit={LIMIT.cat} catId={w.cat.id} /></HCard>;
    }
  }
}

// 넓은 화면(760px~)은 두 줄기. 격자로 두 칸씩 짝지으면 짧은 칸 아래가 크게 비어서(12/2 밤 PC '가까운 마감'),
// 칸을 왼쪽·오른쪽 줄기에 번갈아 쌓는다. 순서는 그대로(왼쪽 1·3·5, 오른쪽 2·4·6), 저절로 바뀌지 않는다
function useWide() {
  const q = "(min-width: 760px)";
  const [w, setW] = useState(() => { try { return matchMedia(q).matches; } catch (e) { return false; } });
  useEffect(() => { let m; try { m = matchMedia(q); } catch (e) { return; } const f = () => setW(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return w;
}

// 12/3 홈: 칸 여러 개 대신 공지 목록 하나 (친구 피드백 "학교 공지, 과 공지, 제주 공지 이렇게 되니까").
// 위에 고르기 줄(전체·학교·내 학과·제주·대외), 아래는 새 글부터. 칸 홈(HomeCards)은 남겨 두지만 쓰지 않는다.
const SCHOOL_SRC = ["jnu", "intl", "library", "clip", "jedaero", "dormitory"];
const OUT_SRC = ["youth", "jiles", "ontong", "wevity"];
export const KIND = { school: "학교", dept: "학과", out: "제주·대외" };
export const FEEDS = [["all", "전체"], ["school", "학교"], ["dept", "내 학과"], ["out", "제주·대외"]];
export const PAGE = 20;
const byNew = (a, b) => (b.date || "").localeCompare(a.date || "") || (b.first_seen || "").localeCompare(a.first_seen || "");

export function useFeed() {
  const { D, P, L } = useApp();
  return useMemo(() => {
    const school = D.items.filter((it) => SCHOOL_SRC.includes(it.source) && (it.source !== "dormitory" || P.dorm) && L.visible(it));
    const out = D.items.filter((it) => OUT_SRC.includes(it.source) && L.visible(it));
    const dept = L.deptItems();
    school.forEach((it) => (it._kind = "school")); out.forEach((it) => (it._kind = "out")); dept.forEach((it) => (it._kind = "dept"));
    // 학교 본부 글이 내 학과 목록에도 들 수 있다(졸업요건·어학 등) → '전체'에 두 번 들어가 같은 key 로 화면이 꼬였다 (12/4). 학과 쪽 하나만
    const seen = new Set();
    const all = [...dept, ...school, ...out].filter((it) => !seen.has(it.id) && seen.add(it.id));
    return { all: all.sort(byNew), school: school.sort(byNew), dept: dept.slice().sort(byNew), out: out.sort(byNew) };
  }, [D, P, L]);
}

// 12/4 파란 디자인: 보기 탭 (전체 / 내 맞춤만 / 마감임박). 아래 고르기 칩(학교·내 학과·제주·대외)과 같이 걸린다
//   내 맞춤 = 내 학과 글 + 대상 조건이 다 맞는 글(내 해당), 마감임박 = 7일 안에 마감 (모집 끝난 글 뺌)
export const VIEWS = [["all", "전체"], ["mine", "내 맞춤만"], ["soon", "마감임박"]];
export function viewFilter(L, v) {
  if (v === "mine") return (it) => it._kind === "dept" || L.elig(it).state === "yes";
  if (v === "soon") return (it) => { if (it._closed || !it.deadline) return false; const d = diffDays(it.deadline, L.TODAY); return d >= 0 && d <= 7; };
  return () => true;
}

// 맨 위: 왼쪽 글(제목·한 줄 설명·'내 맞춤 조건 설정') + 오른쪽 내 맞춤 요약 카드. 휴대폰은 위아래로 쌓인다
function Hero({ soonN }) {
  const { P, L, openBm } = useApp();
  const boards = L.myBoards();
  const cond = condSummary(P.me);
  const sch = L.scholItems(false).filter((it) => L.elig(it).state === "yes").length;
  const nBm = Object.keys(P.bm || {}).length;
  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="hero-text">
        <p className="hero-eyebrow">제주대 공지·장학·행사를 한곳에</p>
        <h2 id="hero-h">내 조건에 맞는 글만{" "}<br />골라서 봐요</h2>
        <p className="hero-desc">학교·학과·제주 공지를 모아 두고, 학과와 조건을 넣으면 나에게 해당하는 글을 먼저 보여 줘요.</p>
        <div className="hero-cta">
          <a className="btn hero-btn" href="#setup" data-act="hero-setup">내 맞춤 조건 설정</a>
          <a className="hero-link" href="#c-scholar">내 장학 보기 <span aria-hidden="true">›</span></a>
        </div>
      </div>
      <div className="hero-card" aria-label="내 맞춤 요약">
        <div className="hc2-head"><b>내 맞춤 요약</b><a href="#setup" className="hc2-edit">수정</a></div>
        <dl className="hc2-rows">
          <div className={"hc2-row" + (boards.length ? "" : " dept-nudge")}>
            <dt>내 학과</dt>
            <dd>{boards.length ? boards.map((b) => b.label).join(" · ") : <a href="#dept" className="hc2-add">학과 넣기</a>}</dd>
          </div>
          <div className="hc2-row"><dt>내 조건</dt><dd>{cond || <a href="#setup" className="hc2-add">조건 넣기</a>}</dd></div>
        </dl>
        <div className="hc2-stats">
          <a href="#c-scholar" className="hc2-stat"><b>{sch}</b><span>내 해당 장학</span></a>
          <a href="#home" className="hc2-stat" onClick={(e) => { e.preventDefault(); const el = document.getElementById("soon-h"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }}><b>{soonN}</b><span>이번 주 마감</span></a>
          <button type="button" className="hc2-stat" onClick={openBm}><b>{nBm}</b><span>북마크</span></button>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const { P, L, ui, setUi, openItem, openBm } = useApp();
  const feed = useFeed();
  const tab = ui.feed || "all";
  const view = ui.feedView || "all";
  const [n, setN] = useState(PAGE);
  useEffect(() => setN(PAGE), [tab, view]);
  const soonAll = L.soonList();
  const soon = soonAll.slice(0, 3);   // 이번 주 마감: 고르기 줄 위, 늘 보임
  // 위 '이번 주 마감'에 나온 글은 아래 목록에서 뺀다 (F22: 홈에 같은 글 두 번 X)
  const soonIds = new Set(soon.map((it) => it.id));
  const base = feed[tab].filter((it) => !soonIds.has(it.id));
  const vCount = Object.fromEntries(VIEWS.map(([k]) => [k, base.filter(viewFilter(L, k)).length]));
  const list = base.filter(viewFilter(L, view));
  if (view === "soon") list.sort((a, b) => a.deadline.localeCompare(b.deadline));   // 마감임박은 마감이 가까운 순
  const noDept = !P.depts.length;
  const nBm = Object.keys(P.bm || {}).length;
  return (
    <>
      <Header />
      <StaleNote />
      <Hero soonN={soonAll.length} />
      <TodayClasses />
      {soon.length > 0 && (
        // 가운데 정렬 띠: 제목·한 줄 설명 가운데, 아래 마감 글 세 개를 같은 너비 세 칸으로
        <section className="soon due-band" aria-labelledby="soon-h" style={{ "--n": soon.length }}>
          <p className="sec-eyebrow">마감 임박</p>
          <h2 id="soon-h">이번 주 마감</h2>
          <p className="db-lead">7일 안에 마감되는 글 {soonAll.length}건 중 가장 가까운 {soon.length}건이에요</p>
          <ol>
            {soon.map((it) => {
              const d = diffDays(it.deadline, L.TODAY);
              return (
                <li key={it.id}>
                  <a href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}>
                    <span className="db-d">{d === 0 ? "오늘" : "D-" + d}</span>
                    <span className="db-t">{cleanTitle(it.title)}</span>
                    <span className="db-s">{KIND[it._kind] || ""}{it._kind ? " · " : ""}{L.srcOf(it)}</span>
                    <span className="db-date">{md(it.deadline)} 마감</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <div className="feed-head">
        <div className="fh-tt">
          <h2>공지 모아보기</h2>
          <p>새로 올라온 글부터 보여 줘요</p>
        </div>
        <button className="fh-bm" data-act="bm-open-feed" onClick={openBm}><Star on={nBm > 0} /> 북마크 <b>{nBm}</b></button>
      </div>
      <div className="feed-filter">
        <span className="seg view-tabs" role="group" aria-label="보기">
          {VIEWS.map(([k, l]) => (
            <button key={k} className={view === k ? "on" : ""} aria-pressed={view === k} data-view={k} onClick={() => setUi({ feedView: k })}>{l}<span className="n">{vCount[k]}</span></button>
          ))}
        </span>
        <div className="feed-tabs" role="tablist" aria-label="공지 고르기">
          {FEEDS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={"ft k-" + k} data-feed={k} onClick={() => setUi({ feed: k })}>
              {l}{k !== "all" && !(k === "dept" && noDept) && <span className="ft-n">{feed[k].length}</span>}
            </button>
          ))}
        </div>
      </div>
      <NewSince />
      <section className="feed" aria-label={FEEDS.find(([k]) => k === tab)[1] + " 공지"}>
        {list.length ? (
          <ul className="items">{list.slice(0, n).map((it) => <ItemRow key={it.id} it={it} showKind={tab === "all"} />)}</ul>
        ) : (
          <p className="empty">{view === "mine" ? (noDept ? "학과를 넣으면 학과 게시판 글이 여기에 모여요." : "내 학과 글이나 조건이 맞는 글이 아직 없어요.")
            : view === "soon" ? "7일 안에 마감되는 글이 더는 없어요. 위 ‘이번 주 마감’을 봐 주세요."
            : tab === "dept" ? "학과를 넣으면 학과 게시판 글이 여기에 모여요." : "아직 올라온 글이 없어요."}</p>
        )}
        {list.length > n && <button className="btn more-btn" data-act="feed-more" onClick={() => setN((x) => x + PAGE)}>{Math.min(PAGE, list.length - n)}건 더 보기</button>}
      </section>
      <KeepStrip />
      <AskRecommend />
      <Footer />
    </>
  );
}

function HomeCards() {
  const { D, P, L, update, setUi } = useApp();
  const [editing, setEditing] = useState(false);
  const [theme, setThemeState] = useState(currentTheme);
  const home = P.home || {};
  const hidden = home.hidden || [];
  const widgets = useMemo(() => catalog(D, P, L), [D, P, L]);
  const byId = useMemo(() => Object.fromEntries(widgets.map((w) => [w.id, w])), [widgets]);
  const order = useMemo(() => orderOf(widgets, home.order), [widgets, home.order]);
  const shownOrder = useMemo(() => order.filter((id) => !hidden.includes(id)), [order, hidden]);
  const lists = useHomeLists(shownOrder, byId);
  const hiddenW = widgets.filter((w) => hidden.includes(w.id));

  const saveOrder = (o) => update((p) => { p.home = { ...(p.home || {}), order: o }; });
  const move = (id, dir) => {
    const o = shownOrder.slice(), i = o.indexOf(id), j = i + dir;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    saveOrder([...o, ...order.filter((x) => hidden.includes(x))]);
  };
  const hide = (id) => update((p) => { p.home = { ...(p.home || {}), hidden: [...new Set([...(p.home?.hidden || []), id])] }; });
  const unhide = (id) => update((p) => { p.home = { ...(p.home || {}), hidden: (p.home?.hidden || []).filter((x) => x !== id) }; });
  const reset = () => update((p) => { p.home = { ...(p.home || {}), order: null, hidden: (p.home?.hidden || []).filter((x) => !widgets.some((w) => w.id === x)) }; });
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape" && editing) setEditing(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [editing]);
  const hiddenN = L.eligHiddenCount();
  const twoCol = useWide();

  return (
    <>
      <Header />
      <StaleNote />
      <Catbar current="home" />
      <NewSince />
      <KeepStrip />
      <AskRecommend />
      {!P.depts.length && <div className="dept-banner"><span>내 학과를 넣으면 학과 공지가 위쪽에 떠요</span><a className="btn primary" href="#dept">학과 넣기</a></div>}

      <div className={"edit-bar" + (editing ? " on" : "")}>
        {editing ? (
          <>
            <span className="edit-msg">칸 위의 ↑ ↓ 로 순서를 바꾸고, ‘숨기기’로 감춰요</span>
            <span className="edit-acts">
              <span className="seg theme-seg" role="group" aria-label="화면 모드">
                {[["light", "일반"], ["dark", "다크"]].map(([v, lbl]) => (
                  <button key={v} className={theme === v ? "on" : ""} aria-pressed={theme === v} onClick={() => { setTheme(v); setThemeState(v); }}>{lbl}</button>
                ))}
              </span>
              <button className="btn link" onClick={reset}>처음 순서로</button>
              <button className="btn primary" data-act="edit-done" onClick={() => setEditing(false)}>완료</button>
            </span>
          </>
        ) : (
          <button className="edit-open" data-act="edit-open" onClick={() => setEditing(true)}><GridIcon /> 홈 편집</button>
        )}
      </div>
      {editing && hiddenW.length > 0 && (
        <div className="add-panel" role="region" aria-label="숨긴 칸">
          <span className="ap-k">숨긴 칸</span>
          {hiddenW.map((w) => <button key={w.id} className="chip" onClick={() => unhide(w.id)}><Plus /> {w.title}</button>)}
        </div>
      )}

      <div className={"hgrid" + (editing ? " editing" : "") + (twoCol ? " two" : "")}>
        {(twoCol ? [shownOrder.filter((_, i) => i % 2 === 0), shownOrder.filter((_, i) => i % 2 === 1)] : [shownOrder]).map((colIds, ci) => <div key={ci} className="hcol">{colIds.map((id) => {
          const i = shownOrder.indexOf(id);
          const w = byId[id];
          return (
            <div key={id} className={"hcell" + (w.wide ? " wide" : "")}>
              {editing && (
                <div className="cell-ctl" role="group" aria-label={w.title + " 칸 옮기기·숨기기"}>
                  <span>
                    <button className="icon-btn sq" aria-label={`${w.title} 위로`} disabled={i === 0} onClick={() => move(id, -1)}>↑</button>
                    <button className="icon-btn sq" aria-label={`${w.title} 아래로`} disabled={i === shownOrder.length - 1} onClick={() => move(id, 1)}>↓</button>
                    <button className="btn cc-hide" aria-label={`${w.title} 숨기기`} onClick={() => hide(id)}><Minus /> 숨기기</button>
                  </span>
                </div>
              )}
              <Card w={w} lists={lists} />
            </div>
          );
        })}</div>)}
        {!shownOrder.length && <p className="empty">모든 칸을 숨겼어요. ‘홈 편집’에서 다시 꺼낼 수 있어요.</p>}
      </div>
      {hiddenN > 0 && <p className="elig-note">내 조건에 맞지 않는 글 {hiddenN}건(다른 학과 전용, 교직원 채용 등)은 숨겼어요. <a href="#setup" onClick={() => setUi({ setSec: "me" })}>조건 바꾸기</a></p>}
      <Footer />
    </>
  );
}
