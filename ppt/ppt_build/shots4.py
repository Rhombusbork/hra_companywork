#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""4판 발표(12/4)용 캡처: c 판(그냥 주소 = site/c2)을 휴대폰 390x844, 2배로 찍는다.
  python3 shots4.py   → ppt/work/shots/c_*.png, c_screens.png (시연 컷 세 장 묶음)
설정은 약학과 · 소득 9구간 · 평점 3.2 · 2학년 · 재학으로 고정 (tests/c2_check.py 의 PREFS)."""
import functools, http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(W))
OUT = os.path.join(ROOT, 'ppt', 'work', 'shots')
sys.path.insert(0, os.path.join(ROOT, 'tests')); from c2_check import PREFS
SHOTS = [('c_home.png', 'home', None), ('c_notice.png', 'notice', None), ('c_soon.png', 'n/soon', None),
         ('c_detail.png', 'n/soon', 'detail'), ('c_scholar.png', 'c-scholar', None), ('c_bus.png', 'bus', None)]

def main():
    os.makedirs(OUT, exist_ok=True)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def handle(self):
            try: super().handle()
            except Exception: pass
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/site/c2/"
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f, route, act in SHOTS:
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = ctx.new_page()
            pg.goto(url); pg.wait_for_timeout(1000); pg.evaluate(PREFS); pg.goto(url + "#" + route); pg.reload(); pg.wait_for_timeout(1500)
            if act == "detail": pg.click(".nl [data-open] >> nth=0"); pg.wait_for_timeout(600)
            pg.screenshot(path=f"{OUT}/{f}"); ctx.close()
        b.close()
    srv.shutdown()
    from PIL import Image
    ims = [Image.open(f"{OUT}/{f}").convert("RGB") for f in ("c_home.png", "c_soon.png", "c_bus.png")]
    gap, w, h = 40, ims[0].width, ims[0].height
    sheet = Image.new("RGB", (w * 3 + gap * 4, h + gap * 2), (30, 58, 138))   # 발표 바탕 파랑 (#1E3A8A)
    for i, im in enumerate(ims): sheet.paste(im, (gap + i * (w + gap), gap))
    sheet.save(f"{OUT}/c_screens.png")
    print("saved", sorted(f for f in os.listdir(OUT) if f.startswith("c_")))

if __name__ == "__main__":
    main()
