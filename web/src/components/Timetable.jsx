// 12/3 시간표 (친구 피드백 "시간표 같은거 짤 수 있게 만들어도 좋았을 듯").
// 로그인·서버가 없어서 설정(P.tt)에 같이 저장한다 → '다른 기기로 옮기기' 코드에도 같이 실린다.
// 수업 하나 = { id, name, day(1 월 ~ 6 토), s, e("09:00"), place }
import { useState } from "react";
import { useApp } from "./ctx.js";
import { Header, Footer } from "./Chrome.jsx";
import { PageHead } from "./Views.jsx";

const DAYS = ["", "월", "화", "수", "목", "금", "토"];
const TIMES = Array.from({ length: 31 }, (_, i) => { const m = 8 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`; }); // 08:00~23:00
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const HUES = 6;   // 수업마다 색 여섯 가지를 돌려 쓴다 (jeju.css .tt-c0~5)
const blank = () => ({ name: "", day: 1, s: "09:00", e: "10:15", place: "" });

export const ttToday = (P) => {
  const d = new Date().getDay();   // 실제 오늘 요일 (데이터 갱신 날짜가 아니라)
  return (P.tt || []).filter((c) => c.day === d).sort((a, b) => toMin(a.s) - toMin(b.s));
};

// 홈 맨 위 한 줄: 오늘 수업이 있을 때만
export function TodayClasses() {
  const { P } = useApp();
  const list = ttToday(P);
  if (!list.length) return null;
  const now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
  const next = list.find((c) => toMin(c.e) > nm);
  return (
    <a className="tt-today" href="#timetable" data-act="tt-today">
      <b>오늘 수업 {list.length}개</b>
      {next ? <span>{toMin(next.s) <= nm ? "지금" : "다음"} {next.s} {next.name}{next.place ? ` · ${next.place}` : ""}</span> : <span>오늘 수업은 끝났어요</span>}
    </a>
  );
}

function ClassForm({ init, onSave, onDelete, onCancel, others }) {
  const [c, setC] = useState(init);
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));
  const bad = !c.name.trim() ? "과목 이름을 넣어 주세요" : toMin(c.e) <= toMin(c.s) ? "끝나는 시간이 시작보다 뒤여야 해요" : null;
  const clash = !bad && others.find((o) => o.day === c.day && toMin(o.s) < toMin(c.e) && toMin(c.s) < toMin(o.e));
  return (
    <form className="field tt-form" onSubmit={(e) => { e.preventDefault(); if (!bad) onSave({ ...c, name: c.name.trim(), place: c.place.trim() }); }}>
      <div className="lbl">{init.id ? "수업 고치기" : "수업 넣기"}</div>
      <label className="tt-row"><span>과목</span><input type="text" id="tt-name" value={c.name} placeholder="예: 경제원론" onChange={(e) => set("name", e.target.value)} /></label>
      <div className="tt-row"><span>요일</span>
        <span className="seg" role="group" aria-label="요일">
          {DAYS.slice(1).map((d, i) => <button type="button" key={d} className={c.day === i + 1 ? "on" : ""} aria-pressed={c.day === i + 1} onClick={() => set("day", i + 1)}>{d}</button>)}
        </span>
      </div>
      <div className="tt-row"><span>시간</span>
        <span className="tt-time">
          <select aria-label="시작" id="tt-s" value={c.s} onChange={(e) => set("s", e.target.value)}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select>
          ~
          <select aria-label="끝" id="tt-e" value={c.e} onChange={(e) => set("e", e.target.value)}>{[...new Set([...TIMES, "10:15", c.e])].sort().map((t) => <option key={t}>{t}</option>)}</select>
        </span>
      </div>
      <label className="tt-row"><span>강의실</span><input type="text" id="tt-place" value={c.place} placeholder="선택 · 예: 사회과학대 201" onChange={(e) => set("place", e.target.value)} /></label>
      {bad && c.name && <p className="hint tt-msg">{bad}</p>}
      {clash && <p className="hint tt-msg">‘{clash.name}’ 시간과 겹쳐요. 그래도 넣을 수 있어요.</p>}
      <div className="actions">
        {onDelete ? <button type="button" className="btn danger" data-act="tt-del" onClick={onDelete}>지우기</button> : <span />}
        <span>
          {onCancel && <button type="button" className="btn" onClick={onCancel}>취소</button>}{" "}
          <button type="submit" className="btn primary" data-act="tt-save" disabled={!!bad}>{init.id ? "고치기" : "넣기"}</button>
        </span>
      </div>
    </form>
  );
}

export function Timetable() {
  const { P, update } = useApp();
  const tt = P.tt || [];
  const [edit, setEdit] = useState(null);   // null | "new" | id
  const days = tt.some((c) => c.day === 6) ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
  const lo = Math.min(9 * 60, ...tt.map((c) => Math.floor(toMin(c.s) / 60) * 60));
  const hi = Math.max(18 * 60, ...tt.map((c) => Math.ceil(toMin(c.e) / 60) * 60));
  const hours = Array.from({ length: (hi - lo) / 60 }, (_, i) => lo / 60 + i);
  const PX = 56;   // 한 시간 높이
  const today = new Date().getDay();
  const save = (c) => {
    update((p) => {
      const list = (p.tt || []).slice();
      if (c.id) { const i = list.findIndex((x) => x.id === c.id); list[i] = c; }
      else list.push({ ...c, id: "c" + Date.now().toString(36), hue: list.length % HUES });
      p.tt = list;
    });
    setEdit(null);
  };
  const del = (id) => { update((p) => { p.tt = (p.tt || []).filter((x) => x.id !== id); }); setEdit(null); };
  const cur = edit && edit !== "new" ? tt.find((c) => c.id === edit) : null;
  return (
    <>
      <Header />
      <PageHead title="시간표" desc="수업을 넣어 두면 요일별로 보이고, 오늘 수업은 공지 홈 맨 위에 한 줄로 떠요" />
      <section className="card tt" aria-label="이번 학기 시간표">
        <div className="tt-grid" style={{ gridTemplateColumns: `36px repeat(${days.length}, 1fr)` }}>
          <span />
          {days.map((d) => <span key={d} className={"tt-dh" + (d === today ? " on" : "")}>{DAYS[d]}</span>)}
          <div className="tt-hours" style={{ height: hours.length * PX }}>
            {hours.map((h) => <span key={h} style={{ height: PX }}>{h}</span>)}
          </div>
          {days.map((d) => (
            <div key={d} className={"tt-col" + (d === today ? " on" : "")} style={{ height: hours.length * PX, backgroundSize: `100% ${PX}px` }}>
              {tt.filter((c) => c.day === d).map((c) => {
                const top = ((toMin(c.s) - lo) / 60) * PX, h = ((toMin(c.e) - toMin(c.s)) / 60) * PX;
                return (
                  <button key={c.id} className={"tt-c tt-c" + (c.hue ?? 0)} data-tt={c.id} style={{ top, height: h }} onClick={() => setEdit(c.id)}
                    aria-label={`${DAYS[d]} ${c.s}~${c.e} ${c.name}${c.place ? " " + c.place : ""}, 고치기`}>
                    <b>{c.name}</b>{h >= 40 && c.place && <small>{c.place}</small>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {!tt.length && <p className="empty tt-empty">아직 넣은 수업이 없어요. 아래에서 첫 수업을 넣어 보세요.</p>}
      </section>
      {edit === null && <button className="btn primary tt-add" data-act="tt-new" onClick={() => setEdit("new")}>+ 수업 넣기</button>}
      {edit === "new" && <ClassForm init={blank()} others={tt} onSave={save} onCancel={() => setEdit(null)} />}
      {cur && <ClassForm key={cur.id} init={cur} others={tt.filter((x) => x.id !== cur.id)} onSave={save} onDelete={() => del(cur.id)} onCancel={() => setEdit(null)} />}
      <Footer />
    </>
  );
}
