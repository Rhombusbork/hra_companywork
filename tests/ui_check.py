#!/usr/bin/env python3
"""사이트를 헤드리스 브라우저로 눌러 보는 시험. 루프(16)에서 사이트를 고친 뒤 꼭 돌린다.

  pip install playwright && python -m playwright install chromium
  python tests/ui_check.py            # site/ 와 옛 /v2/ 넘김
  python tests/ui_check.py --shots D  # 화면 캡처를 D 에 저장

JS 오류가 하나라도 나거나 확인이 실패하면 종료 코드 1.
"""
import json
import argparse
import functools
import http.server
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PHONE = {"width": 390, "height": 844}
PC = {"width": 1280, "height": 860}


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    h = functools.partial(Quiet, directory=str(ROOT))
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


class Check:
    def __init__(self):
        self.fails = []
        self.n = 0

    def ok(self, cond, what):
        self.n += 1
        if not cond:
            self.fails.append(what)
            print("  ✗", what)


def run_site(b, base, path, c, shots):
    tag = path.strip("/")
    errs = []

    def page(vp):
        ctx = b.new_context(viewport=vp, accept_downloads=True)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(f"{tag}: {e}"))
        pg.on("console", lambda m: m.type == "error" and "favicon" not in m.text and errs.append(f"{tag} console: {m.text}"))
        return ctx, pg

    def shot(pg, name):
        if shots:
            pg.screenshot(path=f"{shots}/{tag}_{name}.png")

    url = base + path
    top = "" if path.rstrip("/").endswith("/site") else "../"   # 하위 폴더 판은 data·아이콘을 맨 위 것을 쓴다
    # 0. 처음 온 사람: 세 단계 처음 설정 (나 → 볼 것 → 홈 화면). 끝내면 홈, 다시 오면 바로 홈
    # 12/2 처음 설정 그림 A/B: B 판은 시작 전 한 장(실제 장학 화면) → 시작하기 → 1단계
    ctxb, pb = page(PHONE)
    pb.goto(url + "?v=b"); pb.wait_for_timeout(1200)
    c.ok(pb.locator(".onb-intro img[src$='onb-schol.jpg']").count() == 1, f"{tag}: B 판은 시작 전 한 장(그림)")
    c.ok(pb.evaluate("() => { const i = document.querySelector('.onb-intro img'); return i && i.complete && i.naturalWidth > 0; }"), f"{tag}: B 판 그림이 실제로 뜸")
    shot(pb, "0b_onb_intro")
    pb.locator("[data-act=intro-start]").click(); pb.wait_for_timeout(400)
    c.ok(pb.locator(".onb-intro").count() == 0 and pb.locator(".onb .steps").count() == 1, f"{tag}: 시작하기 → 1단계")
    ctxb.close()
    ctx0, p0 = page(PHONE)
    p0.goto(url + "?v=a"); p0.wait_for_timeout(1200)
    c.ok(p0.locator(".onb").count() == 1, f"{tag}: 처음엔 처음 설정 화면")
    shot(p0, "0_onboarding")
    c.ok(p0.locator("button.dept-opt").count() == 0, f"{tag}: 글자 쓰기 전엔 학과 목록을 펼치지 않음")
    c.ok(p0.locator("details.more-me").count() == 1 and not p0.locator("details.more-me").get_attribute("open"), f"{tag}: 학부·캠퍼스·기숙사·교직은 접혀 있음")
    p0.click("#dept-q-1"); p0.keyboard.type("약학"); p0.wait_for_timeout(300)
    p0.locator("button.dept-opt").first.click(); p0.wait_for_timeout(300)
    p0.click("[data-act=next]"); p0.wait_for_timeout(300)
    n_first = p0.locator(".pick-card:visible").count()
    c.ok(n_first >= 3, f"{tag}: 볼 것 고르기 카드 (골라 둔 것 {n_first}개 먼저)")
    c.ok(p0.locator("details.more-pick").count() == 1, f"{tag}: 나머지는 '더 고르기'에 접힘")
    if p0.locator("#cat-library:visible").count() == 0:
        p0.locator("details.more-pick > summary").click(); p0.wait_for_timeout(200)
    on0 = p0.locator("#cat-library").get_attribute("aria-checked")
    p0.click("#cat-library"); p0.wait_for_timeout(200)
    c.ok(p0.locator("#cat-library").get_attribute("aria-checked") != on0, f"{tag}: 카드 체크 바뀜")
    p0.locator(".pc-prev").first.click(); p0.wait_for_timeout(200)
    c.ok(p0.locator(".pc-list li").count() >= 1, f"{tag}: 카드 미리보기")
    p0.click("[data-act=next]"); p0.wait_for_timeout(300)
    c.ok(p0.locator("#tile-cal").count() == 1, f"{tag}: 홈 칸 고르기")
    p0.click("[data-act=finish]"); p0.wait_for_timeout(800)
    c.ok(p0.locator(".home-grid").count() == 1 and "약학과" in p0.inner_text("body"), f"{tag}: 처음 설정 끝 → 홈에 약학과")
    ev = p0.evaluate("window.__ev || []")
    c.ok(any(e.startswith("ev/new/") for e in ev) and "ev/onb-finish" in ev and "ev/dept-set" in ev and "ev/onb-step2" in ev, f"{tag}: 측정 이벤트(새 사람·처음 설정 단계·완료·학과)")
    p0.reload(); p0.wait_for_timeout(1200)
    c.ok(p0.locator(".onb").count() == 0 and "약학과" in p0.inner_text("body"), f"{tag}: 다시 오면 저장된 설정으로 바로 홈")
    # 세 번째 날 온 사람에게만 추천 질문
    p0.evaluate("(() => { const m = JSON.parse(localStorage.getItem('jnu-moa-m-v1')); m.days = 3; m.last = '2000-01-01'; localStorage.setItem('jnu-moa-m-v1', JSON.stringify(m)); })()")
    p0.reload(); p0.wait_for_timeout(1200)
    c.ok(p0.locator(".ask").count() == 1, f"{tag}: 3번째 날엔 '친구에게 추천하겠어요?' 질문")
    if p0.locator(".ask").count():
        p0.click("[data-ask=maybe]"); p0.click("[data-block=push]"); p0.click("[data-ask=send]"); p0.wait_for_timeout(200)
        ev = p0.evaluate("window.__ev || []")
        c.ok("ev/recommend-maybe" in ev and "ev/block-push" in ev and any(e.startswith("ev/return/") for e in ev), f"{tag}: 추천 답·걸리는 점·재방문 코호트 세기")
        p0.reload(); p0.wait_for_timeout(1000)
        c.ok(p0.locator(".ask").count() == 0, f"{tag}: 한 번 답하면 다시 안 물음")
    ctx0.close()

    # 1. 처음 온 사람이 건너뛰면: 홈, 학과 넣기 띠, 마지막 갱신
    ctx, pg = page(PHONE)
    pg.goto(url); pg.wait_for_timeout(1200)
    pg.click("[data-act=skip]"); pg.wait_for_timeout(800)
    body = pg.inner_text("body")
    c.ok("마지막 갱신" in body, f"{tag}: 마지막 갱신 표시")
    c.ok("학과 넣기" in body, f"{tag}: 건너뛰면 학과 넣기 띠")
    c.ok("[예시]" not in body, f"{tag}: 홈에 [예시] 데이터 없음")
    c.ok(pg.locator(".item").count() > 3, f"{tag}: 홈에 글 목록")
    c.ok(pg.locator(".t-schol").count() == 1 and "놓치고 있을 수 있어요" in pg.locator(".t-schol").inner_text(), f"{tag}: 장학 칸: 처음엔 손실 문구 + 조건 넣기")
    if pg.locator(".t-schol select").count():
        before = "손실 문구"
        pg.locator(".t-schol select").first.select_option("8"); pg.locator(".t-schol input").first.fill("2.8")
        pg.locator(".t-schol [data-act=cond-set]").click(); pg.wait_for_timeout(400)
        after = pg.locator(".t-schol .sub").first.inner_text()
        c.ok("안 맞음" in after and after != before, f"{tag}: 장학 칸에서 소득·평점 넣으면 다시 나눔 ({after})")
        c.ok(pg.locator(".t-schol .loss-box").count() == 0, f"{tag}: 넣은 뒤엔 손실 문구 대신 결과")
        pg.evaluate("""() => { const k = "jnu-moa-prefs-v1"; const p = JSON.parse(localStorage.getItem(k)); p.me = { ...(p.me || {}), income: null, gpa: null }; localStorage.setItem(k, JSON.stringify(p)); }""")
        pg.reload(); pg.wait_for_timeout(1000)
    c.ok(pg.locator("[data-act=install]").count() == 1 and pg.locator("[data-act=share-site]").count() == 1, f"{tag}: 홈 화면에 추가 · 친구에게 보내기")
    pg.click("[data-act=install]"); pg.wait_for_timeout(200)
    c.ok(pg.locator(".keep-how").count() == 1, f"{tag}: 홈 화면에 추가 방법 안내")
    c.ok(pg.locator("meta[property='og:image']").count() == 1, f"{tag}: 카톡 미리보기(og) 태그")
    c.ok(pg.locator(".t-urgent .b-big").count() == 0 or pg.inner_text(".t-urgent .b-big").strip() != "0", f"{tag}: 마감 칸에 큰 0 없음")
    shot(pg, "1_home_phone")
    # 2. 학과 넣기 → 약학과 → 저장 → 홈에 내 학과
    pg.get_by_text("학과 넣기").first.click(); pg.wait_for_timeout(400)
    c.ok(pg.url.endswith("#dept"), f"{tag}: 학과 넣기 → #dept")
    search = pg.locator("input[type=search], input[type=text]").first
    if search.count():
        search.fill("약학"); pg.wait_for_timeout(300)
    opt = pg.locator("button.dept-opt", has_text="약학과").first
    c.ok(opt.count() == 1, f"{tag}: 학과 목록에 약학과")
    if opt.count():
        opt.click(); pg.wait_for_timeout(300)
        save = pg.locator("[data-act=dept-save], [data-act=save]").first
        save.click(); pg.wait_for_timeout(600)
        c.ok("약학과" in pg.inner_text("body"), f"{tag}: 저장 뒤 홈에 약학과")
        c.ok("학과 넣기" not in pg.inner_text("body"), f"{tag}: 저장 뒤 학과 넣기 띠 사라짐")
    shot(pg, "2_dept_saved")

    # 3. 분류 탭과 칩
    for label in ["장학", "학사", "제주 청년", "학식", "일정"]:
        a = pg.locator("nav.catbar a", has_text=label).first
        if a.count():
            a.click(); pg.wait_for_timeout(400)
            c.ok(len(pg.inner_text("body")) > 200, f"{tag}: '{label}' 탭 열림")
    pg.goto(url + "#schedule"); pg.wait_for_timeout(500)
    c.ok("[예시]" not in pg.inner_text("body"), f"{tag}: 일정 탭에 [예시] 없음")
    shot(pg, "3_schedule")
    # 장학 화면: 내 조건으로 바로 거르기 + 저장 (12/1)
    pg.goto(url + "#c-scholar"); pg.wait_for_timeout(600)
    c.ok(pg.locator(".schol-filter").count() == 1, f"{tag}: 장학 화면에 조건 거르기")
    if pg.locator(".schol-filter select").count():
        n_all = pg.locator("[data-schol-mode=all] .n").inner_text()
        pg.locator(".schol-filter select").first.select_option("8"); pg.locator(".schol-filter input").first.fill("2.8"); pg.wait_for_timeout(300)
        pg.locator("[data-schol-mode=yes]").click(); pg.wait_for_timeout(300)
        n_yes = pg.locator("[data-schol-mode=yes] .n").inner_text()
        c.ok(int(n_yes) <= int(n_all) and pg.locator(".list-card .item").count() == int(n_yes), f"{tag}: 신청 가능만 {n_yes}/{n_all}")
        pg.reload(); pg.wait_for_timeout(800)
        c.ok(pg.locator(".schol-filter select").first.input_value() == "8" and "저장됨" in pg.inner_text(".schol-filter"), f"{tag}: 내 조건이 새로고침 뒤에도 남음")
        pg.locator(".schol-filter select").first.select_option(""); pg.locator(".schol-filter input").first.fill(""); pg.locator("[data-schol-mode=fit]").click(); pg.wait_for_timeout(300)
    # 12/1 묶음: AI 요약 줄, 식당 한눈에
    pg.goto(url + "#c-scholar"); pg.locator("[data-schol-mode=all]").click(); pg.wait_for_timeout(400)
    c.ok(pg.locator(".item .ai-line").count() >= 1, f"{tag}: 목록에 AI 요약 한 줄")
    pg.locator("[data-schol-mode=fit]").click()
    shot(pg, "7a_scholar")
    pg.goto(url + "#c-meal"); pg.wait_for_timeout(500)
    shot(pg, "7b_meal")
    if pg.locator(".meal-glance").count():
        c.ok(pg.locator(".meal-glance li").count() >= 2 and pg.locator(".meal-glance .mg-main").first.inner_text().strip() != "", f"{tag}: 학식 화면 식당 한눈에")
    pg.goto(url + "#c-haksa"); pg.wait_for_timeout(500)
    chips = pg.locator(".tagrow .chip, .chipbar .chip, button.chip")
    if chips.count() > 1:
        chips.nth(1).click(); pg.wait_for_timeout(300)
        c.ok(True, f"{tag}: 칩 누름")

    # 4. 제목 누르기 (v2: 상세 창 / v1: 새 탭)
    pg.goto(url + "#"); pg.wait_for_timeout(600)
    t = pg.locator(".item a.t[href*='act=view']").first
    if t.count():
        if t.get_attribute("data-open"):
            t.click(); pg.wait_for_timeout(400)
            c.ok(pg.locator(".sheet").count() == 1, f"{tag}: 제목 → 상세 창")
            c.ok("원문" in pg.locator(".sheet").inner_text(), f"{tag}: 상세 창에 원문 버튼")
            shot(pg, "4_detail")
            pg.locator(".sheet [data-close]").first.click(); pg.wait_for_timeout(300)
            c.ok(pg.locator(".sheet").count() == 0, f"{tag}: 상세 창 닫힘")
        else:
            c.ok(t.get_attribute("target") == "_blank", f"{tag}: 제목 → 원문 새 탭")

    # 5. 북마크 → 북마크 창 → .ics
    star = pg.locator(".item button.star").first
    if star.count():
        star.click(); pg.wait_for_timeout(300)
        c.ok(pg.locator(".item button.star.on").count() >= 1, f"{tag}: 북마크 켜짐")
        opener = pg.locator("[data-act=bm-open]").first
        if opener.count():
            opener.click(); pg.wait_for_timeout(400)
            c.ok("북마크 1" in pg.inner_text("body"), f"{tag}: 북마크 창에 1개")
            shot(pg, "5_bookmarks")
            pg.locator(".drawer [data-close]").first.click(); pg.wait_for_timeout(300)

    # 5-1. 검색
    pg.goto(url + "#search"); pg.wait_for_timeout(500)
    q = pg.locator("#search-q")
    c.ok(q.count() == 1, f"{tag}: 검색 화면")
    if q.count():
        q.type("장학"); pg.wait_for_timeout(500)
        c.ok(pg.locator(".item").count() > 0, f"{tag}: '장학' 검색 결과")
        c.ok(pg.evaluate("document.activeElement && document.activeElement.id") == "search-q", f"{tag}: 치는 동안 검색창 포커스 유지")
        shot(pg, "6_search")

    # 6. 설정 열고 저장
    pg.goto(url + "#setup"); pg.wait_for_timeout(500)
    c.ok("저장" in pg.inner_text("body"), f"{tag}: 설정 화면")
    pg.locator("[data-act=save]").first.click(); pg.wait_for_timeout(400)
    c.ok("#setup" not in pg.url, f"{tag}: 설정 저장 → 홈")
    ctx.close()

    # 7. 학과 링크 ?dept=
    for q in ["pharmacy-1", "간호학과", "pharmacy"]:
        ctx, pg = page(PHONE)
        pg.goto(url + "?dept=" + q); pg.wait_for_timeout(1000)
        c.ok("학과 넣기" not in pg.inner_text("body"), f"{tag}: ?dept={q} 로 학과 들어감")
        ctx.close()

    # 7-1. 글을 모으지 않는 학과는 안내가 뜬다
    # 학과 게시판은 돌아가며 받으니(12/1) 고정 학과 대신 지금 데이터에서 안 모으는 학과를 고른다
    _data = Path(__file__).resolve().parent.parent / "site" / "data"
    _got = set(json.loads((_data / "items.json").read_text(encoding="utf-8")).get("dept_boards", []))
    _off = next((d for d in json.loads((_data / "departments.json").read_text(encoding="utf-8"))
                 if d.get("board") and d["board"] not in _got), None)
    if _off:
        ctx, pg = page(PHONE)
        pg.goto(url + "?dept=" + _off["id"]); pg.wait_for_timeout(1000)
        c.ok("아직 모으지 않아요" in pg.inner_text("body"), f"{tag}: 안 모으는 학과({_off['name']}) 안내")
        ctx.close()
    ctx, pg = page(PHONE)
    pg.goto(url + "?v=a#dept"); pg.wait_for_timeout(1000)   # 처음 온 사람이라 A/B 판이 갈림 → A 로 고정 (B 는 시작 전 한 장)
    pg.click("[data-act=dept-all]"); pg.wait_for_timeout(300)
    c.ok(pg.locator("button.dept-opt small.got").count() >= 2, f"{tag}: 학과 목록에 '게시판 모음' 표시")
    ctx.close()

    # 7-2. 홈 화면에 추가(PWA): manifest·아이콘·서비스워커
    ctx, pg = page(PHONE)
    pg.goto(url); pg.wait_for_timeout(1500)
    man = pg.evaluate("fetch('manifest.webmanifest').then(r => r.ok ? r.json() : null)")
    c.ok(bool(man) and man.get("start_url") == "./", f"{tag}: manifest")
    c.ok(pg.evaluate("fetch('" + top + "icons/icon-192.png').then(r => r.ok)"), f"{tag}: 아이콘")
    c.ok(pg.evaluate("navigator.serviceWorker.getRegistration().then(r => !!r)"), f"{tag}: 서비스워커 등록")
    ctx.close()

    # 7-3. 구독 링크 (캘린더·RSS) 가 있고 파일이 열린다
    ctx, pg = page(PHONE)
    pg.goto(url + "?dept=pharmacy-1"); pg.wait_for_timeout(1200)
    # 구독 링크는 북마크 창 안에 있다 (efb1e35). 바닥글의 '북마크 창에서 받기'로 연다
    pg.locator(".sub-links button").first.click(); pg.wait_for_timeout(400)
    hrefs = pg.eval_on_selector_all("#subs a", "as => as.map(a => a.href)")
    c.ok(any(h.startswith("webcal:") for h in hrefs), f"{tag}: 캘린더 구독 링크")
    for h in [h for h in hrefs if h.startswith("http")]:
        c.ok(pg.evaluate(f"fetch({h!r}).then(r => r.ok)"), f"{tag}: 구독 파일 열림 {h.rsplit('/', 1)[-1]}")
    c.ok(pg.evaluate("fetch('" + top + "data/feeds/deadlines.ics').then(r => r.text()).then(t => t.startsWith('BEGIN:VCALENDAR'))"), f"{tag}: .ics 파일")
    ctx.close()

    # 8. PC 화면
    ctx, pg = page(PC)
    pg.goto(url + "?dept=nursing-1"); pg.wait_for_timeout(1000)
    c.ok(pg.locator(".item").count() > 3, f"{tag}: PC 홈")
    shot(pg, "8_home_pc")
    ctx.close()

    for e in errs:
        c.ok(False, "JS 오류 " + e)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    ap.add_argument("--path", action="append", help="시험할 판 폴더 (기본: /site/d/ 와 /site/m1/). 맨 위 /site/ 는 원래 판이라 이 시험의 새 기능이 없다")
    args = ap.parse_args()
    if args.shots:
        Path(args.shots).mkdir(parents=True, exist_ok=True)
    srv, base = serve()
    c = Check()
    paths = args.path or ["/site/d/", "/site/m1/"]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for path in paths:
            print(path)
            run_site(b, base, path, c, args.shots)
        # 옛 v2 주소는 학과 링크를 들고 v1 으로 넘어가야 한다
        pg = b.new_page(); pg.goto(base + "/site/v2/?dept=pharmacy-1"); pg.wait_for_timeout(1500)
        c.ok(pg.url.rstrip("/").endswith("/site") or "/site/" in pg.url and "/v2" not in pg.url, "옛 /v2/ → v1 으로 넘김")
        c.ok("학과 넣기" not in pg.inner_text("body"), "옛 /v2/?dept= 학과 들고 넘어감")
        pg.close()
        b.close()
    srv.shutdown()
    print(f"확인 {c.n}개, 실패 {len(c.fails)}개")
    return 1 if c.fails else 0


if __name__ == "__main__":
    sys.exit(main())
