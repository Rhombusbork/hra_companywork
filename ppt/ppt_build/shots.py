#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""발표에 쓸 사이트 화면을 Playwright 로 찍는다. (손으로 찍지 않는다 — 매번 같은 화면이 나오게)

  python3 shots.py            # ppt/work/shots/ 에 저장
설정은 ?dept=약학과 로 고정, 휴대폰 390x844(2배 해상도), 로컬에 띄운 site/ 만 찍는다.
학교 사이트 화면(3컷)은 여기서 찍지 않는다 — 사람이 직접 찍어 shots/school_list.png 로 둔다.
사이트 디자인이 바뀌면 다시 돌리고 build.py 를 다시 돌린다.
"""
import functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright

W = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(W))
OUT = os.path.join(ROOT, 'ppt', 'work', 'shots')
PHONE = {"width": 390, "height": 844}
DEPT = '약학과'


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/site/"


def main():
    os.makedirs(OUT, exist_ok=True)
    srv, url = serve()
    made = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport=PHONE, device_scale_factor=2)
        pg.goto(url + '?dept=' + DEPT)
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f'{OUT}/home.png'); made.append('home.png')
        card = pg.locator('text=가장 먼저 마감').first.locator(
            'xpath=ancestor::*[self::section or self::article or self::div][1]')
        try:
            card.screenshot(path=f'{OUT}/deadline.png'); made.append('deadline.png')
        except Exception as e:
            print('마감 칸 캡처 실패:', str(e)[:100])
        for name, f in (('장학', 'schol.png'), ('학식', 'meal.png')):
            try:
                pg.locator('nav').get_by_text(name, exact=True).first.click()
                pg.wait_for_timeout(1300)
                pg.screenshot(path=f'{OUT}/{f}'); made.append(f)
            except Exception as e:
                print(f'{name} 탭 캡처 실패:', str(e)[:100])
            pg.goto(url + '?dept=' + DEPT); pg.wait_for_timeout(1500)
        b.close()
    srv.shutdown()
    try:
        from PIL import Image
        have = [f for f in ('home.png', 'schol.png', 'meal.png') if os.path.exists(f'{OUT}/{f}')]
        ims = [Image.open(f'{OUT}/{f}').convert('RGB') for f in have]
        if ims:
            gap, w, h = 40, ims[0].width, ims[0].height
            sheet = Image.new('RGB', (len(ims) * w + (len(ims) + 1) * gap, h + 2 * gap), '#0E2A75')
            for i, im in enumerate(ims):
                sheet.paste(im, (gap + i * (w + gap), gap))
            sheet.save(f'{OUT}/screens.png'); made.append('screens.png')
    except Exception as e:
        print('화면 모음 만들기 실패:', str(e)[:100])
    print('찍은 것:', ', '.join(made), '→', OUT)


if __name__ == '__main__':
    main()
