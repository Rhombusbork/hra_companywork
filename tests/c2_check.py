#!/usr/bin/env python3
"""c2 판(링크 ?v=c, 12/4: i 판 + 첫 화면 큰 칸 여섯 개, 27 문서. 시험은 i_check 에서 갈라 나옴)을 피드백 번호(F)별로 확인한다.
12/3 다시 짠 화면(처음 설정 없음, 공지 목록 홈, 아래 탭 다섯 개, 제주 색)에 맞춰 홈·탭 확인을 바꿨다 (06 문서 12/3).
여섯 너비(360·390·600·768·1024·1280) × 여덟 화면에서 가로 넘침·글자 잘림·칸 겹침·칸 밖으로 튀어나옴(사용자 12/2: g 의 아쉬운 점)도 잰다.

    python tests/c2_check.py [사이트를 서빙할 폴더]   # 기본: 저장소 맨 위 (site/c2 와 site/data 가 있어야 함)
"""
import sys, threading, functools, http.server, socketserver
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parent.parent)
WIDTHS = [360, 390, 600, 768, 1024, 1280]
PAGES = ["home", "notice", "bus", "college", "c-scholar", "c-program", "c-haksa", "c-dept", "setup", "schedule", "c-meal", "timetable"]

PREFS = """() => { const k = "jnu-moa-prefs-v1"; const p = JSON.parse(localStorage.getItem(k));
  p.depts = ["pharmacy-1"]; p.rest = ["baekdu","six","one","sara"]; p.cats = [...new Set([...(p.cats||[]), "program", "haksa", "scholar"])];
  p.me = { ...(p.me||{}), income: 9, gpa: 3.2, year: 2, status: "재학" }; p.done = true; p.home = { order: null, hidden: [] };
  const wd = new Date().getDay(); p.tt = [{ id: "t1", name: "경제원론", day: 1, s: "09:00", e: "10:15", place: "사회과학대 201", hue: 0 },
    { id: "t2", name: "미시경제학", day: 3, s: "10:30", e: "12:00", place: "", hue: 1 }, { id: "t3", name: "통계학", day: wd >= 1 && wd <= 6 ? wd : 2, s: "13:30", e: "15:00", place: "경상대 105", hue: 2 }];
  localStorage.setItem(k, JSON.stringify(p)); localStorage.setItem("jnu-moa-keep-v1", "1"); }"""
LUM = """(c) => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); }"""

