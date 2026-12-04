// 교내 순환버스 시간표 → "다음 버스 N분 뒤" (12/4 기능 세션).
// 시간표는 학교 순환버스 사이트(bus.jejunu.ac.kr/api/config)에서 PC 수집기가 하루 한 번 받아 data/bus.json 에 둔다
// (collector/bus.py). 파일이 없거나 못 받았으면 아래 FALLBACK(12/4 확인한 값)을 쓴다.
// 계산은 학교 사이트와 같게 맞췄다 [확인 12/4, bus.jejunu.ac.kr 의 index.html]:
//  - 시간표 시각은 '정문 출발'. 정류장 n 번째(정문 = 0)에 오는 때는 출발 + n 분
//  - 월~금만 다닌다. 주말이면 다음 월요일 첫 차
//  - 오늘(MM.DD)이 TERM_GIJUN 의 기간 안이면 그 term(regular/season), 아니면 regular
// 실시간 위치는 학교 페이지에만 있다 (화면은 그 페이지를 띄움, Extra.jsx). 여기는 시간표 계산만.

export const BUS_URL = "https://bus.jejunu.ac.kr/";

// A: 시계 방향, B: 반시계 방향 (학교 사이트 conf.js 의 BUS_STATION_LIST, 2025-11-27 판)
export const STOPS = {
  A: ["정문", "약대", "해대1호관", "본관", "학생회관", "인문대(서)", "학생생활관", "인문대(동)", "중앙도서관", "의대1호관", "공대4호관", "해대4호관", "교양동", "해대1호관(서)", "정문"],
  B: ["정문", "약대", "해대1호관", "교양동", "해대4호관", "공대4호관", "의대1호관", "중앙도서관", "인문대(동)", "학생생활관", "인문대(서)", "학생회관", "본관", "해대1호관(서)", "정문"],
};

const FALLBACK = {
  tables: {
    A_regular: ["08:05", "08:25", "08:45", "09:30", "10:05", "10:25", "10:45", "11:20", "12:40", "13:05", "13:25", "13:45", "14:30", "15:05", "15:25", "15:45", "16:10", "16:40", "17:20", "17:40", "18:00", "18:20", "18:40"],
    B_regular: ["08:10", "08:30", "08:50", "09:40", "10:10", "10:30", "10:50", "11:30", "12:50", "13:10", "13:30", "13:50", "14:40", "15:10", "15:30", "15:50", "16:20", "16:50", "17:30", "17:50", "18:10", "18:30", "18:50"],
    A_season: ["08:35", "08:55", "09:40", "10:35", "10:55", "12:00", "12:35", "12:55", "13:40", "15:30", "15:50", "17:00"],
    B_season: [],
  },
  terms: [{ start: "09.01", end: "12.21", term: "regular", text: "정규학기" }],
};

// 모든 정류장 (A 순서 + B 에만 있는 것), 끝의 '정문' 되풀이는 뺌
export function busStops() {
  const out = [];
  for (const c of ["A", "B"]) for (const s of STOPS[c].slice(0, -1)) if (!out.includes(s)) out.push(s);
  return out;
}

