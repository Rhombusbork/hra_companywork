// 단과대·도서관 바로가기 (12/4 기능 세션). 사용자: "도서관 앱과 연동률을 높이고 싶음", "각 단과대별 연동률 높이기".
// 단과대 학생회 링크는 조원들이 12/4 단톡에 모아 준 것 (인스타그램 프로필의 링크트리 등) [확인: 12/4 모두 열림].
// 학생회 링크가 없는 단과대는 단과대 홈페이지로. 홈페이지는 departments.json 의 단과대 게시판 주소에서 첫 화면만 딴다.
// 링크트리 주소 뒤에 붙어 온 추적 꼬리(utm·fbclid·ltsid)는 뺐다.

// council: 학생회(또는 단과대가 정한 곳) 이름, url: 그 링크. null 이면 홈페이지만
export const COLLEGES = {
  "인문대학":       { council: "인문대학 학생회", url: "https://linktr.ee/enter2026" },
  "사회과학대학":   { council: "청아 (사회대 학생회)", url: "https://campus-connect-1c9b0689.base44.app/" },
  "경상대학":       { council: "도약 (경상대 학생회)", url: "https://linktr.ee/doyak.jnu" },
  "사범대학":       { council: "이륙 (사범대 학생회)", url: "https://linktr.ee/takeoff_to_2026" },
  "생명자원과학대학": { council: "새김 (생명자원과학대 학생회)", url: "https://linktr.ee/2026_saegim" },
  "해양과학대학":   { council: "해양과학대 학생회", url: "https://linktr.ee/hyanghae2026" },
  "자연과학대학":   { council: "자연과학대 학생회", url: "https://linktr.ee/connection_" },
  "공과대학":       { council: "여운 (공대 학생회)", url: "https://linktr.ee/2026_yeoun" },
  "약학대학":       { council: "온도 (약대 학생회, 네이버 카페)", url: "https://m.cafe.naver.com/jejupharm.cafe" },
  "교육대학":       { council: "피움 (교대 학생회)", url: "https://linktr.ee/pium_2026" },
  "예술디자인대학": { council: "선한 (예술디자인대 학생회)", url: "https://linktr.ee/art.se0nhan2" },
  "미래융합대학":   { council: null, url: null },   // 조원 12/4: 학교 홈페이지
  "수의과대학":     { council: null, url: null },   // 12/4: 없음
  "의과대학":       { council: null, url: null },   // 12/4: 없음
  "간호대학":       { council: "간직 (간호대 학생회)", url: "https://linktr.ee/jnu_Ganjik2026" },
};

const origin = (u) => { try { return new URL(u).origin + "/"; } catch (e) { return null; } };

// 단과대 하나의 바로가기. D = 앱 데이터(D.deps). 돌려주는 것:
//  { college, home: 홈페이지, notice: 단과대 공지 게시판, council: {name, url} | null }
export function collegeLinks(D, college) {
  if (!college) return null;
  const deps = (D && D.deps) || [];
  const cb = deps.find((d) => d.college === college && d.is_college_board) || deps.find((d) => d.college === college && d.board);
  const c = COLLEGES[college] || {};
  return {
    college,
    home: cb ? origin(cb.board) : null,
    notice: cb ? cb.board : null,
    council: c.url ? { name: c.council, url: c.url } : null,
  };
}

// 내 단과대들 (학과를 여럿 넣었으면 단과대도 여럿, 넣은 순서). 대학원·총장 직속은 뺀다
export function myColleges(D, P) {
  const out = [];
  for (const id of (P && P.depts) || []) {
    const d = ((D && D.deps) || []).find((x) => x.id === id);
    if (d && COLLEGES[d.college] && !out.includes(d.college)) out.push(d.college);
  }
  return out;
}

// 모든 단과대 바로가기 (단과대 화면 '다른 단과대 보기'용)
export function allColleges(D) { return Object.keys(COLLEGES).map((c) => collegeLinks(D, c)); }

// ---------- 도서관 ----------
// 아이폰: App Store '제주대학교 모바일 도서관' (id1314803073, 모바일 이용증·좌석) [확인 12/4]
// 안드로이드: Play 스토어 mmm.slpck.jjnu (아이폰 앱 정보의 bundleId 와 같음, 개발사 wiseneosco/ido-it) [확인 12/4]
// 링크로 앱을 바로 여는 주소: 도서관 사이트에 유니버설 링크·앱 링크 설정이 없음 [확인 12/4]. 앱이 따로 등록한 주소(스킴)는 아직 모름
export const LIBRARY = {
  web: "https://lib.jejunu.ac.kr/",
  ios: "https://apps.apple.com/kr/app/id1314803073",
  android: "https://play.google.com/store/apps/details?id=mmm.slpck.jjnu",
  androidSearch: "https://play.google.com/store/search?q=" + encodeURIComponent("제주대학교 모바일 도서관") + "&c=apps",
  appName: "제주대학교 모바일 도서관",
};

export function platform(ua) {
  const u = ua != null ? ua : (typeof navigator !== "undefined" ? navigator.userAgent : "");
  if (/iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(u)) return "android";
  return "pc";
}

// 이 기기에 맞는 도서관 바로가기. 첫째가 가장 맞는 것.
//  아이폰 → [앱(App Store), 웹], 안드로이드 → [앱(Play), 웹], PC → [웹, 아이폰 앱, 안드로이드 앱]
export function libraryLinks(ua) {
  const p = platform(ua);
  const web = { kind: "web", label: "도서관 홈페이지", url: LIBRARY.web };
  const ios = { kind: "app", label: "도서관 앱 (아이폰)", url: LIBRARY.ios };
  const and = { kind: "app", label: "도서관 앱 (안드로이드)", url: LIBRARY.android || LIBRARY.androidSearch };
  if (p === "ios") return [ios, web];
  if (p === "android") return [and, web];
  return [web, ios, and];
}

// 단과대 화면 목록 (12/4 조원 피드백: "내 단과대 맨위, 모든 단과대가 나오게").
// 내 단과대(학과 넣은 순서)를 맨 위에 mine: true 로, 그 아래 나머지 단과대를 COLLEGES 순서로.
//  [{ college, home, notice, council: {name, url} | null, mine }]
export function collegeDirectory(D, P) {
  const mine = myColleges(D, P);
  const rest = Object.keys(COLLEGES).filter((c) => !mine.includes(c));
  return [...mine.map((c) => ({ ...collegeLinks(D, c), mine: true })), ...rest.map((c) => ({ ...collegeLinks(D, c), mine: false }))];
}
