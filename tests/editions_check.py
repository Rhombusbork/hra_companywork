#!/usr/bin/env python3
"""판(버전)별 빌드가 다 뜨는지 가볍게 본다 (12/2). 자세한 기능 시험은 ui_check.py (d·m1 판).
  python tests/editions_check.py
- 그냥 주소 → 원래 판(site/), ?v=a·b → m1/, ?v=c → c/, ?v=d → d/ 로 넘어가는지
- 판마다: JS 오류 없음, 처음 설정 → 건너뛰기 → 홈에 글 목록, 데이터(../data)를 읽었는지
- d 판은 시작 전 한 장(그림), c 판은 없음
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import ui_check
from playwright.sync_api import sync_playwright

CASES = [("", "/site/"), ("?v=a", "/site/m1/"), ("?v=b", "/site/m1/"), ("?v=c", "/site/c/"), ("?v=d", "/site/d/"), ("?v=e", "/site/e/"), ("?v=f", "/site/f/")]

def main():
    srv, base = ui_check.serve()
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for q, want in CASES:
            ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: m.type == "error" and "favicon" not in m.text and errs.append(m.text))
            pg.goto(base + "/site/" + q); pg.wait_for_timeout(1500)
            ok_path = want in pg.url
            intro = pg.locator(".onb-intro").count()
            if pg.locator("[data-act=skip]").count():
                pg.locator("[data-act=skip]").first.click(); pg.wait_for_timeout(1000)
            n = pg.locator(".item").count()
            checks = [(ok_path, f"주소 {pg.url[len(base):]}"), (n > 3, f"홈 글 {n}개"), (not errs, f"오류 {errs[:2]}")]
            if q in ("?v=d", "?v=e", "?v=f"): checks.append((intro == 1, q[3:] + " 판 시작 전 한 장"))
            if q == "?v=c": checks.append((intro == 0, "c 판 시작 전 한 장 없음"))
            for ok, what in checks:
                print(("  ok " if ok else "  ✗ ") + f"[{q or '원래'}] {what}")
                bad += not ok
            ctx.close()
        b.close()
    srv.shutdown()
    print(f"판 확인 실패 {bad}개")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
