// 측정 (12/1, 린 스타트업 '만들기-측정-학습'의 측정). 서버·DB 없이 GoatCounter(쿠키 없는 무료 통계)에 숫자만 보낸다.
// - 보내는 것: 화면 이름, 버튼을 눌렀다는 사실(예: ev/install-click-A), 첫 방문 주(코호트), 추천 질문 답.
// - 보내지 않는 것: 이름·학번·학과·검색어·글 제목. GoatCounter 는 쿠키를 쓰지 않고 IP 도 저장하지 않는다.
// - GC_CODE 가 비어 있으면 아무것도 보내지 않는다 (시험용으로 window.__ev 에만 쌓음).
// 보는 곳: https://<GC_CODE>.goatcounter.com  ·  어떤 숫자를 어떻게 읽는지는 제주_웹서비스_MVP/19 의 '혁신 회계' 표.

export const GC_CODE = "jnumoa";        // GoatCounter 가입 때 정한 코드 (예: "jnumoa"). 비우면 측정 끔
export const APP_VERSION = "12.02"; // 바꿔 내보낼 때마다 올린다 (어느 판에서 나온 숫자인지)
const KEY = "jnu-moa-m-v1";

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
function weekOf(iso) {
  // ISO 주 번호: 2026-W49 꼴 (코호트 = 처음 온 주)
  const d = new Date(iso + "T00:00:00Z");
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const y = d.getUTCFullYear();
  const w = 1 + Math.floor((d - Date.UTC(y, 0, 1)) / 6048e5);
  return `${y}-W${String(w).padStart(2, "0")}`;
}

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
function save(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }

// 이 브라우저의 기록: 처음 온 날, 들어온 날 수, A/B 묶음, 추천 질문에 답했는지
export function me() {
  let m = load();
  if (!m) { m = { first: today(), days: 0, last: null, ab: Math.random() < 0.5 ? "A" : "B", asked: null }; save(m); }
  return m;
}
export const variant = () => me().ab;

// 처음 설정 그림 A/B (12/2, 20 문서 + 시안 I1·P1): a = 그림 없음(지금 처음 설정), b = 시작 전 한 장(실제 장학 화면 + 시작 버튼).
// 링크 ?v=a / ?v=b 로 정할 수 있고, 링크가 없으면 처음 들어올 때 반반으로 정해져 그 브라우저에선 계속 같다.
// 처음 설정 앞에 "시작 전 한 장"을 보일지: b 판과 마케팅 판(d·e·f)
export const onbIntro = () => ["b", "d", "e", "f"].includes(onbVariant());

export function onbVariant() {
  const m = me();
  let q = null;
  try { q = (new URLSearchParams(location.search).get("v") || "").toLowerCase(); } catch (e) {}
  if (q === "a" || q === "b") { if (m.onb !== q) setMe({ onb: q }); return q; }
  // c·d·e·f 판은 판 이름 그대로 (숫자가 a·b 시험과 섞이지 않게). 시작 전 한 장을 보일지는 onbIntro()
  if (["c", "d", "e", "f"].includes(q)) return q;
  if (m.onb === "a" || m.onb === "b") return m.onb;
  const v = Math.random() < 0.5 ? "a" : "b";
  setMe({ onb: v });
  return v;
}
export function setMe(patch) { save({ ...me(), ...patch }); }

const off = () => !GC_CODE || (typeof navigator !== "undefined" && navigator.doNotTrack === "1") || /^(localhost|127\.)/.test(location.hostname);

// 이벤트 하나 세기. name 은 영어 소문자·하이픈만 (예: "share-site-A")
export function track(name) {
  const path = "ev/" + name;
  (window.__ev = window.__ev || []).push(path);
  if (off()) return;
  const send = () => window.goatcounter.count({ path, title: "v" + APP_VERSION, event: true });
  if (window.goatcounter && window.goatcounter.count) send();
  else (window.__evq = window.__evq || []).push(send);
}

// 화면(#주소) 보기 세기
export function view(route) {
  (window.__ev = window.__ev || []).push("view/" + (route || "home"));
  if (off() || !window.goatcounter || !window.goatcounter.count) return;
  window.goatcounter.count({ path: "view/" + (route || "home"), title: "v" + APP_VERSION });
}

// 시작할 때 한 번: 스크립트 붙이기 + 새 사람/재방문(코호트) 세기
export function initMetrics() {
  const m = me();
  const t = today();
  const standalone = (() => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } })();
  if (!m.last) track("new/" + weekOf(m.first));
  else if (m.last !== t) {
    const gap = Math.round((new Date(t) - new Date(m.last)) / 864e5);
    track("return/" + weekOf(m.first));                                   // 코호트별 재방문
    track("return-gap/" + (gap <= 1 ? "1d" : gap <= 7 ? "2-7d" : "8d+"));
  }
  if (m.last !== t) { m.days += 1; m.last = t; save(m); if (standalone) track("open-app"); }
  if (off()) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = `https://${GC_CODE}.goatcounter.com/count`;
  s.onload = () => { (window.__evq || []).forEach((f) => f()); window.__evq = []; };
  document.head.appendChild(s);
}