// 한국 시간으로 지금 → { md: "12.04", wd: 0~6, min: 하루 중 분 }
function kst(now) {
  const t = new Date((now ? now.getTime() : Date.now()) + 9 * 3600e3);
  return { md: String(t.getUTCMonth() + 1).padStart(2, "0") + "." + String(t.getUTCDate()).padStart(2, "0"), wd: t.getUTCDay(), min: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const hhmm = (n) => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");

export function busTerm(bus, now) {
  const terms = (bus && bus.terms) || FALLBACK.terms;
  const { md } = kst(now);
  const t = terms.find((x) => md >= x.start && md <= x.end);
  return t ? { term: t.term, text: t.text } : { term: "regular", text: "정규학기" };
}

// 다음 버스. stop 을 안 주면 정문. 돌려주는 것: 노선마다 하나씩, 빠른 순
//  [{ course: "A", stop, at: "10:27", mins: 7, today: true, dayLabel: "" }]
//  오늘 더 없으면 다음 평일 첫 차 (today: false, dayLabel: "내일" | "월요일" …), mins 는 null
//  그 노선이 이 학기에 안 다니거나(B_season 빈 칸) 그 정류장을 안 지나면 빠짐
export function nextBuses(bus, stop = "정문", now = null, count = 1) {
  const tables = (bus && bus.tables) || FALLBACK.tables;
  const { term } = busTerm(bus, now);
  const { wd, min } = kst(now);
  const out = [];
  for (const course of ["A", "B"]) {
    const idx = STOPS[course].slice(0, -1).indexOf(stop);
    const times = tables[course + "_" + term] || [];
    if (idx < 0 || !times.length) continue;
    const arr = times.map((t) => toMin(t) + idx);
    const weekday = wd >= 1 && wd <= 5;
    const left = weekday ? arr.filter((m) => m >= min) : [];
    if (left.length) {
      for (const m of left.slice(0, count)) out.push({ course, stop, at: hhmm(m), mins: m - min, today: true, dayLabel: "" });
    } else {
      let d = 1; while (((wd + d) % 7) === 0 || ((wd + d) % 7) === 6) d++;
      const label = d === 1 ? "내일" : ["일", "월", "화", "수", "목", "금", "토"][(wd + d) % 7] + "요일";
      out.push({ course, stop, at: hhmm(arr[0]), mins: null, today: false, dayLabel: label });
    }
  }
  return out.sort((a, b) => (a.today === b.today ? (a.mins ?? 0) - (b.mins ?? 0) || a.at.localeCompare(b.at) : a.today ? -1 : 1));
}

// 첫 화면 칸·버스 화면 머리에 쓸 한 줄. 예: "A 7분 뒤 · B 12분 뒤", "오늘 운행 끝 · 내일 08:05"
export function busLine(bus, stop = "정문", now = null) {
  const n = nextBuses(bus, stop, now);
  if (!n.length) return "운행 정보 없음";
  if (n.every((x) => !x.today)) return `오늘 운행 끝 · ${n[0].dayLabel} ${n[0].at}`;
  return n.filter((x) => x.today).map((x) => `${x.course} ${x.mins === 0 ? "곧" : x.mins + "분 뒤"}`).join(" · ");
}

// 한 정류장의 오늘 시간표 전부 (버스 화면 표). [{ course, at, past }]
export function stopTimetable(bus, stop = "정문", now = null) {
  const tables = (bus && bus.tables) || FALLBACK.tables;
  const { term } = busTerm(bus, now);
  const { min } = kst(now);
  const out = [];
  for (const course of ["A", "B"]) {
    const idx = STOPS[course].slice(0, -1).indexOf(stop);
    if (idx < 0) continue;
    for (const t of tables[course + "_" + term] || []) { const m = toMin(t) + idx; out.push({ course, at: hhmm(m), past: m < min }); }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

// ---------- 시간표로 짐작한 버스 위치 (12/4 사용자: "시간표 바탕으로 좀 보수적으로 모션 잡아서") ----------
// 실시간 위치(학교 사이트 /api/location)는 학교 서버가 다른 사이트에서 읽는 것을 허락하지 않아(CORS 머리 없음, 12/4 확인)
// 우리 화면에서 직접 못 받는다. 그래서 시간표로 '지금쯤 여기'를 짐작한다. 실제 버스가 아니라는 표시를 꼭 같이 둔다.
// 보수적으로 = 시간표보다 LEAD 분 앞서 가게 그린다: 짐작이 틀려도 타는 사람이 늦지 않게 (버스가 늦으면 기다리면 되고,
// 일찍 오면 놓치므로). 정류장 사이는 1분 (학교 사이트 계산과 같음).
export const LEAD = 1;

// 지금 다니는 버스들. [{ course, depart: "10:25", pos: 3.4, from: "본관", to: "학생회관", frac: 0.4, stopIdx }]
//  pos = 정류장 순번(소수, 0 = 정문 출발 ~ 14 = 정문 도착). frac = from→to 사이 몇 %(0~1). 그림은 이걸로 움직이면 된다
//  (1초마다 다시 부르면 부드럽게 움직임). 평일 아니면 빈 목록
export function busPositions(bus, now = null, lead = LEAD) {
  const tables = (bus && bus.tables) || FALLBACK.tables;
  const { term } = busTerm(bus, now);
  const t = new Date((now ? now.getTime() : Date.now()) + 9 * 3600e3);
  const wd = t.getUTCDay();
  if (wd < 1 || wd > 5) return [];
  const minF = t.getUTCHours() * 60 + t.getUTCMinutes() + t.getUTCSeconds() / 60 + lead;
  const out = [];
  for (const course of ["A", "B"]) {
    const stops = STOPS[course], last = stops.length - 1;
    for (const dep of tables[course + "_" + term] || []) {
      const pos = minF - toMin(dep);
      if (pos < 0 || pos >= last) continue;
      const i = Math.floor(pos);
      out.push({ course, depart: dep, pos, stopIdx: i, from: stops[i], to: stops[i + 1], frac: pos - i });
    }
  }
  return out;
}
