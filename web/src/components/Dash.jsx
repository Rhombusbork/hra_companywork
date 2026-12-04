// j 판 홈 (12/4): 대시보드. creating-dashboards 스킬을 따름
//  1) 위: 대시보드 머리 — 제목·갱신 시각·새로 고침(+5분마다 확인), 모든 칸에 같이 걸리는 '고르기'(전체·학교·내 학과·제주·대외), 홈 편집
//  2) KPI 네 칸 — 기간 붙은 이름 / 큰 숫자 / 지난 기간과 비교 / 작은 막대(최근 흐름)
//  3) 칸(위젯) 격자 — 칸마다 같은 틀: 머리(제목·동작) · 내용 · 아래 '모두 보기'. 다시 받는 동안 뼈대(skeleton), 칸이 깨지면 그 칸만 '다시 시도'
//  4) 홈 편집 — 끌어 옮기기, 오른쪽 아래 모서리로 크기, 크기 단추(작게·보통·넓게·한 줄), 숨기기·꺼내기, 틀(기본·장학 먼저·한눈에), 처음 배치로
import { Component, useEffect, useMemo, useRef, useState } from "react";
import { Responsive, WidthProvider } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { useApp } from "./ctx.js";
import { catalog } from "../lib/layout.js";
import { BREAKPOINTS, COLS, ROW, GAP, SIZES, TEMPLATES, mergedLayouts, templateLayouts, stackOrder, strip } from "../lib/dash.js";
import { Header, StaleNote, Footer } from "./Chrome.jsx";
import { HCard, More, scholGroups } from "./Tiles.jsx";
import { ItemRow } from "./ItemRow.jsx";
import { TodayClasses } from "./Timetable.jsx";
import { Card, useHomeLists, useFeed, FEEDS, VIEWS, viewFilter, PAGE, KIND, NewSince, KeepStrip, AskRecommend } from "./Home.jsx";
import { Grid as GridIcon, Minus, Plus, Move } from "./icons.jsx";
import { diffDays, addDays, md, mdw, cleanTitle, WD, weekday } from "../lib/util.js";
import { track } from "../lib/metrics.js";

const RGL = WidthProvider(Responsive);
const KINDS = ["school", "dept", "out"];
const KIND_COLOR = { school: "var(--c-school)", dept: "var(--c-dept)", out: "var(--c-out)" };
const kindOk = (tab) => (it) => tab === "all" || it._kind === tab;

