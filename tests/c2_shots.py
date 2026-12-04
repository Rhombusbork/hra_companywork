#!/usr/bin/env python3
"""c2 판 화면 사진 찍기 (12/4 파란 디자인 점검용). 눈으로 겹침·가려짐을 확인할 때 쓴다.

    python tests/c2_shots.py <출력 폴더> [pages|states] [화면들(쉼표)] [너비들(쉼표)]
      pages : 화면마다 전체 길이 사진 (기본 아홉 화면 × 360·768·1024·1280)
      states: 보기 탭·고르기 칩·호버·상세 창·북마크 창·전체 메뉴·맨 아래·다크 (390·1280)
저장소 맨 위를 서빙한다 (site/c2 와 site/data 가 있어야 함). 학과·조건·시간표는 c2_check 의 PREFS 를 쓴다.
"""
import sys, os, threading, functools, http.server, socketserver
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = str(Path(__file__).resolve().parent.parent)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from c2_check import PREFS

out = sys.argv[1]
mode = sys.argv[2] if len(sys.argv) > 2 else "pages"
pages = (sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else "home,c-scholar,schedule,c-meal,setup,timetable,c-program,c-dept,search").split(",")
widths = [int(w) for w in (sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] else ("360,768,1024,1280" if mode == "pages" else "390,1280")).split(",")]
os.makedirs(out, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}/site/c2/"


def feed_top(pg):
    pg.evaluate("() => document.querySelector('.feed-head').scrollIntoView({block:'start'})"); pg.wait_for_timeout(200)


with sync_playwright() as p:
    b = p.chromium.launch()
    for w in widths:
        ctx = b.new_context(viewport={"width": w, "height": 860 if w > 600 else 800}); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(base + "#home"); pg.wait_for_selector(".toprow"); pg.evaluate(PREFS); pg.reload(); pg.wait_for_selector(".toprow")
        if mode == "pages":
            for name in pages:
                pg.goto(base + "#" + name); pg.wait_for_timeout(450)
                pg.screenshot(path=f"{out}/{name.replace('/', '_')}-{w}.png", full_page=True)
        else:
            pg.wait_for_selector(".feed")
            for v in ("mine", "soon"):
                feed_top(pg); pg.click(f"[data-view={v}]"); pg.wait_for_timeout(250); feed_top(pg); pg.screenshot(path=f"{out}/{v}-{w}.png")
            pg.click("[data-view=all]"); pg.click("[data-feed=out]"); pg.wait_for_timeout(250); feed_top(pg); pg.screenshot(path=f"{out}/out-{w}.png")
            pg.click("[data-feed=all]"); pg.wait_for_timeout(200)
            if w > 600:
                feed_top(pg); pg.hover(".feed .item >> nth=1"); pg.wait_for_timeout(350); pg.screenshot(path=f"{out}/hover-{w}.png")
            pg.click(".feed [data-open] >> nth=0"); pg.wait_for_timeout(500); pg.screenshot(path=f"{out}/sheet-{w}.png"); pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            pg.click(".feed [data-bm] >> nth=0"); pg.click(".feed [data-bm] >> nth=2"); pg.wait_for_timeout(200)
            pg.click("[data-act=bm-open]"); pg.wait_for_timeout(500); pg.screenshot(path=f"{out}/bm-{w}.png"); pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            pg.click(".tabnav .tn >> nth=4"); pg.wait_for_timeout(400); pg.screenshot(path=f"{out}/menu-{w}.png"); pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            pg.evaluate("() => scrollTo(0, document.documentElement.scrollHeight)"); pg.wait_for_timeout(300); pg.screenshot(path=f"{out}/bottom-{w}.png")
            pg.evaluate("() => { document.documentElement.dataset.theme = 'dark'; scrollTo(0,0); }"); pg.wait_for_timeout(300); pg.screenshot(path=f"{out}/dark-{w}.png")
            feed_top(pg); pg.screenshot(path=f"{out}/dark2-{w}.png")
            pg.goto(base + "#c-scholar"); pg.wait_for_timeout(600); pg.screenshot(path=f"{out}/dark-schol-{w}.png")
            pg.evaluate("() => { document.documentElement.dataset.theme = 'light'; }")
        if errs: print(w, "JS 오류:", errs[:2])
        ctx.close()
    b.close()
print("ok", out)
