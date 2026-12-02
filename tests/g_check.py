#!/usr/bin/env python3
"""g 판(기본 판 + 12/2 피드백 전부 + 책 원칙, 22 문서)을 피드백 번호(F)별로 확인한다.  python tests/g_check.py
네 너비(360·390·768·1280)에서 가로 넘침·JS 오류도 본다."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import ui_check
from playwright.sync_api import sync_playwright

PREFS = """() => { const k = "jnu-moa-prefs-v1"; const p = JSON.parse(localStorage.getItem(k));
  p.depts = ["pharmacy-1"]; p.rest = ["baekdu","six","one","sara"]; p.cats = [...new Set([...(p.cats||[]), "program", "haksa", "scholar"])];
  p.me = { ...(p.me||{}), income: 9, gpa: 3.2, year: 2, status: "재학" }; p.home = null; localStorage.setItem(k, JSON.stringify(p)); }"""
LUM = """(c) => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); }"""


def ratio(pg, a, b):
    l1, l2 = pg.evaluate(LUM, a), pg.evaluate(LUM, b)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def main():
    srv, base = ui_check.serve()
    G = base + "/site/g/"
    res = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(base + "/site/?v=g"); pg.wait_for_timeout(1500)
        res.append(("?v=g 가 g 판으로 넘어감", "/site/g/" in pg.url))
        onb = pg.inner_text(".onb")
        res.append(("F16 처음 설정 4단계에 이름 (학과·나의 조건·볼 것·홈 화면)", all(w in onb for w in ["학과", "나의 조건", "볼 것", "홈 화면"])))
        pg.click("[data-act=next]"); pg.wait_for_timeout(300)
        res.append(("F16 나의 조건은 넣지 않고 넘어갈 수 있음", pg.locator("[data-act=skip-step]").count() == 1))
        pg.click("[data-act=skip]"); pg.wait_for_timeout(1000)
        pg.evaluate(PREFS); pg.reload(); pg.wait_for_timeout(1500)
        t = pg.inner_text("body")
        res.append(("F13·F19 층 라벨·'비공식' 띠 없음", "모두에게 필요한 것" not in t and "비공식" not in t))
        res.append(("F17 초록 점 없음", pg.locator(".new-dot").count() == 0))
        cut = pg.evaluate("""() => { let n = 0; document.querySelectorAll('.t-list .items').forEach((ul) => { const bt = ul.getBoundingClientRect().bottom;
          ul.querySelectorAll(':scope > li').forEach((li) => { if (getComputedStyle(li).visibility !== 'hidden' && li.getBoundingClientRect().bottom > bt + 1) n++; }); }); return n; }""")
        res.append(("F4 홈 칸에 반쯤 잘린 글 없음", cut == 0))
        res.append(("F15 가장 가까운 마감이 파랑 칸 아님", pg.locator(".tile-urgent.tone-blue").count() == 0))
        order = pg.evaluate("""() => [...document.querySelectorAll('.b-tile')].map((t) => [t.className.match(/tile-(\\S+)/)[1], t.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map((x) => x[0])""")
        res.append(("F15 가장 가까운 마감이 학식·장학 아래", order.index("urgent") > order.index("schol") and order.index("urgent") > order.index("meal")))
        st = pg.inner_text(".t-schol")
        res.append(("F20 장학 칸에 입력 칸·곧 마감 줄·주의 문구 없음", pg.locator(".t-schol select, .t-schol .soon-strip").count() == 0 and "틀릴 수 있어요" not in st))
        res.append(("F23 장학 칸 '모두 보기'가 칸 맨 아래", pg.evaluate("() => { const a = document.querySelector('.t-schol .more-link'); return !!a && !a.nextElementSibling; }")))
        res.append(("F22 홈에 장학 분류 칸(중복) 없음", pg.locator(".tile-cat .card-head h2", has_text="장학").filter(has_text="장학").count() == 0 or pg.evaluate("() => ![...document.querySelectorAll('.tile-cat h2')].some((h) => h.textContent.trim() === '장학')")))
        res.append(("F21 홈 칸에 테두리", pg.evaluate("() => getComputedStyle(document.querySelector('.b-tile')).borderTopWidth") != "0px"))
        for h in ["c-haksa", "c-program", "c-scholar", "c-career"]:
            pg.goto(G + "#" + h); pg.wait_for_timeout(700)
            t = pg.inner_text("body")
            res.append((f"F2·F9 {h}: '언제 열리나'·'늘 열려'·'지금 열림' 없음", all(w not in t for w in ["언제 열리나", "늘 열려", "지금 열림", "포털에서 하는"])))
            res.append((f"F3 {h}: 제목 아래 설명 한 줄", pg.locator(".page-desc").count() == 1))
        pg.goto(G + "#c-program"); pg.wait_for_timeout(600)
        t = pg.inner_text("body")
        # 글 출처(src)에는 사이트 이름 '제대로 산학1번지'가 남는다 (원문을 찾아가는 데 필요). 분류 설명·칩에서만 뺀다
        lab = pg.inner_text(".page-desc") + pg.inner_text(".tagrow")
        res.append(("F8 프로그램: 설명·칩에 '제대로 산학1번지' 없음, 칩 '현장실습·인턴십'", "제대로 산학1번지" not in lab and "현장실습·인턴십" in lab))
        res.append(("F11 교내활동·시설물 예약 카드는 '…로 이동'", "'교내활동' 메뉴로 이동" in t and "'시설물 예약' 메뉴로 이동" in t))
        pg.goto(G + "#c-scholar"); pg.wait_for_timeout(700)
        res.append(("F5 장학: 내 조건 한 줄(입력 칸은 접힘)", pg.locator(".cond-sum").count() == 1 and pg.locator(".cond-sum select").count() == 0))
        res.append(("F6 장학: 필터는 따로 한 줄, 건수 표시", pg.locator(".filter-row .chip .n").count() == 3))
        res.append(("F7 '이 브라우저' 저장 안내 없음", "브라우저" not in pg.inner_text(".schol-filter")))
        pg.click("[data-act=cond-edit]"); pg.wait_for_timeout(300)
        res.append(("F5 '바꾸기'를 누르면 입력 칸이 펼쳐짐", pg.locator(".cond-sum select").count() == 1))
        pg.goto(G + "#search"); pg.wait_for_timeout(600)
        r = ratio(pg, pg.evaluate("() => getComputedStyle(document.querySelector('.search-q')).borderTopColor"), pg.evaluate("() => getComputedStyle(document.body).backgroundColor"))
        res.append((f"F12 검색창 테두리 대비 {r:.2f}:1 ≥ 3 (WCAG 1.4.11)", r >= 3))
        pg.goto(G + "#setup"); pg.wait_for_timeout(600)
        res.append(("F16 설정이 부분으로 나뉨 (목차 6개, 한 부분만 보임)", pg.locator(".sn-item").count() == 6 and pg.locator(".setup-body > h2").count() == 1))
        # 12/3 사용자 캡처: 1호관(메뉴판 보기 줄이 붙는 식당)에서 학식 메뉴 상자가 잘리지 않음 (다크 모드)
        pg.emulate_media(color_scheme="dark")
        pg.evaluate('() => { const k="jnu-moa-prefs-v1"; const p=JSON.parse(localStorage.getItem(k)); p.rest=["one"]; p.home=null; localStorage.setItem(k, JSON.stringify(p)); }')
        pg.goto(G + "#home"); pg.reload(); pg.wait_for_timeout(1500)
        ok = pg.evaluate("""() => { const t = document.querySelector('.tile-meal').getBoundingClientRect(); const bx = document.querySelector('.t-meal .mb-box');
          return !!bx && bx.scrollHeight <= bx.clientHeight + 1 && bx.getBoundingClientRect().bottom <= t.bottom; }""")
        res.append(("1호관 학식 칸: 메뉴 상자가 잘리지 않음 (다크)", ok))
        pg.emulate_media(color_scheme="light")
        # 12/3 사용자 PC 캡처: 다른 판에서 저장된 배치가 남은 브라우저에서도 g 배치로, 글 목록 칸에 큰 빈 곳 없음
        pg.evaluate('() => { const k="jnu-moa-prefs-v1"; const p=JSON.parse(localStorage.getItem(k)); p.home={hidden:[],look:{},layouts:{lg:[{i:"count",x:0,y:0,w:1,h:3},{i:"c-haksa",x:1,y:0,w:2,h:8}],sm:[{i:"count",x:0,y:0,w:1,h:3},{i:"c-haksa",x:0,y:3,w:2,h:12}]}}; localStorage.setItem(k, JSON.stringify(p)); }')
        pg.reload(); pg.wait_for_timeout(2000)
        res.append(("다른 판 배치가 남아 있어도 '이번 주 마감 수' 칸 없음", pg.locator(".g-item[data-id=count]").count() == 0))
        slack = pg.evaluate("""() => [...document.querySelectorAll('.g-item[data-id]')].filter((g) => g.querySelector('.is-list, .t-schol')).map((g) => {
          const t = g.querySelector('.b-tile'); const end = [...t.querySelectorAll('.items > li:not(.clipped), .more-link, .card-head, .tagrow, .edu')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0);
          return [g.dataset.id, Math.round(t.getBoundingClientRect().bottom - end)]; }).filter((x) => x[1] > 70)""")
        res.append((f"글 목록 칸 아래 빈 곳 70px 이하 (한 줄 52 + 아래 여백 17) {slack or ''}", not slack))
        res.append(("JS 오류 없음 (390)", not errs))
        ctx.close()
        for w in [360, 768, 1280]:
            ctx = b.new_context(viewport={"width": w, "height": 900}); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(G); pg.wait_for_timeout(1200); pg.click("[data-act=skip]"); pg.wait_for_timeout(600)
            pg.evaluate(PREFS); pg.reload(); pg.wait_for_timeout(1200)
            over = []
            for h in ["home", "c-scholar", "c-program", "c-haksa", "schedule", "setup", "c-meal"]:
                pg.goto(G + "#" + h); pg.wait_for_timeout(600)
                if pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth") > 0: over.append(h)
            res.append((f"F14 {w}px 가로 넘침 없음 {over or ''}", not over))
            res.append((f"JS 오류 없음 ({w})", not errs))
            ctx.close()
        b.close()
    srv.shutdown()
    bad = 0
    for what, ok in res:
        print(("  ok " if ok else "  ✗ ") + what)
        bad += not ok
    print(f"{len(res) - bad}/{len(res)} 통과")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
