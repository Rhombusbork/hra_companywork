#!/usr/bin/env python3
"""d2 판(링크 ?v=d) 시험 — c2 시험에서 갈라, 공지를 펼치는 판(12/4)에 맞춤.
c2 판(링크 ?v=c) 시험. 12/4 다시 짬: 레퍼런스처럼 파란 바탕 큰 칸 화면(첫 화면·공지·학교 공지) → 간결한 목록 → 상세 창, 위 바·탭 줄 없음 (27 문서).
사용자 요청 하나하나(칸 여섯·순서·두 줄 엇갈림·휴대폰 넘김·PC 한눈에, 알약 띠·탭 줄 없음, 공지 안 큰 칸, 간결한 목록)와
여섯 너비 × 모든 화면의 넘침·잘림·겹침·튀어나옴, 칸 이름과 그림이 겹치지 않음을 잰다.

    python tests/d2_check.py [사이트를 서빙할 폴더]   # 기본: 저장소 맨 위 (site/d2 와 site/data 가 있어야 함)
"""
import sys, threading, functools, http.server, socketserver
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parent.parent)
WIDTHS = [360, 390, 600, 768, 1024, 1280]
PAGES = ["home", "notice", "n/school", "n/school/haksa", "n/dept", "n/out", "n/soon", "n/mine", "n/bm", "n/school/library", "c-scholar", "schedule", "c-meal", "bus", "college", "home-edit", "timetable", "setup", "search"]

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
  const out = { hscroll: 0, clip: [], overlap: [], poke: [], tile: [] };
  const W = document.documentElement.clientWidth;
  out.hscroll = document.documentElement.scrollWidth - W;
  const scrollers = '.bs-rows, .set-nav, .dept-list, textarea, select, input, iframe';
  const name = (el) => (el.className && el.className.baseVal === undefined ? String(el.className).split(' ')[0] : el.tagName) || el.tagName;
  const hiddenByDesign = (el) => el.closest('.sr') || (el.closest('details:not([open])') && !el.closest('summary') && el.tagName !== 'DETAILS');
  const vis = (el) => { if (hiddenByDesign(el)) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  for (const el of document.querySelectorAll('#app *')) {
    if (!vis(el) || el.closest(scrollers) || el.matches(scrollers)) continue;
    const s = getComputedStyle(el);
    if (s.overflowY !== 'hidden' && s.overflowX !== 'hidden' && s.overflow !== 'hidden') continue;
    if (s.webkitLineClamp && s.webkitLineClamp !== 'none') continue;
    if (s.textOverflow === 'ellipsis') continue;
    if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) out.clip.push(name(el) + ' ' + (el.textContent || '').trim().slice(0, 24));
  }
  const boxes = [...document.querySelectorAll('.toprow, .bs-head, .bt, .bs-note, .bs-below, .leaf-head, .nl, .page-head, .filter-bar, .cond-line, .list-card, .card, .set-body, .set-nav, .stale-note, .bus-frame, .college-card, .sched-top, .link-card, .icard, .bus-card, .col-list, .lib-card, .he-card, .my-sched, .fold, .fold-path, .fold-tiles, .fold-sub, .fold-list')].filter(vis);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.contains(b) || b.contains(a)) continue;
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.overlap.push(name(a) + '×' + name(b));
  }
  for (const card of document.querySelectorAll('.bt, .nl li, .college-card, .set-body, .list-card, .cond-line, .link-card, .icard')) {
    if (!vis(card)) continue;
    const c = card.getBoundingClientRect();
    for (const el of card.querySelectorAll('*')) {
      if (!vis(el) || el.closest(scrollers)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.bottom > c.bottom + 1) { out.poke.push(name(card) + '>' + name(el) + ' ' + (el.textContent || '').trim().slice(0, 20)); break; }
    }
  }
  // 칸 이름과 그림이 겹치지 않음
  for (const t of document.querySelectorAll('.bt')) {
    if (!vis(t)) continue;
    const l = t.querySelector('.bt-l').getBoundingClientRect(), a = t.querySelector('.bt-a').getBoundingClientRect();
    const tx = document.createRange(); tx.selectNodeContents(t.querySelector('.bt-l')); const tr = tx.getBoundingClientRect();
    if (Math.min(tr.right, a.right) - Math.max(tr.left, a.left) > 1 && Math.min(tr.bottom, a.bottom) - Math.max(tr.top, a.top) > 1) out.tile.push(t.textContent.trim());
  }
  // 칸 묶음이 넘기는 줄 밖(화면 밖)으로 잘리지 않음: 넘기는 줄(.bs-rows) 밖의 칸만
  for (const t of document.querySelectorAll('.bs-grid .bt, .tr-ic, .tr-back')) {
    if (!vis(t)) continue;
    const r = t.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) out.poke.push('잘린 칸 ' + (t.textContent || t.getAttribute('aria-label') || '').trim().slice(0, 16));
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
    H = base + "d2/"
    res, notes = [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: None if "bus.jejunu.ac.kr" in (e.stack or "") else errs.append(str(e)))   # 버스 화면 안 학교 페이지 오류는 우리 것이 아님
        # ---- 처음 온 사람 ----
        pg.goto(H); pg.wait_for_timeout(1500)
        tiles = pg.evaluate("() => [...document.querySelectorAll('.bs-rows .bt')].map((a) => [a.querySelector('.bt-l').textContent.replace(/[▾▴]/g, ''), a.getAttribute('href')])")
        res.append((f"첫 화면 큰 칸 여섯 {[t[0] for t in tiles]}", tiles == [["공지", "#notice"], ["장학", "#c-scholar"], ["일정", "#schedule"], ["학식", "#c-meal"], ["버스", "#bus"], ["단과대", "#college"]]))
        rows = pg.evaluate("() => [...document.querySelectorAll('.bs-row')].map((r) => [...r.querySelectorAll('.bt-l')].map((l) => l.textContent.replace(/[▾▴]/g, '')))")
        res.append((f"두 줄: 위 {rows[0] if rows else ''} / 아래 {rows[1] if len(rows) > 1 else ''}", rows == [["공지", "장학", "일정"], ["학식", "버스", "단과대"]]))
        off = pg.evaluate("() => { const r = [...document.querySelectorAll('.bs-row')].map((x) => x.querySelector('.bt').getBoundingClientRect().left); return r[1] - r[0]; }")
        res.append((f"두 줄이 엇갈림 (아래 줄이 {round(off)}px 오른쪽)", off > 30))
        res.append(("첫 화면에 위 바·탭 줄·알약 띠·오늘 수업·마감·추천 질문 없음", pg.evaluate("() => !document.querySelector('header.top, .tabnav, .pill, .tt-today, .due-band, .ask, .keep, .launcher')")))
        res.append(("첫 화면 바탕 전체가 파랑", pg.evaluate("() => getComputedStyle(document.body).backgroundColor") == "rgb(37, 99, 235)"))
        sc = pg.evaluate("() => { const s = document.querySelector('.bs-rows'); return { sw: s.scrollWidth, cw: s.clientWidth }; }")
        res.append((f"휴대폰(390): 칸 줄을 옆으로 넘김 ({sc['sw']} > {sc['cw']})", sc["sw"] > sc["cw"] + 20))
        res.append(("설정·검색·포털로 가는 작은 아이콘이 오른쪽 위에", pg.locator(".toprow a[href='#setup']").count() == 1 and pg.locator(".toprow a[href='#search']").count() == 1))
        # 단과대: 학과 없음
        pg.goto(H + "#college"); pg.wait_for_timeout(400)
        res.append(("단과대(학과 없음): 학과 넣기 단추", pg.locator(".college-card a[href='#dept']").count() == 1))
        pg.evaluate(PREFS); pg.goto(H + "#college"); pg.reload(); pg.wait_for_timeout(1200)
        res.append(("단과대(학과 있음): 내 단과대 하나만 (약학대학)", "약학대학" in pg.inner_text(".college-card") and pg.inner_text(".college-card").count("대학") == 1))
        # ---- 공지: 화면을 넘기지 않고 첫 화면에서 펼친다 (12/4 d 판) ----
        pg.goto(H + "#home"); pg.wait_for_timeout(700)
        pg.click("[data-tile=notice]"); pg.wait_for_timeout(500)
        res.append(("공지를 누르면 첫 화면 칸은 그대로, 아래로 판이 펼쳐짐 (#notice)", pg.evaluate("() => location.hash") == "#notice" and pg.locator(".bs-rows .bt").count() == 6 and pg.locator(".fold").count() == 1))
        res.append(("열린 칸 표시: 공지 칸이 '펼침'(aria-expanded), 다시 누르면 접힘 링크", pg.get_attribute(".bs-rows [data-tile=notice]", "aria-expanded") == "true" and pg.get_attribute(".bs-rows [data-tile=notice]", "href") == "#home"))
        nt = pg.evaluate("() => [...document.querySelectorAll('.fold-tiles .bt-l')].map((l) => l.textContent.replace(/[▾▴]/g, ''))")
        res.append((f"판 안 칸 {nt}", nt == ["학교", "내 학과", "제주·대외", "마감 임박", "내 맞춤", "북마크"]))
        pg.click(".fold-tiles [data-tile=school]"); pg.wait_for_timeout(500)
        crumbs = pg.evaluate("() => [...document.querySelectorAll('.fold-path .fp')].map((x) => x.textContent.replace('›', '').trim())")
        res.append((f"학교를 누르면 같은 판에서 한 단계 더 펼침, 경로 {crumbs}", pg.evaluate("() => location.hash") == "#n/school" and crumbs == ["공지", "학교"] and pg.locator(".fold-chips .chip").count() >= 5))
        chips = pg.evaluate("() => [...document.querySelectorAll('.fold-chips .chip')].map((c) => [c.dataset.cat, +c.querySelector('.n').textContent])")
        ids = [c[0] for c in chips]
        res.append((f"분류: 글이 확실히 적은 것만 기타로 {ids}", ids[0] == "all" and "haksa" in ids and ids[-1] == "etc" and not any(x in ids for x in ["contest", "staff", "edu"])))
        pg.click(".fold-chips [data-cat=etc]"); pg.wait_for_timeout(400)
        etc_n = pg.locator(".fold-list .nr").count(); etc_chip = chips[-1][1]
        res.append((f"기타: 칩 숫자({etc_chip}) = 목록 글 수, '분류 없는 글' 안내, 장학 글은 '장학' 칸으로 빠짐", (etc_n == etc_chip or etc_n == 10) and "분류 없는 글" in pg.inner_text(".fold-note") and not __import__("re").search("장학금|장학생", " ".join(pg.evaluate("() => [...document.querySelectorAll('.fold-list .nr-t')].map((x) => x.textContent)")))))
        pg.click(".fold-chips [data-cat=etc]"); pg.wait_for_timeout(300)
        pg.click(".fold-chips [data-cat=haksa]"); pg.wait_for_timeout(500)
        crumbs = pg.evaluate("() => [...document.querySelectorAll('.fold-path .fp')].map((x) => x.textContent.replace('›', '').trim())")
        res.append((f"분류를 누르면 바로 아래 목록, 경로 {crumbs}", pg.evaluate("() => location.hash") == "#n/school/haksa" and crumbs == ["공지", "학교", "학사"] and pg.locator(".fold-list .nr").count() > 0))
        res.append(("세 단계가 한 화면에: 첫 화면 칸 · 판 칸 · 분류 칩 · 목록이 위에서 아래로", pg.evaluate("() => { const y = (s) => document.querySelector(s).getBoundingClientRect().top; return y('.bs-rows') < y('.fold-tiles') && y('.fold-tiles') < y('.fold-chips') && y('.fold-chips') < y('.fold-list'); }")))
        res.append(("목록 한 줄은 간결: 날짜칸·제목·어디 글만", pg.evaluate("() => [...document.querySelectorAll('.fold-list .nl li')].every((li) => li.querySelector('.nr-when') && li.querySelector('.nr-t') && !li.querySelector('.badge, .ai-line, .star, .meta'))")))
        pg.go_back(); pg.wait_for_timeout(500)
        res.append(("휴대폰 뒤로 = 한 단계 접기 (#n/school/haksa → #n/school)", pg.evaluate("() => location.hash") == "#n/school" and pg.locator(".fold-list").count() == 0))
        pg.click(".fold-path a[href='#notice']"); pg.wait_for_timeout(400)
        res.append(("경로의 '공지'를 누르면 그 단계까지 접힘", pg.evaluate("() => location.hash") == "#notice" and pg.locator(".fold-sub").count() == 0))
        pg.click("[data-act=fold-up]"); pg.wait_for_timeout(400)
        res.append(("닫기를 누르면 판이 다 접혀 첫 화면", pg.evaluate("() => location.hash") == "#home" and pg.locator(".fold").count() == 0))
        pg.goto(H + "#n/school/haksa"); pg.wait_for_timeout(600)
        pg.click(".fold-list [data-open] >> nth=0"); pg.wait_for_timeout(500)
        res.append(("목록 줄을 누르면 상세 창, 원문 열기가 화면 안", pg.locator(".sheet").count() == 1 and pg.evaluate("() => { const a = document.querySelector('.sheet a.btn.primary'); const r = a && a.getBoundingClientRect(); return !!r && r.bottom <= innerHeight && r.top >= 0; }")))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        pg.goto(H + "#n/soon"); pg.wait_for_timeout(600)
        dds = pg.evaluate("() => [...document.querySelectorAll('.fold-list .nr-when b')].map((b) => b.textContent)")
        nums = [0 if d == "오늘" else int(d[2:]) for d in dds if d == "오늘" or d.startswith("D-")]
        res.append((f"마감 임박: 7일 안만, 가까운 순 {dds[:6]}", len(nums) == len(dds) and all(x <= 7 for x in nums) and nums == sorted(nums)))
        pg.goto(H + "#n/bm"); pg.wait_for_timeout(500)
        res.append(("북마크(비었을 때) 안내 한 줄", "북마크한 글이 없어요" in pg.inner_text(".fold")))
        pg.emulate_media(reduced_motion="reduce"); pg.goto(H + "#notice"); pg.wait_for_timeout(300)
        res.append(("'움직임 줄이기' 기기에선 펼침 움직임 없음", pg.evaluate("() => getComputedStyle(document.querySelector('.fold')).animationName") == "none"))
        pg.emulate_media(reduced_motion="no-preference")
        # ---- 다른 화면 ----
        res.append(("어느 화면에도 탭 줄·옛 머리 없음", all((pg.goto(H + "#" + r), pg.wait_for_timeout(300), pg.locator(".tabnav, header.top").count())[2] == 0 for r in ["c-scholar", "schedule", "c-meal", "bus", "setup"])))
        pg.goto(H + "#c-scholar"); pg.wait_for_timeout(600)
        res.append(("장학은 원래 화면 (내 조건 한 줄 + 거르기 + 묶음), 뒤로는 '처음'", pg.locator(".cond-line").count() == 1 and pg.locator(".filter-bar").count() == 1 and pg.get_attribute(".tr-back", "href") == "#home"))
        pg.goto(H + "#schedule"); pg.wait_for_timeout(600)
        res.append(("일정 위에 오늘 수업 줄과 '시간표 ›'", pg.locator(".sched-top a.tt-link[href='#timetable']").count() == 1))
        pg.goto(H + "#timetable"); pg.wait_for_timeout(600)
        res.append(("시간표 뒤로는 '일정'", pg.get_attribute(".tr-back", "href") == "#schedule" and pg.locator(".tt-c").count() == 3))
        pg.goto(H + "#bus"); pg.wait_for_timeout(500)
        res.append(("버스: 학교 실시간 화면을 안에 + 새 창 링크", pg.locator(".bus-frame iframe[src='https://bus.jejunu.ac.kr/']").count() == 1 and pg.locator(".bus-foot a[target=_blank]").count() == 1))
        pg.goto(H + "#setup"); pg.wait_for_timeout(600)
        res.append(("설정은 여섯 부분, 예전 '← 홈' 없음", pg.locator(".sn-item").count() == 6 and pg.locator("a.back").count() == 0))
        pg.click("[data-sec=home]"); pg.wait_for_timeout(200); pg.click(".set-body .seg button:has-text('다크')"); pg.wait_for_timeout(200)
        res.append(("다크 바꾸기 됨", pg.evaluate("() => document.documentElement.dataset.theme") == "dark"))
        pg.click(".set-body .seg button:has-text('일반')")
        # ---- 기능 세션 lib 을 붙인 것 (12/4) ----
        pg.goto(H + "#n/soon"); pg.wait_for_timeout(600)
        res.append(("조원 피드백: 7일 안 마감 날짜 칸은 붉은색", pg.evaluate("() => { const e = document.querySelector('.fold-list .nr-when.hot'); return !e || getComputedStyle(e).backgroundColor === 'rgb(220, 38, 38)'; }")))
        pg.goto(H + "#bus"); pg.wait_for_timeout(600)
        bl = pg.inner_text(".bus-line")
        res.append((f"버스: 다음 차 한 줄 ('{bl}') + 정류장 고르기 + '시간표로 짐작' 표시", bool(bl) and pg.locator(".bus-stop select option").count() >= 10 and "짐작" in pg.inner_text(".bus-guess")))
        pg.select_option(".bus-stop select", "학생회관"); pg.wait_for_timeout(300)
        res.append(("버스: 정류장을 바꾸면 시간표 제목도 그 정류장", "학생회관" in pg.inner_text(".bus-table summary")))
        pg.goto(H + "#college"); pg.wait_for_timeout(500)
        res.append(("조원 피드백: 단과대 — 내 단과대 맨 위 + 모든 단과대 목록(링크)", pg.locator(".college-card.mine").count() == 1 and pg.locator(".col-list li").count() >= 12 and pg.locator(".col-list a[target=_blank]").count() >= 20))
        pg.goto(H + "#n/school/library"); pg.wait_for_timeout(500)
        res.append(("도서관 목록 위에 앱·홈페이지 단추 (App Store·Play)", pg.locator(".lib-card a[href*='apps.apple.com']").count() == 1 and pg.locator(".lib-card a[href*='play.google.com']").count() == 1))
        pg.goto(H + "#schedule"); pg.wait_for_timeout(600)
        pg.click("[data-act=mine-open]"); pg.fill("#mine-title", "팀플 회의"); pg.fill("#mine-time", "19:00"); pg.click("[data-act=mine-add]"); pg.wait_for_timeout(300)
        res.append(("내 일정: 넣으면 목록과 오늘 칸에 뜨고, 구글 캘린더 링크", "팀플 회의" in pg.inner_text(".my-sched") and pg.locator(".my-sched a[href*='calendar.google.com']").count() == 1 and pg.locator(".cd.sel .dot.mine, .cd.today .dot.mine").count() >= 1))
        pg.reload(); pg.wait_for_timeout(900)
        res.append(("내 일정: 새로 고쳐도 남음", "팀플 회의" in pg.inner_text(".my-sched")))
        pg.goto(H + "#home-edit"); pg.wait_for_timeout(500)
        pg.click(".he-list li:has-text('버스') input"); pg.click("[data-act=he-save]"); pg.wait_for_timeout(300)
        pg.goto(H + "#home"); pg.wait_for_timeout(500)
        res.append(("첫 화면 맞추기: 칸을 숨기면 첫 화면에서 빠짐 (이 기기 크기만)", pg.locator(".bs-rows .bt").count() == 5 and pg.locator(".bs-rows [data-tile=bus]").count() == 0))
        pg.goto(H + "#home-edit"); pg.wait_for_timeout(400); pg.select_option(".he-card select", "notice"); pg.click("[data-act=he-save]"); pg.wait_for_timeout(300)
        pg.goto(H); pg.reload(); pg.wait_for_timeout(1200)
        res.append(("들어올 때 열 화면을 '공지'로 정하면 그냥 주소가 공지로", pg.evaluate("() => location.hash") == "#notice"))
        pg.goto(H + "#home-edit"); pg.wait_for_timeout(400); pg.click(".he-acts .btn:has-text('처음대로')"); pg.wait_for_timeout(300)
        res.append(("JS 오류 없음 (390)", not errs))
        ctx.close()

        # ---- 넓은 화면: 칸 여섯이 한눈에, 가운데 ----
        ctx = b.new_context(viewport={"width": 1280, "height": 860}); pg = ctx.new_page()
        pg.goto(H); pg.wait_for_timeout(1000); pg.evaluate(PREFS); pg.reload(); pg.wait_for_timeout(1000)
        g = pg.evaluate("() => { const r = [...document.querySelectorAll('.bs-rows .bt')].map((a) => a.getBoundingClientRect()); const l = Math.min(...r.map((q) => q.left)), rt = Math.max(...r.map((q) => q.right)); return { inside: r.every((q) => q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight), mid: Math.round((l + rt) / 2 - innerWidth / 2) }; }")
        res.append((f"PC(1280): 칸 여섯이 한 화면 안, 묶음이 가운데 (어긋남 {g['mid']}px)", g["inside"] and abs(g["mid"]) <= 12))
        ctx.close()

        # ---- 여섯 너비 × 모든 화면 ----
        bad = []
        for w in WIDTHS:
            ctx = b.new_context(viewport={"width": w, "height": 900}); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: None if "bus.jejunu.ac.kr" in (e.stack or "") else errs.append(str(e)))
            pg.goto(H); pg.wait_for_timeout(1000); pg.evaluate(PREFS)
            for name in PAGES:
                pg.goto(H + "#" + name); pg.reload(); pg.wait_for_timeout(900)
                o = pg.evaluate(LAYOUT)
                for k, label in [("hscroll", "가로 넘침"), ("clip", "글자 잘림"), ("overlap", "겹침"), ("poke", "튀어나옴"), ("tile", "칸 이름·그림 겹침")]:
                    if o[k]: bad.append(f"{w} {name} {label}: {o[k] if k == 'hscroll' else o[k][:3]}")
            if errs: bad.append(f"{w} JS 오류 {errs[:1]}")
            ctx.close()
        res.append((f"여섯 너비 × {len(PAGES)}화면: 넘침·잘림·겹침·튀어나옴·칸 이름과 그림 겹침 0", not bad))
        b.close()
    fail = [r for r in res if not r[1]]
    for name, ok in res: print(("✓ " if ok else "✗ ") + name)
    for x in bad[:40]: print("    - " + x)
    print(f"\n{len(res) - len(fail)}/{len(res)} 통과")
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
