// h 판 문구 (12/2, 23 문서 3절 용어 사전). 공용 데이터(site/data/config.json)는 모든 판이 같이 쓰므로 고치지 않고,
// 불러온 뒤 이 판 안에서만 분류 이름·설명·칩 이름과 포털 바로가기를 바꾼다.
// 원칙: 화면마다 제목 + 무엇을 모은 곳인지 한 줄(책 Box 12.3), 학생이 아는 말(7.2), 핵심어 먼저(7.5.3),
// "열리다"·"늘 열려 있어요" 같은 대상 없는 말은 쓰지 않는다(피드백 F2·F9).

const CAT = {
  // 12/2 밤 (사용자): 화면 안내문은 존댓말인데 설명은 낱말만 나열 → 모두 "~을 모았어요" 같은 존댓말 한 문장으로
  haksa: { desc: "수업·등록·휴학·복학 공지와 학사일정을 모았어요" },
  scholar: { desc: "학교·학과·재단 장학 공지를 모았어요. 국가장학금은 한국장학재단 앱에서도 확인하세요" },
  dorm: { desc: "학생생활관 입사·퇴사·점검 안내를 모았어요" },
  intl: { desc: "교환학생·단기 어학연수·교류수학 모집을 모았어요" },
  program: { desc: "비교과 프로그램, 현장실습, 학교 행사, 봉사 모집 글을 모았어요", chips: { sanhak: "현장실습", event: "학교 행사", vol: "봉사" } },
  career: { desc: "채용·인턴·진로 프로그램 공지를 모았어요" },
  youth: { desc: "제주청년센터 같은 학교 밖 기관의 제주 청년 교육·장학·지원 글을 모았어요" },
  edu: { desc: "온라인으로 듣고 수료증을 받는 무료 강좌와 온라인 교육 모집을 모았어요" },
  contest: { desc: "대학생이 낼 수 있는 공모전·서포터즈·기자단을 모았어요" },
  library: { desc: "중앙도서관 공지를 모았어요" },
  general: { desc: "다른 분류에 들어가지 않은 학교 공지를 모았어요" },
  staff: { desc: "교직원 채용·인사 공고예요. 학생과 거리가 멀어 기본으로 꺼 둬요" },
};

// 포털 바로가기: 이름 = 할 일, 아래 줄 = 어디로 가는지. 일정(acad)이 있으면 "진행 중/예정 + 일정 이름 + 날짜".
// from: 공용 config 의 cat_links 항목 이름 (주소를 거기서 가져온다)
const PORTAL_DESC = "학교 포털에 로그인한 뒤 해당 메뉴로 가요";
const PORTAL = {
  haksa: [
    { from: "수업/성적", name: "수강신청·성적 조회", go: "포털 ‘수업/성적’ 메뉴로 이동", acad: "희망과목|수강신청|수강포기|계절수업|기말시험" },
    { from: "학적/졸업", name: "휴학·복학·졸업 신청", go: "포털 ‘학적/졸업’ 메뉴로 이동", acad: "휴학|복학|전과|재입학|학위수여" },
    { from: "학사안내", name: "학사일정·학사 안내", go: "포털 ‘학사안내’ 메뉴로 이동" },
  ],
  scholar: [{ from: "등록·장학", name: "등록금 납부·교내 장학 신청", go: "포털 ‘등록·장학’ 메뉴로 이동", acad: "등록" }],
  program: [
    { from: "교내활동", name: "제주대 공식 교내활동 공지로 이동" },
    { from: "시설물 예약", name: "시설물 예약 페이지로 이동" },
  ],
  career: [
    { from: "제주대 포털 취업관리", name: "학교 취업관리 (채용정보·자소서·동문 멘토)", go: "포털 ‘취업관리’ 메뉴로 이동" },
    { from: "경력관리", name: "비교과 이력·마일리지 관리", go: "포털 ‘경력관리’ 메뉴로 이동" },
  ],
  general: [{ from: "게시판", name: "포털 게시판", go: "포털 ‘게시판’ 메뉴로 이동" }],
};
// 학교 밖 사이트 (로그인 없이). 분류 화면 맨 아래 "다른 사이트" 묶음
const OUTSIDE = { career: ["고용24 채용정보", "잡알리오", "잡코리아"], edu: "*" };

export function applyHText(cfg) {
  for (const c of cfg.categories) {
    const t = CAT[c.id]; if (!t) continue;
    if (t.desc) c.desc = t.desc;
    if (t.chips && c.chips) c.chips = c.chips.map((ch) => (t.chips[ch.id] ? { ...ch, label: t.chips[ch.id] } : ch));
  }
  const links = cfg.cat_links || {};
  const byName = (cid, name) => (links[cid] && links[cid].items || []).find((p) => p.name === name);
  const portal = {};
  for (const [cid, arr] of Object.entries(PORTAL)) {
    portal[cid] = arr.map((p) => ({ ...p, url: (byName(cid, p.from) || {}).url || "https://portal.jejunu.ac.kr/" }));
  }
  const outside = {};
  for (const [cid, names] of Object.entries(OUTSIDE)) {
    const items = (links[cid] && links[cid].items) || [];
    outside[cid] = (names === "*" ? items : items.filter((p) => names.includes(p.name))).map((p) => ({ name: p.name, go: p.org, note: p.note, url: p.url, badge: p.badge }));
  }
  cfg.h = { portal, portalDesc: PORTAL_DESC, outside };
  return cfg;
}