# 화면 하나에서 잘림·넘침·겹침·튀어나옴을 센다. 일부러 옆으로 넘기는 줄(탭·칩·설정 목차)과 일부러 줄임표(…) 하는 글은 뺀다
LAYOUT = r"""() => {
  const out = { hscroll: 0, clip: [], overlap: [], poke: [] };
  const W = document.documentElement.clientWidth;
  out.hscroll = document.documentElement.scrollWidth - W;
  const scrollers = '.mb-tabs, .dept-list, textarea, select, input';
  const name = (el) => (el.className && el.className.baseVal === undefined ? String(el.className).split(' ')[0] : el.tagName) || el.tagName;
  // 접힌 <details> 안쪽과 화면 읽기 프로그램용 글자(.sr, 일부러 숨김)는 보이는 것이 아니므로 뺀다
  const hiddenByDesign = (el) => el.closest('.sr') || (el.closest('details:not([open])') && !el.closest('summary') && el.tagName !== 'DETAILS');
  const vis = (el) => { if (hiddenByDesign(el)) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  // 1) 글자 잘림: overflow 가 hidden 인데 내용이 넘치는 칸 (line-clamp·ellipsis 로 일부러 줄인 건 뺌)
  for (const el of document.querySelectorAll('#app *')) {
    if (!vis(el) || el.closest(scrollers)) continue;
    const s = getComputedStyle(el);
    if (s.overflowY !== 'hidden' && s.overflowX !== 'hidden' && s.overflow !== 'hidden') continue;
    if (s.webkitLineClamp && s.webkitLineClamp !== 'none') continue;
    if (s.textOverflow === 'ellipsis') continue;
    if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) out.clip.push(name(el) + ' ' + (el.textContent || '').trim().slice(0, 24));
  }
  // 2) 칸끼리 겹침 + 3) 칸 밖으로 튀어나옴
  // 12/4 파란 디자인: 히어로·요약 카드·섹션 머리·거르기 줄·글 카드·마감 세 칸·머리 안 로고/조건 칩/단추도 잰다
  const boxes = [...document.querySelectorAll('.hcard, .link-card, .page-head, .filter-bar, .cond-line, .list-card, .feed, .soon, .feed-tabs, .dept-nudge, header.top, .set-body, .set-nav, .card, .launcher, .lt, .home-below, .college-card, .bus-frame, .hero, .hero-text, .hero-card, .tt-today, .stale-note, .feed-head, .feed-filter, .view-tabs, .icard, .due-band li, .brand, .cond-chips, .top-btns')].filter(vis);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.contains(b) || b.contains(a)) continue;
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.overlap.push(name(a) + '×' + name(b));
  }
  for (const card of document.querySelectorAll('.hcard, .link-card, .set-body, .list-card, .cond-line, .feed, .soon, .dept-nudge, .hero, .hero-card, .icard, .due-band li, .feed-head, .feed-filter, .tt-today, .lt, .college-card')) {
    if (!vis(card)) continue;
    const c = card.getBoundingClientRect();
    for (const el of card.querySelectorAll('*')) {
      if (!vis(el) || el.closest(scrollers)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.bottom > c.bottom + 1) { out.poke.push(name(card) + '>' + name(el) + ' ' + (el.textContent || '').trim().slice(0, 20)); break; }
    }
  }
  // 4) 탭·설정 목차·칩이 화면이나 칸 밖으로 나가 잘리지 않음
  for (const c of document.querySelectorAll('.tabnav .tn, .launcher .lt, .feed-tabs .ft, .sn-item, .tagrow .chip, .fb-row .chip, .seg button, .ic-more, .icard .star, .hc2-stat, .hero-btn, .fh-bm, .cond-chips, .top-btns > *')) {
    if (!vis(c)) continue;
    const r = c.getBoundingClientRect(), box = (c.closest('.hcard, .list-card, .cond-line, .set-body, .icard, .hero-card') || document.documentElement).getBoundingClientRect();
    if (r.right > Math.min(W, box.right) + 1 || r.left < Math.max(0, box.left) - 1) out.poke.push('잘린 단추 ' + (c.textContent || '').trim().slice(0, 16));
  }
  if (out.hscroll < 1) out.hscroll = 0;
  return out;
}"""


def serve(root):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=root))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}/site/"


