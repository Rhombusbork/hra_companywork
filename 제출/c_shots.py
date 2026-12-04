"""제출용 화면 캡처 (12/4 c 판). python 제출/c_shots.py → 제출/캡처/c_*.png
학과 약학과 + 나의 조건 + 시간표를 넣은 상태 (tests/c2_check.py 의 PREFS). 저장소 맨 위 site/ 를 서빙한다."""
import sys, threading, functools, http.server, socketserver
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tests")); from c2_check import PREFS
OUT = ROOT / "제출" / "캡처"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except Exception: pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
B = f"http://127.0.0.1:{srv.server_address[1]}/site/c2/"
SHOTS = [  # (파일, 너비, 높이, 주소, 할 일)
    ("c_1_home_phone", 390, 844, "home", None),
    ("c_2_home_pc", 1280, 800, "home", None),
    ("c_3_notice", 390, 844, "notice", None),
    ("c_4_school", 390, 844, "n/school", None),
    ("c_5_soon_list", 390, 844, "n/soon", None),
    ("c_6_detail", 390, 844, "n/soon", "detail"),
    ("c_7_scholar", 390, 844, "c-scholar", None),
    ("c_8_bus", 390, 844, "bus", None),
    ("c_9_college", 390, 844, "college", None),
    ("c_10_schedule", 390, 844, "schedule", None),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h, route, act in SHOTS:
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2); pg = ctx.new_page()
        pg.goto(B); pg.wait_for_timeout(900); pg.evaluate(PREFS); pg.goto(B + "#" + route); pg.reload(); pg.wait_for_timeout(1200)
        if act == "detail": pg.click(".nl [data-open] >> nth=0"); pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / f"{name}.png")); print(name); ctx.close()
    b.close()
