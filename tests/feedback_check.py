#!/usr/bin/env python3
"""12/2 밤 피드백(21 문서)이 e·f 판에 들어갔는지 본다.  python tests/feedback_check.py"""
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


def main():
    srv, base = ui_check.serve()
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for ed in ["e", "f"]:
            ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            res = []
            pg.goto(base + f"/site/?v={ed}"); pg.wait_for_timeout(1500)
            if pg.locator("[data-act=intro-start]").count():
                pg.click("[data-act=intro-start]"); pg.wait_for_timeout(400)
            res.append(("처음 설정 4단계(1 / 4 학과)", "1 / 4" in pg.inner_text(".onb")))
            pg.click("[data-act=next]"); pg.wait_for_timeout(300)
            res.append(("2단계 나의 조건", "나의 조건" in pg.inner_text(".onb")))
            pg.click("[data-act=skip]"); pg.wait_for_timeout(1000)
            pg.evaluate(PREFS); pg.reload(); pg.wait_for_timeout(1500)
            # 반쯤 잘린 글 없음: 보이는 글은 칸 안에 다 들어감
            cut = pg.evaluate("""() => { let n = 0; document.querySelectorAll('.b-tile').forEach((t) => { const tb = t.getBoundingClientRect().bottom;
              t.querySelectorAll('.items > li').forEach((li) => { if (getComputedStyle(li).visibility !== 'hidden' && li.getBoundingClientRect().bottom > tb + 1) n++; }); }); return n; }""")
            res.append(("홈 칸에 반쯤 잘린 글 없음", cut == 0))
            res.append(("가장 먼저 마감이 파랑 칸 아님", pg.locator(".w-urgent.tone-blue, .tile-urgent.tone-blue").count() == 0))
            body = lambda: pg.inner_text("body")
            for h in ["c-haksa", "c-program", "c-scholar"]:
                pg.goto(base + f"/site/{ed}/?v={ed}#{h}"); pg.wait_for_timeout(700)
                t = body()
                res.append((f"{h}: '언제 열리나'·'늘 열려' 없음", "언제 열리나" not in t and "늘 열려" not in t))
            res.append(("장학: 내 조건 한 줄", pg.locator(".cond-sum").count() == 1 and "브라우저" not in pg.inner_text(".schol-filter")))
            pg.goto(base + f"/site/{ed}/?v={ed}#c-program"); pg.wait_for_timeout(600)
            why = pg.inner_text("p.why") if pg.locator("p.why").count() else ""
            res.append(("프로그램: 카드가 '메뉴로 이동', 설명에 '제대로 산학1번지' 없음", "교내활동' 메뉴로 이동" in body() and "제대로 산학1번지" not in why))
            # 검색창 테두리 대비 3:1 이상 (WCAG 1.4.11)
            pg.goto(base + f"/site/{ed}/?v={ed}#search"); pg.wait_for_timeout(600)
            bc = pg.evaluate("() => getComputedStyle(document.querySelector('.search-q')).borderTopColor")
            bg = pg.evaluate("() => getComputedStyle(document.body).backgroundColor")
            l1, l2 = pg.evaluate(LUM, bc), pg.evaluate(LUM, bg)
            ratio = (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)
            res.append((f"검색창 테두리 대비 {ratio:.2f}:1 ≥ 3", ratio >= 3))
            res.append(("JS 오류 없음", not errs))
            for what, ok in res:
                print(("  ok " if ok else "  ✗ ") + f"[{ed}] {what}")
                bad += not ok
            ctx.close()
        b.close()
    srv.shutdown()
    print(f"피드백 확인 실패 {bad}개")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