def ratio(pg, a, b):
    l1, l2 = pg.evaluate(LUM, a), pg.evaluate(LUM, b)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def main():
    base = serve(ROOT)
    H = base + "c2/"
    res, notes = [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        # 12/3: 처음 온 사람은 처음 설정 없이 바로 공지 홈 (친구 피드백 "개인설정 다 하고 나면 너무 정신없음")
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: None if "bus.jejunu.ac.kr" in (e.stack or "") else errs.append(str(e)))   # 버스 화면 안 학교 페이지 오류는 우리 것이 아님
        pg.goto(H); pg.wait_for_timeout(1500)
        tiles = pg.evaluate("() => [...document.querySelectorAll('.launcher .lt')].map((a) => [a.querySelector('.lt-l').textContent, a.getAttribute('href')])")
        res.append((f"12/4 c2 처음 온 사람: 첫 화면은 큰 칸 여섯 개 {[t[0] for t in tiles]}", pg.locator(".onb").count() == 0 and tiles == [["공지", "#notice"], ["장학", "#c-scholar"], ["일정", "#schedule"], ["학식", "#c-meal"], ["버스", "#bus"], ["단과대", "#college"]]))
        res.append(("12/4 c2 학과가 없으면 단과대 칸에 '학과 넣기', 단과대 화면에 학과 넣기 단추", "학과 넣기" in pg.inner_text(".lt-college") and (pg.goto(H + "#college"), pg.wait_for_timeout(400), pg.locator(".college-card a[href='#dept']").count())[2] == 1))
        pg.evaluate(PREFS); pg.goto(H + "#home"); pg.reload(); pg.wait_for_timeout(1500)
        res.append(("12/4 c2 학과를 넣으면 단과대 칸·화면에 내 단과대 하나만", "약학대학" in pg.inner_text(".lt-college") and (pg.goto(H + "#college"), pg.wait_for_timeout(400), pg.inner_text(".college-card"))[2].count("대학") == 1))
        pg.goto(H + "#home"); pg.wait_for_timeout(600)
        res.append(("12/4 c2 첫 화면 이번 주 마감: 큰 D-day 숫자(32px 이상), '모두 보기'는 오른쪽 끝", pg.evaluate("() => { const b = document.querySelector('.home-below .due-band'); if (!b) return true; const a = b.querySelector('.db-all').getBoundingClientRect(), r = b.getBoundingClientRect(); return parseFloat(getComputedStyle(b.querySelector('.db-d')).fontSize) >= 32 && r.right - a.right < 24; }")))
        if pg.locator(".db-all").count():
            pg.click(".db-all"); pg.wait_for_timeout(500)
            res.append(("12/4 c2 '모두 보기'를 누르면 공지 화면이 마감임박 보기로", pg.evaluate("() => location.hash") == "#notice" and pg.get_attribute("[data-view=soon]", "aria-pressed") == "true"))
            pg.click("[data-view=all]")
        pg.goto(H + "#bus"); pg.wait_for_timeout(500)
        res.append(("12/4 c2 버스 화면: 학교 실시간 화면(bus.jejunu.ac.kr)을 안에 띄우고 새 창 링크", pg.locator(".bus-frame iframe[src='https://bus.jejunu.ac.kr/']").count() == 1 and pg.locator(".bus-foot a[target=_blank]").count() == 1))
        pg.goto(H + "#notice"); pg.wait_for_timeout(800)
        body = lambda: pg.inner_text("body")
        t = body()
        tabs = pg.evaluate("() => [...document.querySelectorAll('.feed-tabs .ft')].map((b) => b.firstChild.textContent)")
        res.append((f"12/3 홈 고르기 줄 {tabs}", tabs == ["전체", "학교", "내 학과", "제주·대외"]))
        res.append(("12/3 '전체'는 글마다 어디 글인지(학교·학과·제주·대외) 색 글자", pg.evaluate("() => [...document.querySelectorAll('.feed .item')].every((li) => li.querySelector('.kind'))")))
        kinds = pg.evaluate("() => [...new Set([...document.querySelectorAll('.feed .kind')].map((k) => getComputedStyle(k).color))].length")
        res.append((f"12/3 어디 글인지 색이 서로 다름 ({kinds}가지)", kinds >= 2))
        dup = pg.evaluate("() => { const ids = [...document.querySelectorAll('.soon [data-open], .feed [data-open]')].map((a) => a.dataset.open); return ids.length - new Set(ids).size; }")
        res.append(("F22 홈에 같은 글이 두 번 안 나옴 (이번 주 마감 ↔ 아래 목록)", dup == 0))
        for k, word in [("school", "학교"), ("dept", "학과"), ("out", "제주·대외")]:
            pg.click(f"[data-feed={k}]"); pg.wait_for_timeout(250)
            n = pg.locator(".feed .item").count()
            res.append((f"12/3 '{word}' 고르면 그 글만 ({n}건, 색 글자 없음)", n > 0 and pg.locator(".feed .kind").count() == 0))
        pg.click("[data-feed=all]"); pg.wait_for_timeout(250)
        # 12/4 파란 디자인: 보기 탭(전체·내 맞춤만·마감임박)
        dupv = {}
        for v in ["mine", "soon", "all"]:
            pg.click(f"[data-view={v}]"); pg.wait_for_timeout(250)
            dupv[v] = pg.evaluate("() => { const ids = [...document.querySelectorAll('.feed [data-open]')].map((a) => a.dataset.open); return ids.length - new Set(ids).size; }")
            if v == "soon":
                dds = pg.evaluate("() => [...document.querySelectorAll('.feed .icard')].map((c) => (c.querySelector('.ic-dd') || {}).textContent || '')")
                ok = all(d == "오늘 마감" or (d.startswith("D-") and int(d[2:]) <= 7) for d in dds)
                nums = [0 if d == "오늘 마감" else int(d[2:]) for d in dds]
                res.append((f"12/4 '마감임박'은 7일 안 마감 글만, 가까운 순 {dds[:6]}", ok and nums == sorted(nums)))
            if v == "mine":
                res.append(("12/4 '내 맞춤만'은 학과 글이거나 '내 해당' 글만", pg.evaluate("() => [...document.querySelectorAll('.feed .icard')].every((c) => c.querySelector('.kind.k-dept, .badge.el-yes'))")))
        res.append((f"12/4 보기 탭마다 같은 글 두 번 없음 {dupv}", not any(dupv.values())))
        res.append(("12/4 c2 공지 화면엔 마감 띠 없이 제목 '공지' → 고르기 줄 → 목록", pg.inner_text(".page-head h2") == "공지" and pg.locator(".due-band").count() == 0))
        res.append(("(i 판에서) 마감 띠는 고르기 줄 위, 큰 D-day 숫자 — 공지 화면엔 띠가 없어 해당 없음", pg.evaluate("() => { const b = document.querySelector('.due-band'), t = document.querySelector('.feed-tabs'); return !b || (b.compareDocumentPosition(t) & 4) && parseFloat(getComputedStyle(b.querySelector('.db-d')).fontSize) >= 32; }")))
        res.append(("12/3 분류 칩 탭 줄(.catbar) 없음", pg.locator(".catbar, .catbar-wrap").count() == 0))
        nav = pg.evaluate("() => { const n = document.querySelector('.tabnav'); const r = n.getBoundingClientRect(); return { n: n.querySelectorAll('.tn').length, bottom: Math.round(r.bottom), h: innerHeight, labels: [...n.querySelectorAll('.tn span')].map((s) => s.textContent) }; }")
        res.append((f"12/3 휴대폰: 화면 아래 고정 탭 {nav['labels']}", nav["n"] == 5 and abs(nav["bottom"] - nav["h"]) <= 1 and nav["labels"] == ["홈", "공지", "장학", "일정", "전체"]))
        pg.click(".tabnav .tn >> nth=4"); pg.wait_for_timeout(250)
        res.append(("12/3 '전체'를 누르면 나머지 분류와 설정이 한 창에", pg.locator(".menu-sheet .ms-list a").count() >= 10 and pg.locator(".menu-sheet a[href='#setup']").count() == 1))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        res.append(("12/3 전체 메뉴는 Esc 로 닫힘", pg.locator(".menu-sheet").count() == 0))
        ink = pg.evaluate("() => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim().toLowerCase()")
        navy = pg.evaluate("() => [...document.querySelectorAll('#app *')].filter((e) => ['rgb(4, 40, 128)', 'rgb(12, 20, 34)'].includes(getComputedStyle(e).backgroundColor)).length")
        res.append((f"12/3 옛 남색(#042880)·남색 바탕 안 씀 (--ink {ink})", ink != "#042880" and navy == 0))
        res.append(("F17 초록 점 없음, '새 글'은 글자", pg.locator(".new-dot").count() == 0))
        res.append(("F15 큰 파랑 '가장 먼저 마감' 칸 없음", pg.locator(".t-urgent, .tone-blue").count() == 0 and "가장 먼저 마감" not in t))
        res.append(("F19 '비공식' 띠 없음", "비공식" not in t))
        res.append(("F7 '지난번 들어온 뒤 새 글은 없어요' 같은 빈 안내 없음", "새 글은 없어요" not in t))

        # 분류 화면 틀 (F3·F19): 제목 = 탭 이름, 설명 한 줄
        NAMES = {"c-haksa": "학사", "c-scholar": "장학", "c-program": "프로그램·행사", "c-dept": "내 학과", "schedule": "일정", "c-meal": "학식"}   # 아래 탭·전체 메뉴 이름
        for h in ["c-haksa", "c-scholar", "c-program", "c-dept", "schedule", "c-meal"]:
            pg.goto(H + "#" + h); pg.wait_for_timeout(700)
            cur = NAMES[h]
            ttl = pg.evaluate("() => (document.querySelector('.page-head h2') || {}).textContent || ''")
            desc = pg.evaluate("() => (document.querySelector('.page-head .page-desc') || {}).textContent || ''")
            res.append((f"F3 {h}: 제목('{ttl}') = 메뉴 이름, 설명 한 줄", ttl == cur and len(desc) > 5))
            t = body()
            res.append((f"F2·F9 {h}: '언제 열리나'·'늘 열려'·'지금 열림'·'포털에서 하는' 없음", all(w not in t for w in ["언제 열리나", "늘 열려", "지금 열림", "포털에서 하는", "열릴 것", "열린 것"])))
            res.append((f"F7 {h}: '이 브라우저에서만/에만' 저장 안내 없음", "브라우저에서만" not in t and "브라우저에만" not in t))
        pg.goto(H + "#c-haksa"); pg.wait_for_timeout(600)
        res.append(("F2 학사: 포털 카드 이름이 할 일 ('수강신청·성적 조회')", "수강신청·성적 조회" in body() and "학교 포털 바로가기" in body()))
        res.append(("12/2 피드백: 학사 포털 바로가기는 한 칸, 일정 줄 없음", pg.locator(".links[aria-label='학교 포털 바로가기'] .link-card").count() == 1 and pg.locator(".links .lc-when").count() == 0))
        pg.goto(H + "#c-program"); pg.wait_for_timeout(600)
        t = body()
        desc = pg.inner_text(".page-desc")
        res.append(("F8 프로그램·행사 설명에 '제대로 산학1번지'·'본부' 없음", "산학1번지" not in desc and "본부" not in desc))
        chips = pg.evaluate("() => [...document.querySelectorAll('.list-card .tagrow .chip')].map((c) => c.firstChild.textContent)")
        res.append((f"F8 칩 이름이 학생이 아는 말 {chips}", "산학·현장실습" not in chips))
        # 12/3 점검(ddf261f): 링크가 실제로는 포털 첫 화면으로만 가서, 글을 가는 곳 그대로 '제주대 포털 열기' + 할 수 있는 일로 바꿈
        res.append(("F11 프로그램 바로가기: '제주대 포털 열기' + '교내활동 신청, 시설물 예약'", "제주대 포털 열기" in t and "교내활동 신청, 시설물 예약을 할 수 있어요" in t))
        res.append(("F11 바로가기에 제주대 공지 줄 없음", pg.locator(".links .lc-when").count() == 0))
        # 장학 (F5·F6)
        pg.goto(H + "#c-scholar"); pg.wait_for_timeout(700)
        res.append(("F5 장학 화면 위: 내 조건은 한 줄(입력 칸 안 보임)", pg.locator(".cond-line").count() == 1 and pg.locator(".cond-line select, .cond-line input").count() == 0))
        pg.click("[data-act=cond-open]"); pg.wait_for_timeout(200)
        res.append(("F5 '바꾸기'를 누르면 입력 칸이 펼쳐짐 (12/3: 나이·평점도 고르기라 select 가 여럿)", pg.locator(".cond-line select[aria-label='소득분위']").count() == 1))
        pg.click("[data-act=cond-done]"); pg.wait_for_timeout(200)
        res.append(("F5 '다 넣었어요'로 닫힘", pg.locator(".cond-line select").count() == 0))
        res.append(("F6 설정(내 조건)과 필터(칩)가 다른 줄·다른 모양", pg.evaluate("() => { const c = document.querySelector('.cond-line'), f = document.querySelector('.filter-bar'); return !!c && !!f && !c.contains(f) && getComputedStyle(c).backgroundColor !== getComputedStyle(f).backgroundColor; }")))
        res.append(("F6 필터 칩마다 건수", pg.evaluate("() => [...document.querySelectorAll('.filter-bar .chip')].every((c) => c.querySelector('.n'))")))
        res.append(("F18 장학 목록 첫 묶음이 '내 해당'", pg.evaluate("() => (document.querySelector('.list-card .grp-h') || {}).textContent || ''").startswith("내 해당")))
        # F12 대비
        bd = pg.evaluate("() => getComputedStyle(document.querySelector('.sec-q')).borderTopColor")
        ib = pg.evaluate("() => getComputedStyle(document.querySelector('.sec-q')).backgroundColor")
        pb = pg.evaluate("() => getComputedStyle(document.body).backgroundColor")
        r1, r2 = ratio(pg, bd, ib), ratio(pg, bd, pb)
        notes.append(f"검색창 테두리 {bd}: 칸 안쪽과 {r1:.2f}:1, 바탕과 {r2:.2f}:1 (기준 3:1, WCAG 1.4.11)")
        res.append((f"F12 검색창 테두리 대비 {min(r1, r2):.2f}:1 ≥ 3", min(r1, r2) >= 3))
        ph = pg.evaluate("() => getComputedStyle(document.querySelector('.sec-q'), '::placeholder').color")
        r3 = ratio(pg, ph, ib)
        notes.append(f"검색창 안내 글자 {ph}: {r3:.2f}:1 (기준 4.5:1, WCAG 1.4.3)")
        res.append((f"F12 검색창 안내 글자 대비 {r3:.2f}:1 ≥ 4.5", r3 >= 4.5))
        pg.goto(H + "#c-scholar"); pg.wait_for_timeout(700)
        res.append(("보기(하나만 고름)는 분할 단추, 거르기는 ✓ 칩으로 나뉨", pg.locator(".view-seg button").count() == 3 and pg.locator(".chip.tog").count() >= 1))
        sel = pg.evaluate("() => [...document.querySelectorAll('.seg button.on, .chip.on')].map((e) => getComputedStyle(e).backgroundColor)")
        res.append((f"P56 고른 상태 색이 하나 ({len(set(sel))}가지)", len(set(sel)) == 1))
        pg.goto(H + "#search"); pg.wait_for_timeout(600)
        bd = pg.evaluate("() => getComputedStyle(document.querySelector('.search-q')).borderTopColor"); ib = pg.evaluate("() => getComputedStyle(document.querySelector('.search-q')).backgroundColor")
        r = min(ratio(pg, bd, ib), ratio(pg, bd, pb))
        res.append((f"F12 검색 화면 입력 칸 테두리 대비 {r:.2f}:1 ≥ 3", r >= 3))
        pg.goto(H + "#c-meal"); pg.wait_for_timeout(700)
        res.append(("F2 학식 화면에 '열려요' 없음", "열려요" not in body()))
        pg.goto(H + "#notice"); pg.wait_for_timeout(800); pg.click(".feed [data-open] >> nth=0"); pg.wait_for_timeout(500)
        res.append(("P7 상세 창에 '다음 단계 기능' 같은 개발 메모 없음", "다음 단계 기능" not in pg.inner_text(".sheet")))
        res.append(("상세 창 '원문 열기'가 화면 안에 보임", pg.evaluate("() => { const a = [...document.querySelectorAll('.sheet a.btn.primary')][0]; const r = a && a.getBoundingClientRect(); return !!r && r.bottom <= innerHeight && r.top >= 0; }")))
        pg.keyboard.press("Escape")
        # 설정 (F16)
        pg.goto(H + "#setup"); pg.wait_for_timeout(600)
        res.append(("F16 설정이 여섯 부분, 한 번에 하나만", pg.locator(".sn-item").count() == 6 and pg.locator(".set-body").count() == 1))
        pg.click("[data-act=sec-next]"); pg.wait_for_timeout(200)
        res.append(("F16 '다음'으로 나의 조건", pg.inner_text(".set-body h2") == "나의 조건"))
        res.append(("12/3 나의 조건에 '모름' 단추·선택지 없음", "모름" not in pg.inner_text(".set-body") and pg.evaluate("() => ![...document.querySelectorAll('.set-body option')].some((o) => o.textContent === '모름')")))
        yr = ".set-body .row:has-text('학년') .seg button:has-text('3')"
        pg.click(yr); pg.wait_for_timeout(100); on1 = pg.get_attribute(yr, "aria-pressed")
        pg.click(yr); pg.wait_for_timeout(100); on2 = pg.get_attribute(yr, "aria-pressed")
        res.append((f"12/3 고른 단추를 다시 누르면 풀림 ({on1} → {on2})", on1 == "true" and on2 == "false"))
        bd = pg.evaluate("() => getComputedStyle(document.querySelector('#me-age')).borderTopColor")
        r = min(ratio(pg, bd, "rgb(255, 255, 255)"), ratio(pg, bd, pb))
        res.append((f"F12 설정 입력 칸(만 나이) 테두리 대비 {r:.2f}:1 ≥ 3", r >= 3))
        xs = pg.evaluate("() => [...document.querySelectorAll('.set-body .row')].filter((r) => r.offsetParent).map((r) => Math.round(r.children[1] ? r.children[1].getBoundingClientRect().left : -1))")
        res.append((f"설정 줄마다 고르는 단추가 같은 세로줄에서 시작 ({sorted(set(xs))})", len(set(xs)) == 1))
        pg.click("[data-sec=home]"); pg.wait_for_timeout(200)
        pg.click(".set-body .seg button:has-text('다크')"); pg.wait_for_timeout(200)
        res.append(("12/3 일반·다크는 설정 '표시·화면'에서 (홈 편집이 없어져서)", pg.evaluate("() => document.documentElement.dataset.theme") == "dark"))
        pg.click(".set-body .seg button:has-text('일반')")
        res.append(("12/3 설정 화면엔 아래 탭을 감춤 (저장 줄과 안 겹치게)", pg.locator(".tabnav").count() == 0))
        # 12/3 두 번째 피드백: 이름 눌러 홈, 포털 로그인 링크, 시간표
        pg.goto(H + "#c-haksa"); pg.wait_for_timeout(600); pg.click(".brand"); pg.wait_for_timeout(400)
        res.append(("12/3 왼쪽 '제주대 모아보기'를 누르면 홈", pg.evaluate("() => location.hash") == "#home" and pg.locator(".launcher .lt").count() == 6))
        pt = pg.evaluate("() => { const a = document.querySelector('header.top a.portal'); if (!a) return null; const r = a.getBoundingClientRect(); return { href: a.href, blank: a.target, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0, text: a.textContent }; }")
        res.append((f"12/3 머리에 학교 포털 로그인 링크 ({pt and pt['text']})", bool(pt) and pt["href"].startswith("https://portal.jejunu.ac.kr") and pt["blank"] == "_blank" and pt["inside"]))
        wd = pg.evaluate("() => new Date().getDay()")
        if 1 <= wd <= 6:
            res.append(("12/3 오늘 수업이 있으면 홈 맨 위에 한 줄", pg.locator(".tt-today").count() == 1 and ("통계학" in pg.inner_text(".tt-today") or "끝났어요" in pg.inner_text(".tt-today"))))   # 15시 넘으면 "오늘 수업은 끝났어요"
        pg.goto(H + "#timetable"); pg.wait_for_timeout(700)
        res.append(("12/3 시간표: 넣어 둔 수업 세 개가 칸에", pg.locator(".tt-c").count() == 3))
        res.append(("12/3 시간표는 '전체' 메뉴 맨 앞", (pg.click(".tabnav .tn >> nth=4"), pg.wait_for_timeout(200), pg.evaluate("() => document.querySelector('.ms-list a').getAttribute('href')"))[2] == "#timetable"))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        pg.click("[data-act=tt-new]"); pg.fill("#tt-name", "영어회화"); pg.click(".tt-form .seg button:has-text('금')")
        pg.select_option("#tt-s", "15:00"); pg.select_option("#tt-e", "16:30"); pg.fill("#tt-place", "인문대"); pg.click("[data-act=tt-save]"); pg.wait_for_timeout(300)
        pg.reload(); pg.wait_for_timeout(900)
        fri = pg.evaluate("() => [...document.querySelectorAll('.tt-c')].map((b) => b.getAttribute('aria-label')).filter((l) => l.includes('영어회화'))")
        res.append((f"12/3 시간표: 넣은 수업이 새로 고쳐도 남음 {fri}", len(fri) == 1 and fri[0].startswith("금 15:00~16:30")))
        pg.click("[data-act=tt-new]"); pg.fill("#tt-name", "잘못"); pg.select_option("#tt-s", "14:00"); pg.select_option("#tt-e", "13:00"); pg.wait_for_timeout(150)
        res.append(("12/3 시간표: 끝이 시작보다 앞이면 넣기 단추가 꺼짐", pg.is_disabled("[data-act=tt-save]")))
        pg.reload(); pg.wait_for_timeout(900)
        pg.click(".tt-c[data-tt=t1]"); pg.wait_for_timeout(200); pg.click("[data-act=tt-del]"); pg.wait_for_timeout(300)
        res.append(("12/3 시간표: 수업을 눌러 지울 수 있음", pg.locator(".tt-c[data-tt=t1]").count() == 0))
        res.append(("JS 오류 없음 (390)", not errs))
        ctx.close()

        # 12/4 카드 그리드: 1280 은 3열, 768 은 2열, 390 은 1열. 같은 줄 카드는 높이·아래 줄(ic-foot) 위치가 같다
        for w, cols in [(1280, 3), (768, 2), (390, 1)]:
            ctx = b.new_context(viewport={"width": w, "height": 900}); pg = ctx.new_page()
            pg.goto(H); pg.wait_for_timeout(1000); pg.evaluate(PREFS); pg.goto(H + "#notice"); pg.reload(); pg.wait_for_timeout(1200)
            g = pg.evaluate("""() => { const rows = {}; for (const c of document.querySelectorAll('.feed .icard')) { const r = c.getBoundingClientRect(); const k = Math.round(r.top);
                (rows[k] = rows[k] || []).push([Math.round(r.height), Math.round(c.querySelector('.ic-foot').getBoundingClientRect().top - r.top)]); }
              const v = Object.values(rows); return { cols: Math.max(...v.map((x) => x.length)), bad: v.filter((x) => new Set(x.map((y) => y[0])).size > 1 || new Set(x.map((y) => y[1])).size > 1).length }; }""")
            res.append((f"12/4 {w}px 카드 {g['cols']}열, 같은 줄 높이·아래 줄 맞음 (어긋난 줄 {g['bad']})", g["cols"] == cols and g["bad"] == 0))
            ctx.close()

        # 12/4 c2 첫 화면: 모든 너비에서 큰 칸 3열 × 2줄, 칸 크기 같고 화면 안
        for w in WIDTHS:
            ctx = b.new_context(viewport={"width": w, "height": 900}); pg = ctx.new_page()
            pg.goto(H); pg.wait_for_timeout(1000); pg.evaluate(PREFS); pg.reload(); pg.wait_for_timeout(1000)
            g = pg.evaluate("() => { const r = [...document.querySelectorAll('.launcher .lt')].map((a) => a.getBoundingClientRect()); const rows = new Set(r.map((q) => Math.round(q.top))); return { n: r.length, rows: rows.size, perRow: r.filter((q) => Math.round(q.top) === Math.round(r[0].top)).length, sizes: new Set(r.map((q) => Math.round(q.width) + 'x' + Math.round(q.height))).size, inside: r.every((q) => q.left >= 0 && q.right <= innerWidth) }; }")
            res.append((f"12/4 c2 {w}px 첫 화면 큰 칸 {g['perRow']}열 × {g['rows']}줄, 같은 크기, 화면 안", g["n"] == 6 and g["rows"] == 2 and g["perRow"] == 3 and g["sizes"] == 1 and g["inside"]))
            ctx.close()

        # 여섯 너비 × 여덟 화면
        bad = []
        for w in WIDTHS:
            ctx = b.new_context(viewport={"width": w, "height": 900}); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: None if "bus.jejunu.ac.kr" in (e.stack or "") else errs.append(str(e)))   # 버스 화면 안 학교 페이지 오류는 우리 것이 아님
            pg.goto(H); pg.wait_for_timeout(1200); pg.evaluate(PREFS)
            for name in PAGES:
                pg.goto(H + "#" + name); pg.reload(); pg.wait_for_timeout(1100)
                o = pg.evaluate(LAYOUT)
                # 12/3: 끝까지 내렸을 때 아래 고정 탭이 마지막 내용을 가리지 않음 (넓은 화면은 탭이 머리 안이라 해당 없음)
                tab_ok = pg.evaluate("() => { scrollTo(0, document.documentElement.scrollHeight); const n = document.querySelector('.tabnav'); if (!n || getComputedStyle(n).position !== 'fixed') return true; const last = document.querySelector('#app > footer, #app > :last-child'); return !last || last.getBoundingClientRect().bottom <= n.getBoundingClientRect().top + 1; }")
                for k, label in [("hscroll", "가로 넘침"), ("clip", "글자 잘림"), ("overlap", "겹침"), ("poke", "튀어나옴")]:
                    if o[k]: bad.append(f"{w} {name} {label}: {o[k] if k == 'hscroll' else o[k][:3]}")
                if not tab_ok: bad.append(f"{w} {name} 아래 탭이 마지막 내용을 가림")
            if errs: bad.append(f"{w} JS 오류 {errs[:1]}")
            ctx.close()
        res.append((f"F13·F14·(12/2) 여섯 너비×여덟 화면: 넘침·잘림·겹침·튀어나옴 0", not bad))
        b.close()
    fail = [r for r in res if not r[1]]
    for name, ok in res: print(("✓ " if ok else "✗ ") + name)
    for n in notes: print("  · " + n)
    for x in bad[:40]: print("    - " + x)
    print(f"\n{len(res) - len(fail)}/{len(res)} 통과")
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