function useWide() {
  const q = "(min-width: 760px)";
  const [w, setW] = useState(() => { try { return matchMedia(q).matches; } catch (e) { return true; } });
  useEffect(() => { let m; try { m = matchMedia(q); } catch (e) { return; } const f = () => setW(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return w;
}

// ---------- 숫자 모으기 (KPI·흐름 그래프가 같이 씀) ----------
function useMetrics(feed, tab) {
  const { L, P } = useApp();
  return useMemo(() => {
    const T = L.T;
    const all = feed.all.filter(kindOk(tab));
    const byDay = (arr, day) => arr.filter((it) => (it.date || "").slice(0, 10) === day).length;
    const days14 = Array.from({ length: 14 }, (_, i) => addDays(T, i - 13));
    const daily = days14.map((d) => ({ d, n: byDay(all, d), k: Object.fromEntries(KINDS.map((k) => [k, byDay(all.filter((it) => it._kind === k), d)])) }));
    const sum = (a) => a.reduce((s, x) => s + x.n, 0);
    const week = sum(daily.slice(7)), prev = sum(daily.slice(0, 7));
    const tagged = new Map(feed.all.map((it) => [it.id, it._kind]));
    const soonAll = L.soonList().filter((it) => tab === "all" || tagged.get(it.id) === tab);
    const next7 = Array.from({ length: 8 }, (_, i) => addDays(T, i)).map((d) => ({ d, n: soonAll.filter((it) => it.deadline === d).length }));
    const sg = scholGroups(L);
    const schNew = sg.g.yes.filter((it) => diffDays(T, (it.date || it.first_seen || "").slice(0, 10)) < 7).length;
    const bmIds = Object.keys(P.bm || {});
    const bmOpen = bmIds.map((id) => L.findItem && L.findItem(id)).filter((it) => it && it.deadline && diffDays(it.deadline, L.TODAY) >= 0).length;
    return { daily, week, prev, soonAll, next7, sg, schNew, nBm: bmIds.length, bmOpen };
  }, [L, P, feed, tab]);
}

// ---------- 작은 그림 ----------
// 작은 막대(sparkline 대신 막대: 하루 건수라서 셀 수 있는 값). 마지막(오늘) 막대만 진하게
function MiniBars({ data, label }) {
  const max = Math.max(1, ...data.map((x) => x.n));
  const W = 112, H = 28, gap = 2, bw = (W - gap * (data.length - 1)) / data.length;
  return (
    <svg className="mini-bars" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}>
      {data.map((x, i) => {
        const h = x.n ? Math.max(3, (x.n / max) * H) : 1.5;
        return <rect key={x.d} x={i * (bw + gap)} y={H - h} width={bw} height={h} rx={Math.min(2, bw / 2)} className={i === data.length - 1 ? "now" : ""}><title>{md(x.d)} {x.n}건</title></rect>;
      })}
    </svg>
  );
}

function Delta({ now, prev, unit = "건", what }) {
  const d = now - prev;
  const dir = d > 0 ? "up" : d < 0 ? "down" : "flat";
  const pct = prev ? Math.round((d / prev) * 100) : null;
  return (
    <span className={"kpi-delta " + dir}>
      <span aria-hidden="true">{dir === "up" ? "▲" : dir === "down" ? "▼" : "–"}</span>
      {d === 0 ? "같아요" : `${Math.abs(d)}${unit}${pct != null ? ` (${d > 0 ? "+" : "−"}${Math.abs(pct)}%)` : ""}`}
      <small>{what}</small>
    </span>
  );
}

// ---------- KPI 칸 ----------
function Kpi({ label, period, value, unit, sub, spark, onClick, href, tone }) {
  const inner = (
    <>
      <span className="kpi-label">{label} <small>{period}</small></span>
      <span className="kpi-value"><b>{value}</b>{unit && <i>{unit}</i>}</span>
      <span className="kpi-sub">{sub}</span>
      {spark && <span className="kpi-spark">{spark}</span>}
    </>
  );
  const cls = "kpi" + (tone ? " " + tone : "");
  return href ? <a className={cls} href={href}>{inner}</a> : <button type="button" className={cls} onClick={onClick}>{inner}</button>;
}

function KpiRow({ m, setUi, openBm, scrollTo }) {
  const today = m.next7[0].n;
  return (
    <section className="kpis" aria-label="한눈에 보는 숫자">
      <Kpi label="새 글" period="최근 7일" value={m.week} unit="건"
        sub={<Delta now={m.week} prev={m.prev} what="지난 7일보다" />}
        spark={<MiniBars data={m.daily.slice(7)} label={"최근 7일 날마다 새 글: " + m.daily.slice(7).map((x) => `${md(x.d)} ${x.n}건`).join(", ")} />}
        onClick={() => { setUi({ feedView: "all" }); scrollTo("w-feed"); }} />
      <Kpi label="마감 임박" period="7일 안" value={m.soonAll.length} unit="건" tone={today ? "hot" : ""}
        sub={<span className="kpi-note">{today ? <><b>오늘 마감 {today}건</b></> : "오늘 마감은 없어요"}</span>}
        spark={<MiniBars data={m.next7} label={"앞으로 8일 날마다 마감: " + m.next7.map((x) => `${md(x.d)} ${x.n}건`).join(", ")} />}
        onClick={() => scrollTo("w-due")} />
      <Kpi label="내 해당 장학" period="마감 전" value={m.sg.g.yes.length} unit="건" href="#c-scholar"
        sub={<span className="kpi-note">{m.schNew ? <>이번 주 새로 <b>{m.schNew}건</b> · </> : ""}조건 확인 필요 {m.sg.g.unk.length}건</span>}
        spark={<Ratio yes={m.sg.g.yes.length} unk={m.sg.g.unk.length} />} />
      <Kpi label="북마크" period="모아 둔 글" value={m.nBm} unit="개" onClick={openBm}
        sub={<span className="kpi-note">{m.nBm ? `마감 남은 글 ${m.bmOpen}개` : "글의 ☆ 를 누르면 여기로 모여요"}</span>} />
    </section>
  );
}
function Ratio({ yes, unk }) {
  const t = yes + unk || 1;
  return (
    <span className="ratio" role="img" aria-label={`내 해당 ${yes}건, 조건 확인 필요 ${unk}건`}>
      <i style={{ width: (yes / t) * 100 + "%" }} className="r-yes" /><i style={{ width: (unk / t) * 100 + "%" }} className="r-unk" />
    </span>
  );
}

// ---------- 칸: 공지 모아보기 ----------
function FeedWidget({ feed, tab }) {
  const { L, P, ui, setUi } = useApp();
  const view = ui.feedView || "all";
  const [n, setN] = useState(PAGE);
  useEffect(() => setN(PAGE), [tab, view]);
  const base = feed[tab];
  const vCount = Object.fromEntries(VIEWS.map(([k]) => [k, base.filter(viewFilter(L, k)).length]));
  const list = base.filter(viewFilter(L, view));
  if (view === "soon") list.sort((a, b) => a.deadline.localeCompare(b.deadline));
  const noDept = !P.depts.length;
  const seg = (
    <span className="seg view-tabs" role="group" aria-label="보기">
      {VIEWS.map(([k, l]) => <button key={k} className={view === k ? "on" : ""} aria-pressed={view === k} data-view={k} onClick={() => setUi({ feedView: k })}>{l}<span className="n">{vCount[k]}</span></button>)}
    </span>
  );
  return (
    <HCard id="feed" title="공지 모아보기" desc={FEEDS.find(([k]) => k === tab)[1] + " · 새로 올라온 글부터"} action={seg}
      foot={list.length > n ? <button className="btn link" data-act="feed-more" onClick={() => setN((x) => x + PAGE)}>{Math.min(PAGE, list.length - n)}건 더 보기</button> : null}>
      {list.length ? <ul className="items">{list.slice(0, n).map((it) => <ItemRow key={it.id} it={it} showKind={tab === "all"} />)}</ul>
        : <p className="empty">{view === "mine" ? (noDept ? "학과를 넣으면 학과 게시판 글이 여기에 모여요." : "내 학과 글이나 조건이 맞는 글이 아직 없어요.")
          : view === "soon" ? "7일 안에 마감되는 글이 없어요." : tab === "dept" ? "학과를 넣으면 학과 게시판 글이 여기에 모여요." : "아직 올라온 글이 없어요."}</p>}
    </HCard>
  );
}

// ---------- 칸: 이번 주 마감 ----------
function DueWidget({ m }) {
  const { L, openItem } = useApp();
  const items = m.soonAll.slice().sort((a, b) => a.deadline.localeCompare(b.deadline));
  return (
    <HCard id="due" title="이번 주 마감" desc="7일 안에 마감되는 글, 가까운 순" foot={<More href="#schedule">달력에서 보기</More>}>
      {items.length ? (
        <ol className="due-list">{items.map((it) => {
          const d = diffDays(it.deadline, L.TODAY);
          return (
            <li key={it.id} className={d === 0 ? "today" : ""}><a href={it.url} data-open={it.id} onClick={(e) => { e.preventDefault(); openItem(it.id); }}>
              <b className="dd">{d === 0 ? "오늘" : "D-" + d}</b><span className="dt">{cleanTitle(it.title)}</span><span className="ds">{KIND[it._kind] ? KIND[it._kind] + " · " : ""}{L.srcOf(it)} · {mdw(it.deadline)}</span>
            </a></li>
          );
        })}</ol>
      ) : <p className="empty">7일 안에 마감되는 글이 없어요.</p>}
    </HCard>
  );
}

// ---------- 칸: 글 흐름 (최근 14일, 어디 글인지로 쌓은 막대) ----------
function TrendWidget({ m, tab }) {
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState(null);
  const kinds = tab === "all" ? KINDS : [tab];
  const max = Math.max(1, ...m.daily.map((x) => kinds.reduce((s, k) => s + x.k[k], 0)));
  const nice = max <= 4 ? 4 : max <= 10 ? Math.ceil(max / 2) * 2 : Math.ceil(max / 10) * 10;   // 가운데 눈금도 정수
  const box = useRef(null);
  const [size, setSize] = useState({ w: 560, h: 180 });
  useEffect(() => {
    const el = box.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => { const r = e.contentRect; if (r.width > 0) setSize({ w: Math.round(r.width), h: Math.max(140, Math.round(r.height)) }); });
    ro.observe(el); return () => ro.disconnect();
  }, [table]);
  const W = size.w, H = size.h, padL = 28, padB = 22, plotH = H - padB - 6, step = (W - padL) / m.daily.length, bw = Math.min(26, step - 6);
  const total = m.daily.reduce((s, x) => s + x.n, 0);
  const act = <button className="btn link" aria-pressed={table} onClick={() => setTable((x) => !x)}>{table ? "그래프로" : "표로 보기"}</button>;
  return (
    <HCard id="trend" title="글 흐름" desc={`최근 14일 새 글 ${total}건 · 하루 단위`} action={act}>
      {table ? (
        <table className="trend-table">
          <thead><tr><th>날짜</th>{kinds.map((k) => <th key={k}>{KIND[k]}</th>)}<th>합계</th></tr></thead>
          <tbody>{m.daily.slice().reverse().map((x) => <tr key={x.d}><td>{mdw(x.d)}</td>{kinds.map((k) => <td key={k}>{x.k[k]}</td>)}<td><b>{kinds.reduce((s, k) => s + x.k[k], 0)}</b></td></tr>)}</tbody>
        </table>
      ) : (
        <div className="trend">
          {kinds.length > 1 && <p className="legend trend-legend">{kinds.map((k) => <span key={k}><i className="sw" style={{ background: KIND_COLOR[k] }} />{KIND[k]}</span>)}</p>}
          <div className="trend-plot" ref={box}>
            <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`최근 14일 새 글 ${total}건. 자세한 숫자는 '표로 보기'`} onMouseLeave={() => setHover(null)}>
              {[0, 0.5, 1].map((f) => { const y = 6 + plotH * (1 - f); return <g key={f}><line x1={padL} x2={W} y1={y} y2={y} className="grid" /><text x={padL - 6} y={y + 4} className="ax" textAnchor="end">{Math.round(nice * f)}</text></g>; })}
              {m.daily.map((x, i) => {
                let y = 6 + plotH;
                const cx = padL + i * step + step / 2;
                const segs = kinds.map((k) => { const h = (x.k[k] / nice) * plotH; const s = { k, y: y - h, h }; y -= h; return s; }).filter((s) => s.h > 0);
                return (
                  <g key={x.d} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${mdw(x.d)} ${kinds.map((k) => KIND[k] + " " + x.k[k] + "건").join(", ")}`}>
                    <rect x={padL + i * step} y={0} width={step} height={H - padB} className="hit" />
                    {segs.map((s, j) => {
                      const top = j === segs.length - 1, h = Math.max(1, s.h - (j > 0 ? 2 : 0)), x0 = cx - bw / 2, r = top ? Math.min(4, bw / 2, h) : 0;
                      return <path key={s.k} d={`M${x0},${s.y + h}V${s.y + r}Q${x0},${s.y} ${x0 + r},${s.y}H${x0 + bw - r}Q${x0 + bw},${s.y} ${x0 + bw},${s.y + r}V${s.y + h}Z`} style={{ fill: KIND_COLOR[s.k] }} className={hover != null && hover !== i ? "dim" : ""} />;
                    })}
                    {((m.daily.length - 1 - i) % (step < 34 ? 3 : 2) === 0) && <text x={cx} y={H - 6} className={"ax" + (i === m.daily.length - 1 ? " now" : "")} textAnchor="middle">{i === m.daily.length - 1 ? "오늘" : md(x.d)}</text>}
                  </g>
                );
              })}
            </svg>
            {hover != null && (() => {
              const x = m.daily[hover];
              const left = ((padL + hover * (W - padL) / m.daily.length + (W - padL) / m.daily.length / 2) / W) * 100;
              return (
                <div className="tip" style={{ left: `clamp(70px, ${left}%, calc(100% - 70px))` }} role="status">
                  <b>{mdw(x.d)}</b>
                  {kinds.map((k) => <span key={k}><i className="sw" style={{ background: KIND_COLOR[k] }} />{KIND[k]} <b>{x.k[k]}</b></span>)}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </HCard>
  );
}

// ---------- 칸 틀: 깨지면 그 칸만 '다시 시도', 다시 받는 동안 뼈대 ----------
class WidgetBoundary extends Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) { try { track("widget-error-" + this.props.id); } catch (e) {} }
  render() {
    if (this.state.err) {
      return (
        <section className="hcard w-error" aria-label={this.props.title}>
          <header className="hc-head"><div className="hc-tt"><h2>{this.props.title}</h2></div></header>
          <div className="hc-body"><p className="empty">이 칸을 그리지 못했어요.</p>
            <button className="btn" onClick={() => { this.props.onRetry().then(() => this.setState({ err: null })); }}>다시 시도</button></div>
        </section>
      );
    }
    return this.props.children;
  }
}
function Skeleton({ title }) {
  return (
    <section className="hcard w-skel" aria-label={title + " 불러오는 중"} aria-busy="true">
      <header className="hc-head"><div className="hc-tt"><h2>{title}</h2></div></header>
      <div className="hc-body">{[80, 64, 72, 50].map((w, i) => <span key={i} className="sk-line" style={{ width: w + "%" }} />)}</div>
    </section>
  );
}

// ---------- 대시보드 ----------
export function DashHome() {
  const { D, P, L, ui, setUi, update, openBm, reload, reloading, loadedAt } = useApp();
  const feed = useFeed();
  const tab = ui.feed || "all";
  const m = useMetrics(feed, tab);
  const wide = useWide();
  const [editing, setEditing] = useState(false);
  const [bp, setBp] = useState("lg");

  // 칸 목록: 공지·마감·흐름 + 원래 홈 칸들(학식·장학·학과·일정·키워드·분류). 원래 '가까운 마감'은 '이번 주 마감'으로 바꿈
  const widgets = useMemo(() => {
    const base = catalog(D, P, L).filter((w) => w.id !== "due");
    return [
      { id: "feed", title: "공지 모아보기", desc: "고른 곳의 새 글 목록" },
      { id: "due", title: "이번 주 마감", desc: "7일 안에 마감되는 글" },
      { id: "trend", title: "글 흐름", desc: "최근 14일 새 글 막대그래프" },
      ...base,
    ];
  }, [D, P, L]);
  const byId = useMemo(() => Object.fromEntries(widgets.map((w) => [w.id, w])), [widgets]);
  const dash = (P.home && P.home.dash) || {};
  const hidden = dash.hidden || [];
  const shown = widgets.filter((w) => !hidden.includes(w.id));
  const ids = shown.map((w) => w.id);
  const layouts = useMemo(() => mergedLayouts(dash, ids), [dash, ids.join(",")]);
  const lists = useHomeLists(ids.filter((id) => !["feed", "due", "trend"].includes(id)), byId);

  const saveDash = (patch) => update((p) => { p.home = { ...(p.home || {}), dash: { ...((p.home && p.home.dash) || {}), ...patch } }; });
  const onStop = (layout) => saveDash({ layouts: strip({ ...layouts, [bp]: layout }) });
  const hide = (id) => { track("dash-hide"); saveDash({ hidden: [...new Set([...hidden, id])] }); };
  const unhide = (id) => saveDash({ hidden: hidden.filter((x) => x !== id) });
  const resize = (id, w, h) => {
    const next = {};
    for (const b of Object.keys(COLS)) next[b] = layouts[b].map((l) => (l.i === id ? { ...l, w: Math.min(COLS[b], Math.round((w * COLS[b]) / 12)), h, x: Math.min(l.x, COLS[b] - Math.min(COLS[b], Math.round((w * COLS[b]) / 12))) } : l));
    saveDash({ layouts: strip(next) });
  };
  const pickTpl = (t) => { track("dash-tpl-" + t); saveDash({ tpl: t, layouts: null }); };
  const reset = () => saveDash({ tpl: "basic", layouts: null, hidden: [] });
  // 휴대폰 편집: 위·아래로 (넓은 배치 둘의 자리를 바꾼다)
  const order = stackOrder(layouts.lg);
  const move = (id, dir) => {
    const i = order.indexOf(id), j = i + dir; if (j < 0 || j >= order.length) return;
    const a = layouts.lg.find((l) => l.i === id), b = layouts.lg.find((l) => l.i === order[j]);
    const swap = (arr) => arr.map((l) => (l.i === a.i ? { ...l, x: b.x, y: b.y } : l.i === b.i ? { ...l, x: a.x, y: a.y } : l));
    saveDash({ layouts: strip({ lg: swap(layouts.lg), md: layouts.md }) });
  };

  useEffect(() => {
    const k = (e) => { if (e.key === "Escape" && editing) setEditing(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [editing]);

  const scrollTo = (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const g = D.meta.generated_at;

  const body = (id) => {
    const w = byId[id];
    if (reloading) return <Skeleton title={w.title} />;
    let el;
    if (id === "feed") el = <FeedWidget feed={feed} tab={tab} />;
    else if (id === "due") el = <DueWidget m={m} />;
    else if (id === "trend") el = <TrendWidget m={m} tab={tab} />;
    else el = <Card w={w} lists={lists} />;
    return <WidgetBoundary id={id} title={w.title} onRetry={reload}>{el}</WidgetBoundary>;
  };
  const ctl = (id, i) => {
    const w = byId[id];
    const cur = layouts[bp] && layouts[bp].find((l) => l.i === id);
    return (
      <div className="w-ctl" role="group" aria-label={w.title + " 칸 편집"}>
        {wide ? <span className="w-drag" aria-hidden="true"><Move /> 끌어 옮기기</span> : <>
          <button className="icon-btn sq" aria-label={`${w.title} 위로`} disabled={i === 0} onClick={() => move(id, -1)}>↑</button>
          <button className="icon-btn sq" aria-label={`${w.title} 아래로`} disabled={i === order.length - 1} onClick={() => move(id, 1)}>↓</button>
        </>}
        {wide && <span className="seg w-size" role="group" aria-label={w.title + " 크기"}>
          {SIZES.map(([k, lbl, sw, sh]) => {
            const on = cur && cur.w === Math.min(COLS[bp], Math.round((sw * COLS[bp]) / 12));
            return <button key={k} className={on ? "on" : ""} aria-pressed={!!on} onClick={() => resize(id, sw, sh)}>{lbl}</button>;
          })}
        </span>}
        <button className="btn w-hide" aria-label={`${w.title} 숨기기`} onClick={() => hide(id)}><Minus /> 숨기기</button>
      </div>
    );
  };

  return (
    <>
      <Header />
      <StaleNote />
      <div className="dash">
        <div className="dash-bar">
          <div className="db-tt">
            <h2>내 대시보드</h2>
            <p>
              <span className={"live" + (reloading ? " busy" : "")} aria-hidden="true" />
              {reloading ? "새 글을 받는 중…" : <>글 모은 시각 <b className="mono">{md(g)} {g.slice(11, 16)}</b>{loadedAt && <> · 화면 {String(loadedAt.getHours()).padStart(2, "0")}:{String(loadedAt.getMinutes()).padStart(2, "0")} 확인</>}</>}
              <button className="btn link db-refresh" data-act="dash-refresh" disabled={reloading} onClick={() => { track("dash-refresh"); reload(); }}>새로 고침</button>
            </p>
          </div>
          <div className="db-ctl">
            <div className="seg db-filter" role="group" aria-label="모든 칸에 같이 걸리는 고르기">
              {FEEDS.map(([k, l]) => (
                <button key={k} className={"k-" + k + (tab === k ? " on" : "")} aria-pressed={tab === k} data-feed={k} onClick={() => setUi({ feed: k })}>
                  {k !== "all" && <i className="sw" style={{ background: KIND_COLOR[k] }} aria-hidden="true" />}{l}
                  {k !== "all" && !(k === "dept" && !P.depts.length) && <span className="n">{feed[k].length}</span>}
                </button>
              ))}
            </div>
            <button className={"btn edit-open" + (editing ? " on" : "")} data-act="edit-open" aria-pressed={editing} onClick={() => setEditing((x) => !x)}><GridIcon /> {editing ? "편집 끝내기" : "홈 편집"}</button>
          </div>
        </div>

        {!P.depts.length && <div className="dept-banner"><span>내 학과를 넣으면 학과 공지가 ‘내 학과’로 모여요</span><a className="btn primary" href="#dept">학과 넣기</a></div>}
        <TodayClasses />
        <KpiRow m={m} setUi={setUi} openBm={openBm} scrollTo={scrollTo} />
        <NewSince />

        {editing && (
          <div className="edit-panel" role="region" aria-label="홈 편집">
            <div className="ep-row">
              <span className="ep-k">틀</span>
              <div className="ep-tpls">
                {Object.entries(TEMPLATES).map(([k, t]) => (
                  <button key={k} className={"tpl" + ((dash.tpl || "basic") === k && !dash.layouts ? " on" : "")} onClick={() => pickTpl(k)}>
                    <TplThumb k={k} /><b>{t.name}</b><small>{t.desc}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="ep-row">
              <span className="ep-k">숨긴 칸</span>
              <div className="ep-chips">
                {hidden.filter((id) => byId[id]).length ? hidden.filter((id) => byId[id]).map((id) => <button key={id} className="chip" onClick={() => unhide(id)}><Plus /> {byId[id].title}</button>)
                  : <span className="hint">없어요. 칸의 ‘숨기기’를 누르면 여기로 와요.</span>}
              </div>
            </div>
            <div className="ep-row ep-foot">
              <span className="hint">{wide ? "칸을 끌어 옮기고, 오른쪽 아래 모서리를 끌어 크기를 바꿔요. 배치는 이 브라우저에만 저장돼요." : "↑ ↓ 로 순서를 바꿔요. 넓은 화면에선 끌어 옮기고 크기도 바꿀 수 있어요."}</span>
              <span className="ep-acts"><button className="btn link" onClick={reset}>처음 배치로</button><button className="btn primary" data-act="edit-done" onClick={() => setEditing(false)}>완료</button></span>
            </div>
          </div>
        )}

        {wide ? (
          <div className={"dash-grid" + (editing ? " editing" : "")}>
            <RGL className="layout" layouts={layouts} breakpoints={BREAKPOINTS} cols={COLS} rowHeight={ROW} margin={[GAP, GAP]} containerPadding={[0, 0]}
              compactType="vertical" isDraggable={editing} isResizable={editing} resizeHandles={["se"]} draggableCancel=".w-ctl button, .w-ctl .seg"
              onDragStop={onStop} onResizeStop={onStop} onBreakpointChange={(b) => setBp(b)} useCSSTransforms>
              {ids.map((id) => (
                <div key={id} id={"w-" + id} className={"g-item w-" + id}>
                  {editing && ctl(id, order.indexOf(id))}
                  {body(id)}
                  {editing && <div className="edit-cover" aria-hidden="true" />}
                </div>
              ))}
            </RGL>
          </div>
        ) : (
          <div className={"dash-stack" + (editing ? " editing" : "")}>
            {order.map((id, i) => <div key={id} id={"w-" + id} className={"s-item w-" + id}>{editing && ctl(id, i)}{body(id)}</div>)}
          </div>
        )}
        {!ids.length && <p className="empty">모든 칸을 숨겼어요. ‘홈 편집’에서 다시 꺼낼 수 있어요.</p>}
        {L.eligHiddenCount() > 0 && <p className="elig-note">내 조건에 맞지 않는 글 {L.eligHiddenCount()}건(다른 학과 전용, 교직원 채용 등)은 숨겼어요. <a href="#setup" onClick={() => setUi({ setSec: "me" })}>조건 바꾸기</a></p>}
      </div>
      <KeepStrip />
      <AskRecommend />
      <Footer />
    </>
  );
}

// 틀 고르기 단추 안의 작은 배치 그림 (앞 여섯 칸)
function TplThumb({ k }) {
  const lay = templateLayouts(k, TEMPLATES[k].items.map(([i]) => i)).lg.slice(0, 6);
  const H = Math.max(...lay.map((l) => l.y + l.h));
  return (
    <svg className="tpl-thumb" viewBox={`0 0 12 ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {lay.map((l) => <rect key={l.i} x={l.x + 0.25} y={l.y + 0.4} width={l.w - 0.5} height={l.h - 0.8} rx="0.6" className={l.i === "feed" ? "big" : ""} />)}
    </svg>
  );
}
