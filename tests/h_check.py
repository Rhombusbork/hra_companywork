#!/usr/bin/env python3
"""h 판(기본 판 + 12/2 피드백 전부 + 책 원칙 다시, 23 문서)을 피드백 번호(F)별로 확인한다.
여섯 너비(360·390·600·768·1024·1280) × 여덟 화면에서 가로 넘침·글자 잘림·칸 겹침·칸 밖으로 튀어나옴(사용자 12/2: g 의 아쉬운 점)도 잰다.

    python tests/h_check.py [사이트를 서빙할 폴더]   # 기본: 저장소 맨 위 (site/h 와 site/data 가 있어야 함)
"""
import sys, threading, functools, http.server, socketserver
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parent.parent)
WIDTHS = [360, 390, 600, 768, 1024, 1280]
PAGES = ["home", "c-scholar", "c-program", "c-haksa", "c-dept", "setup", "schedule", "c-meal"]

PREFS = """() => { const k = "jnu-moa-prefs-v1"; const p = JSON.parse(localStorage.getItem(k));
  p.depts = ["pharmacy-1"]; p.rest = ["baekdu","six","one","sara"]; p.cats = [...new Set([...(p.cats||[]), "program", "haksa", "scholar"])];
  p.me = { ...(p.me||{}), income: 9, gpa: 3.2, year: 2, status: "재학" }; p.done = true; p.home = { order: null, hidden: [] };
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
  const boxes = [...document.querySelectorAll('.hcard, .link-card, .page-head, .filter-bar, .cond-line, .list-card, .catbar-wrap, header.top, .set-body, .set-nav, .card')].filter(vis);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.contains(b) || b.contains(a)) continue;
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.overlap.push(name(a) + '×' + name(b));
  }
  for (const card of document.querySelectorAll('.hcard, .link-card, .set-body, .list-card, .cond-line')) {
    if (!vis(card)) continue;
    const c = card.getBoundingClientRect();
    for (const el of card.querySelectorAll('*')) {
      if (!vis(el) || el.closest(scrollers)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.bottom > c.bottom + 1) { out.poke.push(name(card) + '>' + name(el) + ' ' + (el.textContent || '').trim().slice(0, 20)); break; }
    }
  }
  // 4) 탭·설정 목차·칩이 화면이나 칸 밖으로 나가 잘리지 않음
  for (const c of document.querySelectorAll('.catbar .chip, .sn-item, .tagrow .chip, .fb-row .chip, .seg button')) {
    if (!vis(c)) continue;
    const r = c.getBoundingClientRect(), box = (c.closest('.hcard, .list-card, .cond-line, .set-body') || document.documentElement).getBoundingClientRect();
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
    H = base + "h/"
    res, notes = [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(H); pg.wait_for_timeout(1500)
        pg.evaluate(PREFS); pg.goto(H + "#home"); pg.reload(); pg.wait_for_timeout(1500)
        body = lambda: pg.inner_text("body")
        t = body()
        res.append(("F4 홈에 격자(react-grid-layout) 없음", pg.locator(".react-grid-layout, .react-grid-item").count() == 0))
        res.append(("F15 큰 파랑 '가장 먼저 마감' 칸 없음", pg.locator(".t-urgent, .tone-blue").count() == 0 and "가장 먼저 마감" not in t))
        order = pg.evaluate("() => [...document.querySelectorAll('.hcard')].map((c) => c.dataset.card)")
        res.append(("F15 가까운 마감이 학식·장학·내 학과 아래", all(order.index("due") > order.index(x) for x in ["meal", "schol", "dept"])))
        res.append(("F17 초록 점 없음, '새 글'은 글자", pg.locator(".new-dot").count() == 0))
        res.append(("F17 달력 점에 범례", pg.locator(".hc-cal .legend").count() == 1))
        sc = pg.inner_text(".hc-schol")
        res.append(("F18 장학 칸 첫 묶음이 '내 해당'", pg.evaluate("() => (document.querySelector('.hc-schol .grp-h') || {}).textContent || ''").startswith("내 해당")))
        res.append(("F20 장학 칸에 입력 칸·곧 마감 줄·주의 문구 없음", pg.locator(".hc-schol select, .hc-schol input, .hc-schol .soon-strip").count() == 0 and "틀릴 수 있어요" not in sc))
        res.append(("F20 장학 칸 위에 내 조건 한 줄", "내 조건:" in sc))
        res.append(("F21 홈 칸마다 테두리", pg.evaluate("() => [...document.querySelectorAll('.hcard')].every((c) => parseFloat(getComputedStyle(c).borderTopWidth) > 0)")))
        dup = pg.evaluate("() => { const ids = [...document.querySelectorAll('.hgrid [data-open]')].map((a) => a.dataset.open); return ids.length - new Set(ids).size; }")
        res.append(("F22 홈에 같은 글이 두 번 안 나옴", dup == 0))
        res.append(("F22 홈에 장학 분류 칸(중복) 없음", pg.locator("[data-card='cat-scholar']").count() == 0))
        res.append(("F23 '모두 보기'는 모두 칸 맨 아래(hc-foot)", pg.evaluate("() => [...document.querySelectorAll('.hgrid .more-link')].every((a) => a.closest('.hc-foot') && !a.closest('.hc-foot').nextElementSibling)")))
        res.append(("F19 '비공식' 띠 없음", "비공식" not in t))
        res.append(("F7 '지난번 들어온 뒤 새 글은 없어요' 같은 빈 안내 없음", "새 글은 없어요" not in t))
        res.append(("F4 홈 칸에 위치 애니메이션 없음", pg.evaluate("() => [...document.querySelectorAll('.hcell, .hcard')].every((e) => getComputedStyle(e).transitionDuration.split(',').every((d) => parseFloat(d) === 0))")))
        # 편집: 순서 바꾸기·숨기기
        pg.click("[data-act=edit-open]"); pg.wait_for_timeout(200)
        first = order[0]
        pg.click(f"[aria-label$='아래로'] >> nth=0"); pg.wait_for_timeout(300)
        order2 = pg.evaluate("() => [...document.querySelectorAll('.hcard')].map((c) => c.dataset.card)")
        res.append(("홈 편집: ↓ 로 칸 순서가 바뀜", order2[1] == first))
        pg.click("text=처음 순서로"); pg.click("[data-act=edit-done]"); pg.wait_for_timeout(300)

        # 분류 화면 틀 (F3·F19): 제목 = 탭 이름, 설명 한 줄
        for h in ["c-haksa", "c-scholar", "c-program", "c-dept", "schedule", "c-meal"]:
            pg.goto(H + "#" + h); pg.wait_for_timeout(700)
            cur = pg.evaluate("() => (document.querySelector('.catbar [aria-current=page]') || {}).textContent || ''")
            ttl = pg.evaluate("() => (document.querySelector('.page-head h2') || {}).textContent || ''")
            desc = pg.evaluate("() => (document.querySelector('.page-head .page-desc') || {}).textContent || ''")
            res.append((f"F3 {h}: 제목('{ttl}') = 탭 이름, 설명 한 줄", ttl == cur and len(desc) > 5))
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
        res.append(("F11 '제주대 공식 교내활동 공지로 이동'·'시설물 예약 페이지로 이동'", "제주대 공식 교내활동 공지로 이동" in t and "시설물 예약 페이지로 이동" in t))
        res.append(("F11 바로가기에 제주대 공지 줄 없음", pg.locator(".links .lc-when").count() == 0))
        # 장학 (F5·F6)
        pg.goto(H + "#c-scholar"); pg.wait_for_timeout(700)
        res.append(("F5 장학 화면 위: 내 조건은 한 줄(입력 칸 안 보임)", pg.locator(".cond-line").count() == 1 and pg.locator(".cond-line select, .cond-line input").count() == 0))
        pg.click("[data-act=cond-open]"); pg.wait_for_timeout(200)
        res.append(("F5 '바꾸기'를 누르면 입력 칸이 펼쳐짐", pg.locator(".cond-line select").count() == 1))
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
        # 12/2 화면 점검 2차: 홈 장학 칸과 장학 화면의 숫자가 같음 (G1·P25)
        pg.goto(H + "#home"); pg.wait_for_timeout(800)
        foot = pg.evaluate("() => (document.querySelector('.hc-schol .hc-foot') || {}).textContent || ''")
        pg.goto(H + "#c-scholar"); pg.wait_for_timeout(700)
        fit = pg.evaluate("() => (document.querySelector('[data-schol-mode=fit] .n') || {}).textContent || ''")
        yes_h = pg.evaluate("() => (document.querySelector('[data-schol-mode=yes] .n') || {}).textContent || ''")
        res.append((f"G1 장학 숫자 일치: 홈 '{foot.strip()}' = 장학 화면 '내 해당 + 조건 확인 {fit}'", fit and f"장학 {fit}건" in foot))
        res.append(("보기(하나만 고름)는 분할 단추, 거르기는 ✓ 칩으로 나뉨", pg.locator(".view-seg button").count() == 3 and pg.locator(".chip.tog").count() >= 1))
        sel = pg.evaluate("() => [...document.querySelectorAll('.seg button.on, .chip.on, .catbar [aria-current=page]')].map((e) => getComputedStyle(e).backgroundColor)")
        res.append((f"P56 고른 상태 색이 하나 ({len(set(sel))}가지)", len(set(sel)) == 1))
        pg.goto(H + "#search"); pg.wait_for_timeout(600)
        bd = pg.evaluate("() => getComputedStyle(document.querySelector('.search-q')).borderTopColor"); ib = pg.evaluate("() => getComputedStyle(document.querySelector('.search-q')).backgroundColor")
        r = min(ratio(pg, bd, ib), ratio(pg, bd, pb))
        res.append((f"F12 검색 화면 입력 칸 테두리 대비 {r:.2f}:1 ≥ 3", r >= 3))
        pg.goto(H + "#c-meal"); pg.wait_for_timeout(700)
        res.append(("F2 학식 화면에 '열려요' 없음", "열려요" not in body()))
        pg.goto(H + "#home"); pg.wait_for_timeout(800); pg.click(".hc-schol [data-open] >> nth=0"); pg.wait_for_timeout(500)
        res.append(("P7 상세 창에 '다음 단계 기능' 같은 개발 메모 없음", "다음 단계 기능" not in pg.inner_text(".sheet")))
        res.append(("상세 창 '원문 열기'가 화면 안에 보임", pg.evaluate("() => { const a = [...document.querySelectorAll('.sheet a.btn.primary')][0]; const r = a && a.getBoundingClientRect(); return !!r && r.bottom <= innerHeight && r.top >= 0; }")))
        pg.keyboard.press("Escape")
        # 설정 (F16)
        pg.goto(H + "#setup"); pg.wait_for_timeout(600)
        res.append(("F16 설정이 여섯 부분, 한 번에 하나만", pg.locator(".sn-item").count() == 6 and pg.locator(".set-body").count() == 1))
        pg.click("[data-act=sec-next]"); pg.wait_for_timeout(200)
        res.append(("F16 '다음'으로 나의 조건", pg.inner_text(".set-body h2") == "나의 조건"))
        bd = pg.evaluate("() => getComputedStyle(document.querySelector('#me-age')).borderTopColor")
        r = min(ratio(pg, bd, "rgb(255, 255, 255)"), ratio(pg, bd, pb))
        res.append((f"F12 설정 입력 칸(만 나이) 테두리 대비 {r:.2f}:1 ≥ 3", r >= 3))
        xs = pg.evaluate("() => [...document.querySelectorAll('.set-body .row')].filter((r) => r.offsetParent).map((r) => Math.round(r.children[1] ? r.children[1].getBoundingClientRect().left : -1))")
        res.append((f"설정 줄마다 고르는 단추가 같은 세로줄에서 시작 ({sorted(set(xs))})", len(set(xs)) == 1))
        res.append(("JS 오류 없음 (390)", not errs))
        ctx.close()

        # 여섯 너비 × 여덟 화면
        bad = []
        for w in WIDTHS:
            ctx = b.new_context(viewport={"width": w, "height": 900}); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(H); pg.wait_for_timeout(1200); pg.evaluate(PREFS)
            for name in PAGES:
                pg.goto(H + "#" + name); pg.reload(); pg.wait_for_timeout(1100)
                o = pg.evaluate(LAYOUT)
                # F13: 탭 줄이 아래 내용과 겹치지 않음
                tab_ok = pg.evaluate("() => { const t = document.querySelector('.catbar-wrap'); if (!t) return true; const n = t.nextElementSibling; return !n || n.getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 1; }")
                for k, label in [("hscroll", "가로 넘침"), ("clip", "글자 잘림"), ("overlap", "겹침"), ("poke", "튀어나옴")]:
                    if o[k]: bad.append(f"{w} {name} {label}: {o[k] if k == 'hscroll' else o[k][:3]}")
                if not tab_ok: bad.append(f"{w} {name} 탭 줄 겹침")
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
