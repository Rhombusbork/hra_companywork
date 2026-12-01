// 홈: 사용자가 칸을 옮기고·키우고·숨기고·색을 바꾸는 화면 (react-grid-layout)
// - "홈 편집" 을 누르거나 칸을 길게 누르면 편집 모드. 칸을 끌어 옮기고, 오른쪽 아래 모서리를 끌어 크기를 바꾼다.
// - 휴대폰에서 모서리 끌기가 번거로우면 칸의 "⋯" 에서 작게·넓게·크게·길게를 고른다.
// - 배치는 이 브라우저에만 저장된다 (설정과 같은 곳). "기본으로" 로 처음 배치로 돌린다.
import { useMemo, useRef, useState, useEffect, useCallback } from "react";
import { Responsive, WidthProvider } from "react-grid-layout";
import { useApp } from "./ctx.js";
import { catalog, mergedLayouts, BREAKPOINTS, COLS, ROW, GAP, px, SIZES, TONES, SHAPES } from "../lib/layout.js";
import { TileBody, tileLimit } from "./Tiles.jsx";
import { Header, Catbar, StaleNote, Footer, SampleNote } from "./Chrome.jsx";
import { Grid as GridIcon, Dots, Minus, Plus, CatIcon } from "./icons.jsx";
import { currentTheme, setTheme } from "../lib/theme.js";
import { shareSite } from "../lib/share.js";
import { track, variant, me, setMe } from "../lib/metrics.js";

const RGL = WidthProvider(Responsive);
const strip = (ls) => Object.fromEntries(Object.entries(ls).map(([bp, l]) => [bp, l.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }))]));

// 칸마다 기본 색: 마감은 파랑, 이번 주 수는 연하늘, 나머지는 흰색
const AUTO_TONE = {}; // 12/2 M1: 기본은 모두 흰 칸(색 덩어리 없음). 홈 편집에서 고른 색은 그대로

// 바로가기 줄 (12/1 D 시안): 장학·학식·학사·생활관·내 학과. 앱 아이콘처럼
function QuickRow() {
  const { P } = useApp();
  const items = [["scholar", "장학", "#c-scholar"], ["meal", "학식", "#c-meal"], ["haksa", "학사", "#c-haksa"], ["dorm", "생활관", "#c-dorm"],
    ["dept", "내 학과", P.depts.length ? "#c-dept" : "#dept"]];
  return (
    <nav className="quick-row" aria-label="바로가기">
      {items.map(([id, label, href]) => <a key={id} href={href} className={"q-" + id}><span className="q-ico"><CatIcon id={id} /></span>{label}</a>)}
    </nav>
  );
}

// 12/2 피드백: 칸에 다 들어가지 않는 글은 반쯤 잘려 보이지 않게 숨긴다 (아래 흐림 대신)
function fitTiles(root) {
  if (!root) return;
  root.querySelectorAll(".b-tile").forEach((tile) => {
    const tb = tile.getBoundingClientRect().bottom - 6;
    tile.querySelectorAll(".items > li").forEach((li) => {
      li.style.visibility = "";
      if (li.getBoundingClientRect().bottom > tb) li.style.visibility = "hidden";
    });
  });
}

// 다시 왔을 때: 지난번 들어온 뒤 새로 올라온 글이 몇 건인지 한 줄로 (내가 고른 것 안에서만)
function NewSince() {
  const { L, openItem } = useApp();
  if (!L.visitedBefore) return null;
  const fresh = L.sortItems(L.myItems().filter((it) => L.isNew(it)));
  if (!fresh.length) return <p className="new-since quiet">지난번 들어온 뒤 새 글은 없어요.</p>;
  return (
    <p className="new-since" role="status">
      <b>지난번 들어온 뒤 새 글 {fresh.length}건</b>
      {fresh.slice(0, 2).map((it) => <button key={it.id} className="ns-item" onClick={() => openItem(it.id)}>{it.title}</button>)}
      {fresh.length > 2 && <span className="ns-more">외 {fresh.length - 2}건은 아래 칸의 초록 점</span>}
    </p>
  );
}


