// 12/4 c2 판: 큰 칸 중 '버스'·'단과대' 화면 + 첫 화면 맞추기(#home-edit)
// 계산은 기능 세션의 lib(bus.js·colleges.js·device.js)를 그대로 쓰고, 여기는 보여 주기만 한다 (작업_나눔.md)
import { useEffect, useState } from "react";
import { useApp } from "./ctx.js";
import { Header, Footer, TopRow } from "./Chrome.jsx";
import { PageHead } from "./Views.jsx";
import { BUS_URL, busStops, busLine, stopTimetable, busPositions } from "../lib/bus.js";
import { collegeDirectory } from "../lib/colleges.js";
import { deviceKind, KIND_LABEL, homeFor, setHomeFor, clearHomeFor, setStartAt, startRoute } from "../lib/device.js";
import { HOME_TILES } from "./Hub.jsx";

// 1분마다 다시 그림 (다음 버스 몇 분 뒤가 바뀌게)
function useTick(ms) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]);
}

// ---------- 버스 ----------
// 위: 정류장 고르기 + 다음 버스 한 줄 + 오늘 시간표(접힘) + 시간표로 짐작한 위치. 아래: 학교 실시간 화면.
// 학교 위치 데이터는 다른 사이트에서 읽을 수 없어서(CORS) 짐작은 시간표로만, 그렇다고 꼭 적는다.
export function BusView() {
  const { D, P, update } = useApp();
  useTick(30000);
  const stop = P.busStop || "정문";
  const line = busLine(D.bus, stop);
  const table = stopTimetable(D.bus, stop);
  const left = table.filter((x) => !x.past);
  const pos = busPositions(D.bus);
  return (
    <>
      <Header />
      <PageHead title="버스" desc="교내 순환버스(A·B) 다음 차와 지금 위치" />
      <section className="bus-card">
        <label className="bus-stop">
          <span>정류장</span>
          <select value={stop} onChange={(e) => update((p) => { p.busStop = e.target.value; })} aria-label="정류장 고르기">
            {busStops().map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <p className="bus-line" aria-live="polite">{line}</p>
        {pos.length > 0 && (
          <ul className="bus-pos" aria-label="지금쯤 버스 위치 (시간표로 짐작)">
            {pos.map((b, i) => <li key={i}><b className={"bc bc-" + b.course}>{b.course}</b> {b.from} → {b.to}</li>)}
          </ul>
        )}
        <p className="bus-guess">위치는 시간표로 짐작한 거예요. 실제 위치는 아래 학교 화면에서 봐요.</p>
        <details className="bus-table">
          <summary>{stop} 오늘 시간표 <small>{left.length ? `남은 차 ${left.length}대` : "오늘 운행 끝"}</small></summary>
          <ul>{table.map((x, i) => <li key={i} className={x.past ? "past" : ""}><b className={"bc bc-" + x.course}>{x.course}</b>{x.at}</li>)}</ul>
        </details>
      </section>
      <h2 className="bus-h">학교 실시간 화면</h2>
      <div className="bus-frame">
        <iframe src={BUS_URL} title="제주대 교내 순환버스 실시간 위치" loading="lazy" referrerPolicy="no-referrer" />
      </div>
      <p className="bus-foot">
        <a className="btn" href={BUS_URL} target="_blank" rel="noopener">새 창에서 크게 보기 ↗</a>
        <span>학교가 운영하는 화면이에요. 안 보이면 새 창으로 열어 주세요.</span>
      </p>
      <Footer />
    </>
  );
}

// ---------- 단과대 (조원 피드백 12/4: "내 단과대 맨위, 모든 단과대가 나오게") ----------
function CollegeLinks({ c }) {
  return (
    <span className="col-links">
      {c.council && <a href={c.council.url} target="_blank" rel="noopener">학생회 <small>{c.council.name}</small></a>}
      {c.home && <a href={c.home} target="_blank" rel="noopener">홈페이지</a>}
      {c.notice && <a href={c.notice} target="_blank" rel="noopener">공지</a>}
    </span>
  );
}
export function CollegeView() {
  const { D, P } = useApp();
  const list = collegeDirectory(D, P);
  const mine = list.filter((c) => c.mine);
  const rest = list.filter((c) => !c.mine);
  return (
    <>
      <Header />
      <PageHead title="단과대" desc="단과대 학생회·홈페이지·공지 게시판으로 바로 가요" />
      {mine.length ? mine.map((c) => (
        <section key={c.college} className="college-card mine">
          <p className="cc-k">내 단과대</p>
          <h3 className="cc-name">{c.college}</h3>
          <CollegeLinks c={c} />
        </section>
      )) : (
        <section className="college-card">
          <p className="cc-soon">학과를 넣으면 내 단과대가 맨 위에 떠요.</p>
          <a className="btn primary" href="#dept">학과 넣기</a>
        </section>
      )}
      <h2 className="col-h">모든 단과대 <span className="n">{rest.length}</span></h2>
      <ul className="col-list">
        {rest.map((c) => <li key={c.college}><span className="col-name">{c.college}</span><CollegeLinks c={c} /></li>)}
      </ul>
      <Footer />
    </>
  );
}

// ---------- 첫 화면 맞추기 (기능 세션 device.js: 휴대폰·PC 따로, 들어올 때 열 화면) ----------
const STARTS = [["", "처음 화면 (큰 칸)"], ["notice", "공지"], ["c-scholar", "장학"], ["schedule", "일정"], ["c-meal", "학식"], ["bus", "버스"]];
export function HomeEdit() {
  const { P, update } = useApp();
  const [kind, setKind] = useState(deviceKind());
  const saved = homeFor(P, kind);
  const [order, setOrder] = useState(() => (saved && saved.order) || HOME_TILES.map((t) => t.k));
  const [hidden, setHidden] = useState(() => (saved && saved.hidden) || []);
  const [both, setBoth] = useState(false);
  const [start, setStart] = useState(() => { const s = P.byDevice && P.byDevice[kind] && P.byDevice[kind].startAt; return s == null ? "" : s === "my" ? "" : s; });
  const [msg, setMsg] = useState("");
  useEffect(() => { const s = homeFor(P, kind); setOrder((s && s.order) || HOME_TILES.map((t) => t.k)); setHidden((s && s.hidden) || []); setMsg(""); }, [kind]);   // eslint-disable-line
  const byK = Object.fromEntries(HOME_TILES.map((t) => [t.k, t]));
  const move = (i, d) => { const o = order.slice(); const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setOrder(o); };
  const save = () => {
    update((p) => { const a = setHomeFor(p, kind, { order, hidden }, both); const b = setStartAt(a, kind, start || null, both); p.byDevice = b.byDevice; });
    setMsg(`${both ? "휴대폰·PC 둘 다" : KIND_LABEL[kind]}에 저장했어요`);
  };
  const reset = () => { update((p) => { const a = clearHomeFor(p, kind, both); const b = setStartAt(a, kind, null, both); p.byDevice = b.byDevice; }); setOrder(HOME_TILES.map((t) => t.k)); setHidden([]); setStart(""); setMsg("처음대로 돌렸어요"); };
  return (
    <div className="leaf">
      <TopRow back={{ href: "home", label: "처음" }} light />
      <header className="leaf-head"><h1>첫 화면 맞추기</h1><p>칸을 숨기거나 순서를 바꿔요. 휴대폰과 PC 를 따로 맞출 수 있어요</p></header>
      <section className="he-card">
        <div className="he-row"><span>어느 화면</span>
          <span className="seg" role="group" aria-label="휴대폰·PC">
            {["mobile", "pc"].map((k) => <button key={k} className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}
          </span>
        </div>
        <ul className="he-list">
          {order.map((k, i) => (
            <li key={k} className={hidden.includes(k) ? "off" : ""}>
              <label><input type="checkbox" checked={!hidden.includes(k)} onChange={(e) => setHidden((h) => (e.target.checked ? h.filter((x) => x !== k) : h.concat(k)))} /> {byK[k] ? byK[k].label : k}</label>
              <span className="he-mv">
                <button aria-label={`${byK[k] && byK[k].label} 위로`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button aria-label={`${byK[k] && byK[k].label} 아래로`} disabled={i === order.length - 1} onClick={() => move(i, 1)}>↓</button>
              </span>
            </li>
          ))}
        </ul>
        <label className="he-row"><span>들어올 때 열 화면</span>
          <select value={start} onChange={(e) => setStart(e.target.value)}>{STARTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <label className="he-both"><input type="checkbox" checked={both} onChange={(e) => setBoth(e.target.checked)} /> 휴대폰·PC 둘 다 같게</label>
        <div className="he-acts">
          <button className="btn" onClick={reset}>처음대로</button>
          <button className="btn primary" data-act="he-save" onClick={save}>저장</button>
        </div>
        {msg && <p className="hint" role="status">{msg}</p>}
      </section>
    </div>
  );
}
export { startRoute };
