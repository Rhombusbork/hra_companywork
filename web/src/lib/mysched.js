// 개인 일정 (12/4 기능 세션). 사용자: "개인 일정도 넣을 수 있게? (연동?)".
// 과제 조건(로그인·DB 없음) 때문에 일정은 이 브라우저 설정(P.mine)에만 둔다. '연동'은 로그인 없이 되는 두 길로:
//  1) 내보내기: .ics 파일(구글·애플·삼성 캘린더가 다 읽음), 일정 하나는 '구글 캘린더에 넣기' 링크
//  2) 들여오기: 캘린더 앱에서 내보낸 .ics 파일을 골라 넣기 (parseIcs)
// 구글 캘린더와 계속 맞춰지는(양방향) 연동은 로그인(OAuth)이 있어야 해서 이 과제에선 안 한다.
//
// 일정 하나: { id, title, date: "YYYY-MM-DD", end: "YYYY-MM-DD"|null, time: "HH:MM"|null, place: ""|null, memo: ""|null, from: "me"|"ics" }

const pad = (n) => String(n).padStart(2, "0");
const newId = () => "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^\d{2}:\d{2}$/;

// 넣기 전 확인. 틀린 곳이 있으면 글자, 맞으면 null
export function checkMine(e) {
  if (!e || !String(e.title || "").trim()) return "제목을 넣어 주세요";
  if (!DATE_RE.test(e.date || "")) return "날짜를 골라 주세요";
  if (e.end && (!DATE_RE.test(e.end) || e.end < e.date)) return "끝나는 날이 시작보다 앞이에요";
  if (e.time && !TIME_RE.test(e.time)) return "시간 모양이 맞지 않아요 (예: 14:30)";
  return null;
}

// 아래 세 함수는 P 를 바꾸지 않고 새 P 를 돌려준다 (App 에서 savePrefs·setP)
export function addMine(P, e) {
  const one = { id: newId(), title: String(e.title).trim().slice(0, 80), date: e.date, end: e.end || null, time: e.time || null,
    place: e.place ? String(e.place).slice(0, 60) : null, memo: e.memo ? String(e.memo).slice(0, 300) : null, from: e.from || "me" };
  return { ...P, mine: [...(P.mine || []), one].sort(byWhen) };
}
export function editMine(P, id, patch) { return { ...P, mine: (P.mine || []).map((x) => (x.id === id ? { ...x, ...patch } : x)).sort(byWhen) }; }
export function removeMine(P, id) { return { ...P, mine: (P.mine || []).filter((x) => x.id !== id) }; }
const byWhen = (a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""));

// 그날 걸친 개인 일정 (달력 칸·오늘 줄)
export function mineOn(P, day) { return (P.mine || []).filter((e) => e.date <= day && (e.end || e.date) >= day); }
// from ~ to 사이 (이번 주 등). 지난 일정은 기본으로 뺀다
export function mineBetween(P, from, to) { return (P.mine || []).filter((e) => (e.end || e.date) >= from && e.date <= to); }

// 달력·일정 목록에 학교 일정과 같이 섞을 때 쓰는 모양 (academic.json 한 줄과 비슷하게)
//  { id, title, start, end, kind: "mine", time, place }
export function mineAsEvents(P) { return (P.mine || []).map((e) => ({ id: e.id, title: e.title, start: e.date, end: e.end || e.date, kind: "mine", time: e.time, place: e.place })); }

// ---------- 내보내기 ----------
const icsEsc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const ymdC = (d) => d.replace(/-/g, "");
const nextDay = (d) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
function plusHour(date, time) { const t = new Date(`${date}T${time}:00+09:00`); t.setTime(t.getTime() + 3600e3); const k = new Date(t.getTime() + 9 * 3600e3); return k.toISOString().slice(0, 10) + "T" + k.toISOString().slice(11, 16); }

function vevent(e, stamp) {
  const L = ["BEGIN:VEVENT", "UID:" + e.id + "@jnu-moa", "DTSTAMP:" + stamp, "SUMMARY:" + icsEsc(e.title)];
  if (e.time) {
    const [ed, et] = plusHour(e.date, e.time).split("T");
    L.push(`DTSTART;TZID=Asia/Seoul:${ymdC(e.date)}T${e.time.replace(":", "")}00`, `DTEND;TZID=Asia/Seoul:${ymdC(ed)}T${et.replace(":", "")}00`);
  } else {
    L.push("DTSTART;VALUE=DATE:" + ymdC(e.date), "DTEND;VALUE=DATE:" + ymdC(nextDay(e.end || e.date)));
  }
  if (e.place) L.push("LOCATION:" + icsEsc(e.place));
  if (e.memo || e.url) L.push("DESCRIPTION:" + icsEsc([e.memo, e.url].filter(Boolean).join("\n")));
  if (e.url) L.push("URL:" + e.url);
  L.push("END:VEVENT");
  return L;
}

