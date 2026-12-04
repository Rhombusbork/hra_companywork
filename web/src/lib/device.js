// PC·휴대폰 따로 맞춤 + 들어올 때 첫 화면 (12/4 기능 세션). 사용자:
//  "처음 들어왔을땐 어느부분 들어가서 원하는지 볼 수 있고 만약 맞춤으로 설정해놓으면 그 이후엔 맞춤 배경화면으로 들어오게"
//  "pc랑 모바일용 따로 맞춰서 할 수 있게"
// 설정은 이 브라우저(localStorage)에만 있으니, 한 사람이 PC 와 휴대폰을 쓰면 원래도 두 곳에 따로 저장된다.
// 여기서 '따로'는 같은 브라우저라도 창 너비에 따라(휴대폰 크기/PC 크기) 다른 맞춤을 쓰게 하는 것.
//
// P.byDevice = { mobile: { home, startAt }, pc: { home, startAt } }
//   home: 맞춤 첫 화면의 칸 설정 { order: [...], hidden: [...] } (P.home 과 같은 모양). null = 아직 맞춤 안 함
//   startAt: 들어올 때 열 화면. null = 정하지 않음 → 맞춤이 있으면 "my", 없으면 "" (기본 첫 화면 큰 칸 여섯 개)

export const KINDS = ["mobile", "pc"];
export const KIND_LABEL = { mobile: "휴대폰", pc: "PC" };
const BREAK = 760;  // layout.js 의 '넓은 화면(760px~)'과 같은 선

export function deviceKind(width) {
  const w = width != null ? width : (typeof window !== "undefined" ? window.innerWidth : 1024);
  return w < BREAK ? "mobile" : "pc";
}

const blankDev = () => ({ home: null, startAt: null });
export function blankByDevice() { return { mobile: blankDev(), pc: blankDev() }; }
export function upgradeByDevice(b) {
  const out = blankByDevice();
  for (const k of KINDS) if (b && b[k]) out[k] = { ...out[k], ...b[k] };
  return out;
}

// 이 기기 종류의 맞춤 첫 화면 칸 설정 (없으면 null)
export function homeFor(P, kind = deviceKind()) { return (P.byDevice && P.byDevice[kind] && P.byDevice[kind].home) || null; }
export function hasCustom(P, kind = deviceKind()) { return !!homeFor(P, kind); }

// 맞춤 저장. both=true 면 휴대폰·PC 둘 다 같은 것으로. 새 P 를 돌려준다
export function setHomeFor(P, kind, home, both = false) {
  const b = upgradeByDevice(P.byDevice);
  for (const k of both ? KINDS : [kind]) b[k] = { ...b[k], home: home ? JSON.parse(JSON.stringify(home)) : null };
  return { ...P, byDevice: b };
}
// 맞춤 지우기 (기본 첫 화면으로 돌아감)
export const clearHomeFor = (P, kind, both = false) => setHomeFor(P, kind, null, both);

// 들어올 때 열 화면을 정하기 (route: "" | "my" | "notice" | "schol" | … , null = 저절로)
export function setStartAt(P, kind, route, both = false) {
  const b = upgradeByDevice(P.byDevice);
  for (const k of both ? KINDS : [kind]) b[k] = { ...b[k], startAt: route };
  return { ...P, byDevice: b };
}

// 주소에 # 없이 들어왔을 때 열 화면. "" = 기본 첫 화면, "my" = 맞춤 첫 화면
export function startRoute(P, kind = deviceKind()) {
  const d = P && P.byDevice && P.byDevice[kind];
  if (d && d.startAt != null) return d.startAt;
  return d && d.home ? "my" : "";
}

// 다른 기기 종류의 맞춤을 이쪽으로 복사 ("PC 설정 가져오기")
export function copyHome(P, from, to) { return setHomeFor(P, to, homeFor(P, from)); }