// 홈 화면에 추가 + 친구에게 보내기 (12/1, 린스타트업 피드백 3·4번)
// 서버가 없어 진짜 푸시 알림은 못 보낸다. 대신 홈 화면 아이콘으로 열면 새 글 수가 맨 위에 뜬다.
const KEEP_KEY = "jnu-moa-keep-v1";
const standalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function KeepStrip() {
  const { D, P } = useApp();
  const [gone, setGone] = useState(() => { try { return !!localStorage.getItem(KEEP_KEY); } catch (e) { return false; } });
  const [how, setHow] = useState(false);
  const [msg, setMsg] = useState("");
  const [bip, setBip] = useState(() => window.__bip || null);
  useEffect(() => { const f = () => setBip(window.__bip); window.addEventListener("bip-ready", f); return () => window.removeEventListener("bip-ready", f); }, []);
  const v = variant();
  useEffect(() => { if (!gone && !standalone() && !me().keepSeen) { setMe({ keepSeen: 1 }); track("keep-shown-" + v); } }, [gone, v]);
  if (gone || standalone()) return null;
  const close = (why) => { if (why === "x") track("keep-close-" + v); try { localStorage.setItem(KEEP_KEY, "1"); } catch (e) {} setGone(true); };
  const add = () => {
    track("install-click-" + v);
    if (bip) { bip.prompt(); bip.userChoice.then((r) => { if (r.outcome === "accepted") { track("install-accept-" + v); close(); } }); window.__bip = null; setBip(null); }
    else setHow((v) => !v);
  };
  return (
    <section className="keep" aria-label="홈 화면에 두기">
      <div className="keep-row">
        {/* A/B 시험 (12/1): 같은 띠, 문구만 둘. 어느 쪽이 '홈 화면에 추가'를 더 누르게 하는지 본다 (19 혁신 회계) */}
        {v === "A" ? <p className="keep-t"><b>홈 화면에 두면 앱처럼 열려요</b><small>알림은 못 보내지만, 열 때마다 새 글 수가 맨 위에 떠요</small></p>
          : <p className="keep-t"><b>장학금 마감, 아이콘 하나로 확인해요</b><small>홈 화면에 두면 열 때마다 새 글과 가까운 마감이 맨 위에 떠요</small></p>}
        <div className="keep-btns">
          <button className="btn primary" data-act="install" onClick={add}>홈 화면에 추가</button>
          <button className="btn" data-act="share-site" onClick={() => { track("share-site-" + v); shareSite(D, P, setMsg); }}>친구에게 보내기</button>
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


// 추천 질문 (12/1, 린 스타트업): "괜찮아요?" 대신 "친구에게 추천하겠어요? 무엇이 걸려요?"
// 세 번째로 들어온 날부터 한 번만 묻는다. 답은 GoatCounter 에 숫자로만 (글로 쓰는 칸은 두지 않음: 개인 정보가 섞이지 않게)
const BLOCKS = [
  ["dept", "내 학과 공지가 적어요"], ["due", "마감일을 알기 어려워요"], ["push", "알림이 안 와요"],
  ["enough", "에타·학교 앱으로 충분해요"], ["setup", "설정이 번거로워요"], ["many", "글이 너무 많아요"],
  ["meal", "학식 정보가 부족해요"], ["trust", "공식이 아니라 믿기 어려워요"],
];
function AskRecommend() {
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

export function Home() {
  const { D, P, L, update } = useApp();
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(null);      // 옵션을 연 칸 id
  const [adding, setAdding] = useState(false); // 숨긴 칸 꺼내기 창
  const [bp, setBp] = useState("sm");
  const [theme, setThemeState] = useState(currentTheme);
  const home = P.home || { layouts: null, hidden: [], look: {} };

  const widgets = useMemo(() => catalog(D, P, L), [D, P, L]);
  const layouts = useMemo(() => mergedLayouts(widgets, home.layouts, home.hidden), [widgets, home.layouts, home.hidden]);
  const shown = widgets.filter((w) => !home.hidden.includes(w.id));
  const hiddenW = widgets.filter((w) => home.hidden.includes(w.id));
  const cur = layouts[bp] || [];
  // 같은 글이 두 칸에 안 보이게 (옛 판과 같음): 학과·키워드 칸의 글은 모두, 분류 칸은 그 칸에 보이는 만큼을 뒤 칸에서 뺀다.
  // 순서는 칸 목록 순서(학과 → 키워드 → 모두에게 필요한 것 → 가까운 것 → 그 밖)
  const usedFor = useMemo(() => {
    const out = {}, used = new Set();
    for (const w of shown) {
      if (w.id !== "dept" && w.id !== "kw" && !w.cat) continue;
      out[w.id] = new Set(used);
      if (w.id === "dept") L.deptItems().forEach((it) => used.add(it.id));
      else if (w.id === "kw") L.kwItems(out[w.id]).forEach((it) => used.add(it.id));
      else {
        const l = cur.find((x) => x.i === w.id);
        L.catItems(w.cat, out[w.id]).slice(0, tileLimit(w, px(l ? l.h : w.def[bp][1]), L)).forEach((it) => used.add(it.id));
      }
    }
    return out;
  }, [L, shown, cur, bp]);

  const saveLayouts = (all) => update((p) => { p.home = { ...p.home, layouts: strip(all) }; });
  // 사용자가 끌기·크기 바꾸기를 마쳤을 때만 저장한다 (화면이 스스로 다시 맞출 때는 저장하지 않음 → '기본으로'가 유지됨)
  const onStop = (layout) => saveLayouts({ ...layouts, [bp]: layout });

  const setSize = (id, s) => {
    const all = { ...layouts };
    all[bp] = all[bp].map((l) => (l.i === id ? { ...l, w: Math.min(s.w, COLS[bp]), h: s.h } : l));
    saveLayouts(all); setMenu(null);
  };
  const hide = (id) => { update((p) => { p.home = { ...p.home, hidden: [...new Set([...(p.home.hidden || []), id])] }; }); setMenu(null); };
  const unhide = (id) => update((p) => { p.home = { ...p.home, hidden: (p.home.hidden || []).filter((x) => x !== id) }; });
  const setLook = (id, k, v) => update((p) => { const look = { ...(p.home.look || {}) }; look[id] = { ...(look[id] || {}), [k]: v }; p.home = { ...p.home, look }; });
  const reset = () => { update((p) => { p.home = { layouts: null, hidden: ["count"], look: {} }; }); setMenu(null); };

  // 칸을 길게 누르면 편집 모드 (아이폰처럼)
  const press = useRef(null);
  const swallowClick = useRef(false);
  const onDown = (e) => {
    if (editing || e.button > 0) return;
    const sx = e.clientX, sy = e.clientY;
    press.current = { sx, sy, t: setTimeout(() => { press.current = null; swallowClick.current = true; setEditing(true); try { navigator.vibrate && navigator.vibrate(12); } catch (err) {} }, 550) };
  };
  const cancelPress = (e) => {
    if (!press.current) return;
    if (e && e.type === "pointermove" && Math.hypot(e.clientX - press.current.sx, e.clientY - press.current.sy) < 8) return;
    clearTimeout(press.current.t); press.current = null;
  };
  const onClickCapture = (e) => { if (swallowClick.current) { e.preventDefault(); e.stopPropagation(); swallowClick.current = false; } };

  useEffect(() => {
    if (!editing) { setMenu(null); setAdding(false); }
    const k = (e) => { if (e.key === "Escape" && editing) { if (menu) setMenu(null); else setEditing(false); } };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [editing, menu]);

  const gridRef = useRef(null);
  useEffect(() => {
    const f = () => fitTiles(gridRef.current);
    const id = requestAnimationFrame(f);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(f) : null;
    if (ro && gridRef.current) ro.observe(gridRef.current);
    return () => { cancelAnimationFrame(id); if (ro) ro.disconnect(); };
  });
  const lookOf = (id) => ({ tone: "auto", shape: "flat", ...(home.look[id] || {}) });

  return (
    <>
      <Header home />
      <StaleNote />
      <Catbar current="home" />
      <QuickRow />
      <NewSince />
      <AskRecommend />
      {!P.depts.length && <div className="dept-banner"><span>내 학과를 넣으면 학과 공지가 맨 위에 떠요</span><a className="btn primary" href="#dept">학과 넣기</a></div>}

      <div className={"edit-bar" + (editing ? " on" : "")}>
        {editing ? (
          <>
            <span className="edit-msg">칸을 끌어 옮기고, 오른쪽 아래 모서리를 끌어 크기를 바꿔요</span>
            <span className="edit-acts">
              <span className="theme-seg" role="group" aria-label="화면 모드">
                {[["light", "일반"], ["dark", "다크"]].map(([v, lbl]) => (
                  <button key={v} className={theme === v ? "on" : ""} aria-pressed={theme === v} onClick={() => { setTheme(v); setThemeState(v); }}>{lbl}</button>
                ))}
              </span>
              <button className="btn" onClick={() => setAdding((v) => !v)} aria-expanded={adding}><Plus /> 칸 추가{hiddenW.length ? ` ${hiddenW.length}` : ""}</button>
              <button className="btn link" onClick={reset}>기본으로</button>
              <button className="btn primary" onClick={() => setEditing(false)}>완료</button>
            </span>
          </>
        ) : (
          <button className="edit-open" onClick={() => setEditing(true)}><GridIcon /> 홈 편집</button>
        )}
      </div>
      {editing && adding && (
        <div className="add-panel" role="region" aria-label="숨긴 칸">
          {hiddenW.length ? hiddenW.map((w) => <button key={w.id} className="chip" onClick={() => unhide(w.id)}><Plus /> {w.title}</button>)
            : <p className="hint">숨긴 칸이 없어요. 칸 왼쪽 위의 − 를 누르면 여기로 와요.</p>}
        </div>
      )}

      <div ref={gridRef} className={"home-grid" + (editing ? " editing" : "")} onClickCapture={onClickCapture}>
        <RGL
          className="layout"
          layouts={layouts}
          breakpoints={BREAKPOINTS}
          cols={COLS}
          rowHeight={ROW}
          margin={[GAP, GAP]}
          containerPadding={[0, 0]}
          compactType="vertical"
          isDraggable={editing}
          isResizable={editing}
          resizeHandles={["se"]}
          draggableCancel=".tile-ctl, .tile-menu"
          onDragStop={onStop}
          onResizeStop={onStop}
          onBreakpointChange={(b) => setBp(b)}
          useCSSTransforms
        >
          {shown.map((w) => {
            const l = cur.find((x) => x.i === w.id) || { w: 2, h: 3 };
            const lk = lookOf(w.id);
            const tone = lk.tone === "auto" ? AUTO_TONE[w.id] || "white" : lk.tone;
            const list = w.id === "dept" || w.id === "kw" || !!w.cat;
            return (
              <div key={w.id} className="g-item" onPointerDown={onDown} onPointerMove={cancelPress} onPointerUp={cancelPress} onPointerCancel={cancelPress}>
                <section className={`b-tile w-${w.cat ? "c-" + w.cat.id : w.id} tile-${w.cat ? "cat" : w.id} tone-${tone} shape-${lk.shape}${list ? " is-list" : ""}${w.id === "dept" ? " is-main" : ""} w${l.w}`} aria-label={w.title}>
                  <TileBody w={w} hPx={px(l.h)} used={usedFor[w.id]} />
                </section>
                {editing && <div className="edit-cover" aria-hidden="true" />}
                {editing && (
                  <>
                    <button className="tile-ctl tile-hide" aria-label={`${w.title} 칸 숨기기`} onClick={() => hide(w.id)}><Minus /></button>
                    <button className="tile-ctl tile-more" aria-label={`${w.title} 칸 크기·색`} aria-expanded={menu === w.id} onClick={() => setMenu(menu === w.id ? null : w.id)}><Dots /></button>
                  </>
                )}
                {editing && menu === w.id && (
                  <div className="tile-menu" role="dialog" aria-label={`${w.title} 꾸미기`}>
                    <p className="tm-t">{w.title}<small>{w.size}</small></p>
                    {w.hint && <p className="tm-hint">{w.hint}</p>}
                    <div className="tm-row"><span>크기</span><div className="tm-opts">
                      {SIZES.filter((s) => !s.lgOnly || bp === "lg").filter((s) => s.w >= w.min.w && s.h >= w.min.h).map((s) => (
                        <button key={s.id} className={l.w === Math.min(s.w, COLS[bp]) && l.h === s.h ? "on" : ""} onClick={() => setSize(w.id, s)}>{s.label}</button>
                      ))}
                    </div></div>
                    <div className="tm-row"><span>색</span><div className="tm-opts">
                      {TONES.map((t) => <button key={t.id} className={lk.tone === t.id ? "on" : ""} onClick={() => setLook(w.id, "tone", t.id)}><i className={"sw sw-" + (t.id === "auto" ? AUTO_TONE[w.id] || "white" : t.id)} />{t.label}</button>)}
                    </div></div>
                    <div className="tm-row"><span>모양</span><div className="tm-opts">
                      {SHAPES.map((s) => <button key={s.id} className={lk.shape === s.id ? "on" : ""} onClick={() => setLook(w.id, "shape", s.id)}>{s.label}</button>)}
                    </div></div>
                    <div className="tm-foot"><button className="btn link" onClick={() => hide(w.id)}>이 칸 숨기기</button><button className="btn" onClick={() => setMenu(null)}>닫기</button></div>
                  </div>
                )}
              </div>
            );
          })}
        </RGL>
        {!shown.length && <p className="empty">모든 칸을 숨겼어요. 위의 ‘칸 추가’에서 다시 꺼낼 수 있어요.</p>}
      </div>
      <SampleNote />
      {/* 12/2 M1: 홈 화면에 추가 띠와 숨김 안내는 내용 아래로 (첫 화면은 내 것부터) */}
      <KeepStrip />
      {L.eligHiddenCount() > 0 && <p className="elig-note">내게 해당하지 않는 글 {L.eligHiddenCount()}개를 숨겼어요 (다른 학과 전용·교직원 채용 등). <a href="#setup">나의 조건</a></p>}
      <Footer />
    </>
  );
}