// 일정 여러 개 → .ics 글자. extra 로 공지 마감(내 북마크 등)을 같이 넣을 수 있다: [{id,title,date,url}]
export function toIcs(list, extra = []) {
  const now = new Date(), stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//jnu-moa//KO", "CALSCALE:GREGORIAN", "X-WR-CALNAME:제주대 모아보기 내 일정"];
  for (const e of [...list, ...extra]) L.push(...vevent(e, stamp));
  L.push("END:VCALENDAR");
  // 75바이트 넘는 줄 접기는 대부분 앱이 안 해도 읽어서 생략
  return L.join("\r\n") + "\r\n";
}

// 파일로 받기 (화면 단추에서 부름)
export function downloadIcs(list, extra = [], name = "jnu-moa-my.ics") {
  const blob = new Blob([toIcs(list, extra)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// 일정 하나를 구글 캘린더 '일정 만들기' 화면으로 (로그인은 구글에서, 우리는 주소만 만든다)
export function googleCalUrl(e) {
  let dates;
  if (e.time) { const [ed, et] = plusHour(e.date, e.time).split("T"); dates = `${ymdC(e.date)}T${e.time.replace(":", "")}00/${ymdC(ed)}T${et.replace(":", "")}00`; }
  else dates = `${ymdC(e.date)}/${ymdC(nextDay(e.end || e.date))}`;
  const q = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates, ctz: "Asia/Seoul" });
  if (e.place) q.set("location", e.place);
  const det = [e.memo, e.url].filter(Boolean).join("\n");
  if (det) q.set("details", det);
  return "https://calendar.google.com/calendar/render?" + q.toString();
}

// ---------- 들여오기 ----------
// .ics 글자 → 일정 목록 (from: "ics"). 되풀이(RRULE)는 첫 번째만, 시간대는 한국 시간으로 본다.
// 지난 일정은 기본으로 버린다(today 를 주면 그날부터). 많아도 200개까지
export function parseIcs(text, today = null) {
  const lines = String(text || "").replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const out = [];
  let cur = null;
  const un = (s) => s.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
  for (const ln of lines) {
    if (ln === "BEGIN:VEVENT") { cur = {}; continue; }
    if (ln === "END:VEVENT") {
      if (cur && cur.title && cur.date) out.push({ title: cur.title, date: cur.date, end: cur.end && cur.end > cur.date ? cur.end : null, time: cur.time || null, place: cur.place || null, memo: cur.memo || null, from: "ics" });
      cur = null; continue;
    }
    if (!cur) continue;
    const i = ln.indexOf(":"); if (i < 0) continue;
    const key = ln.slice(0, i).split(";")[0].toUpperCase(), params = ln.slice(0, i), val = ln.slice(i + 1);
    if (key === "SUMMARY") cur.title = un(val).slice(0, 80);
    else if (key === "LOCATION") cur.place = un(val).slice(0, 60);
    else if (key === "DESCRIPTION") cur.memo = un(val).slice(0, 300);
    else if (key === "DTSTART" || key === "DTEND") {
      const m = val.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?/);
      if (!m) continue;
      let d = `${m[1]}-${m[2]}-${m[3]}`, t = m[4] ? `${m[4]}:${m[5]}` : null;
      if (m[6]) { const k = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 9 * 3600e3).toISOString(); d = k.slice(0, 10); t = k.slice(11, 16); }
      if (key === "DTSTART") { cur.date = d; cur.time = t; }
      else {
        // 종일 일정의 DTEND 는 다음 날(끝 안 듦)이라 하루 뺀다
        if (!t && /VALUE=DATE/.test(params)) { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - 1); d = x.toISOString().slice(0, 10); }
        cur.end = d;
      }
    }
  }
  return out.filter((e) => !today || (e.end || e.date) >= today).slice(0, 200);
}

// 들여온 것 넣기: 같은 제목·날짜는 한 번만
export function importMine(P, list) {
  const have = new Set((P.mine || []).map((e) => e.title + "|" + e.date));
  let p = P, n = 0;
  for (const e of list) { if (have.has(e.title + "|" + e.date)) continue; p = addMine(p, e); have.add(e.title + "|" + e.date); n++; }
  return { P: p, added: n };
}
