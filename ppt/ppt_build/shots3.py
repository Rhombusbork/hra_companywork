#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""3판 발표(12/2 밤)용 캡처: h 판(?v=h)을 휴대폰 390x844, 2배로 찍는다. 기본 판 홈도 하나 (3차 피드백 전후 비교).
  python3 shots3.py   → ppt/work/shots/h_*.png, base_home.png
설정은 약학과 · 소득 9구간 · 평점 3.2 · 2학년 · 재학으로 고정 (매번 같은 화면)."""
import functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(W))
OUT = os.path.join(ROOT, 'ppt', 'work', 'shots')
PREFS = """() => { const k = "jnu-moa-prefs-v1"; const p = JSON.parse(localStorage.getItem(k));
  p.depts = ["pharmacy-1"]; p.rest = ["baekdu","six","one","sara"]; p.cats = [...new Set([...(p.cats||[]), "program", "haksa", "scholar"])];
  p.me = { ...(p.me||{}), income: 9, gpa: 3.2, year: 2, status: "재학" }; p.done = true; p.home = { order: null, hidden: ["count"] };
  localStorage.setItem(k, JSON.stringify(p)); localStorage.setItem("jnu-moa-keep-v1", "1"); }"""

def main():
    os.makedirs(OUT, exist_ok=True)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}/site/"
    with sync_playwright() as p:
        b = p.chromium.launch()
        for ed, url in (("h", base + "h/"), ("base", base)):
            pg = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2).new_page()
            pg.goto(url); pg.wait_for_timeout(1500); pg.evaluate(PREFS)
            pg.goto(url + "#home"); pg.reload(); pg.wait_for_timeout(1800)
            if ed == "base":
                pg.screenshot(path=f"{OUT}/base_home.png"); continue
            pg.screenshot(path=f"{OUT}/h_home.png")
            # 12/3 다시 짠 h 판은 홈에 장학 칸이 없다(공지 목록 홈). 장학 탭 첫 화면을 그 자리에 쓴다
            if pg.locator(".hc-schol").count():
                pg.locator(".hc-schol").screenshot(path=f"{OUT}/h_schol_card.png")
            else:
                pg.goto(url + "#c-scholar"); pg.wait_for_timeout(1500); pg.screenshot(path=f"{OUT}/h_schol_card.png")
            for name, f, extra in (("c-scholar", "h_scholar.png", None), ("c-haksa", "h_portal.png", ".links"), ("setup", "h_setup.png", None)):
                pg.goto(url + "#" + name); pg.wait_for_timeout(1200)
                if extra and not pg.locator(extra).count(): extra = None   # 화면이 바뀌어 그 칸이 없으면 화면 전체
                if extra: pg.locator(extra).first.scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.locator(extra).first.screenshot(path=f"{OUT}/{f}")
                else: pg.screenshot(path=f"{OUT}/{f}")
        b.close()
    srv.shutdown()
    from PIL import Image
    ims = [Image.open(f"{OUT}/{f}").convert("RGB") for f in ("h_home.png", "h_scholar.png", "h_setup.png")]
    gap, w, h = 40, ims[0].width, ims[0].height
    sheet = Image.new("RGB", (w * 3 + gap * 4, h + gap * 2), (20, 22, 21))   # 현무암 (12/3 제주 색)
    for i, im in enumerate(ims): sheet.paste(im, (gap + i * (w + gap), gap))
    sheet.save(f"{OUT}/h_screens.png")
    print("saved", sorted(f for f in os.listdir(OUT) if f.startswith(("h_", "base_"))))

if __name__ == "__main__":
    main()
