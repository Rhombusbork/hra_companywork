# -*- coding: utf-8 -*-
"""4판 발표(15컷, 12/4) pptx 를 만든다. 대본은 ../발표대본.md 3판(12/4), 컷 계획은 ../PPT_제작계획.md 2절. 3판(build3.py)에서 고친 것만 바꿈:
  c 판(그냥 주소) 화면·QR, 바탕을 사이트와 같은 파랑으로, 9컷 시연 순서, 11컷 판 줄, 12컷 "네 번 돌렸다", 13컷 부제.

  python3 shots4.py && python3 build4.py && python3 check.py <v4 경로>
v1(build.py)은 2판 컷이라 그대로 두고, 이 파일은 템플릿에서 바탕만 빌려 와 컷마다 새로 그린다.
  1컷 = 템플릿 1장(표지), 15컷 = 템플릿 33장(감사·크레딧, 무료 사용 조건이라 크레딧 줄은 남김),
  2~14컷 = 템플릿 25장(진파랑 그러데이션 바탕)에서 도형을 다 지우고 그린다.
숫자는 18 텍스트 6판에 있는 것만 쓴다. 강조색(노랑)은 한 장에 한 곳만. 사이트 화면은 c 판(그냥 주소).
"""
import os, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prep
from lib import *
from lib import ns

W = os.path.dirname(os.path.abspath(__file__))
PPT = os.path.dirname(W)
DECK = f'{PPT}/work/deck'
SHOTS = f'{PPT}/work/shots'
OUT = f'{PPT}/work/HRA20_1조-기업실무(바이브코딩 활용 제주 로컬 웹서비스 MVP)_발표_v6.pptx'
URL = 'rhombusbork.github.io/hra_companywork'

KW, NUM, TITLE, LABEL, BODY, SRC = 44, 54, 26, 18, 14, 11
# 12/4 사이트(c 판)가 파란 바탕 + 흰 칸이라 발표도 같은 파랑으로 (web/src/blue.css: #2563EB · #1E3A8A).
# 파란 바탕 + 흰 글자, 강조는 노랑 한 곳(파란 바탕 위에서 가장 잘 보임), 보조는 하늘.
BG1, BG2 = '2563EB', '1E3A8A'   # 로열 블루 → 짙은 파랑 (바탕 위 → 아래)
HI = 'FCD34D'       # 노랑 (강조, 한 장에 한 곳)
DIMW = '93C5FD'     # 흐리게
BOX = '1E40AF'      # 칸 바탕 (바탕보다 조금 짙은 파랑)
SEA = '7DD3FC'      # 하늘 (보조 강조)
LIGHT = 'DBEAFE'    # 파란 바탕 위 보조 글씨

prep.CUTS = [(1, 1, '표지')] + [(i, 25, '바탕') for i in range(2, 15)] + [(15, 33, '감사')]
prep.unpack(); prep.build_deck()
S = lambda n: Slide(f'{DECK}/ppt/slides/slide{n}.xml')
TAGS = tuple('{%s}%s' % (P, t) for t in ('sp', 'pic', 'grpSp', 'cxnSp', 'graphicFrame'))


def blank(n):
    s = S(n)
    for el in list(s.sp):
        if el.tag in TAGS:
            s.sp.remove(el)
    return s


def title(s, t, sub=None):
    els = [s.t1(0.6, 0.38, 8.8, 0.55, t, TITLE, WHITE, FONT_KW, anchor='ctr')]
    if sub:
        els.append(s.t1(0.6, 0.95, 8.8, 0.35, sub, SRC + 1, LIGHT, FONT))
    return els


def shot(s, name, x, y, w, h, frame=False):
    f = f'{SHOTS}/{name}'
    if not os.path.exists(f):
        return s.shape('roundRect', x, y, w, h, line=LIGHT, lw=1.25, dash='dash', text=f'{name}\n자리', size=SRC, tcolor=LIGHT)
    from PIL import Image
    iw, ih = Image.open(f).size
    r = min(w / iw, h / ih); cw, ch = iw * r, ih * r
    px, py = x + (w - cw) / 2, y + (h - ch) / 2
    if frame:
        s.shape('roundRect', px - 0.06, py - 0.06, cw + 0.12, ch + 0.12, fill=BG2, line=WHITE, lw=1.5, adj={'adj': 6000})
    return s.picture(f, px, py, cw, ch, name=f'캡처 {name}')


def box(s, x, y, w, h, fill=BOX, line=None):
    return s.shape('roundRect', x, y, w, h, fill=fill, line=line, lw=1.25, adj={'adj': 9000})


def src(s, t, y=5.12):
    return s.t1(0.6, y, 8.8, 0.3, t, SRC - 1, DIMW, FONT)


# ---------- 1 표지 ----------
s = S(1)
s.remove('Google Shape;175;p38')
s.set_fill('Google Shape;176;p38', BG1)
s.retext('Google Shape;177;p38', '제주대 모아보기', 52, WHITE, FONT_KW, align='l', anchor='b')
s.retext('Google Shape;178;p38', 'HRA 20기 1조 · 기업실무 기획과제 — 바이브코딩을 활용한 제주 로컬 웹서비스 MVP', 15, WHITE, FONT, align='l', anchor='ctr')
s.move('Google Shape;178;p38', w=5.3)
s.retext('Google Shape;182;p38', '2026. 12. 12.', 12, WHITE, FONT_SB, align='ctr', anchor='ctr')
shot(s, 'c_home.png', 6.75, 0.95, 2.0, 4.1, frame=True)
s.save()

# ---------- 2 과제가 먼저 물은 것 ----------
s = blank(2)
title(s, '과제는 문제로 시작해 피드백으로 끝난다')
rows = [('고객 문제를 정의한다', True), ('서비스 콘셉트와 핵심 기능을 설계한다', False),
        ('바이브코딩으로 웹서비스를 만든다', False), ('사용자 피드백을 정량화한다', True)]
els = []
for i, (t, on) in enumerate(rows):
    y = 1.35 + i * 0.62
    els.append(s.t1(0.9, y, 0.5, 0.5, f'0{i+1}', LABEL, WHITE if on else DIMW, FONT_KW, anchor='ctr'))
    els.append(s.t1(1.5, y, 7.5, 0.5, t, LABEL + 2 if on else LABEL - 2, WHITE if on else DIMW, FONT_KW if on else FONT, anchor='ctr'))
b2 = [box(s, 0.6, 4.05, 8.8, 0.95),
      s.t1(0.85, 4.12, 8.3, 0.8, '좋은 문제 = 특정한 사람이 자주 겪고, 지금은 불편한 방법으로 버티고 있고,\n입력하면 결과 화면 하나로 풀리는 문제', BODY + 1, WHITE, FONT_SB, anchor='ctr', lnspc=135000)]
src(s, '과제 안내 학습 목표 · 책 10권에서 모은 "좋은 문제"의 기준 (18 텍스트 Ⅰ-2)', 5.15)
s.builds([b2])
s.save()

# ---------- 3 첫 후보는 버렸다 ----------
s = blank(3)
title(s, '첫 후보는 버렸다')
a = [s.t1(0.9, 1.5, 3.6, 1.0, '관광', KW + 10, DIMW, FONT_KW, align='ctr', anchor='ctr'),
     s.t1(0.9, 2.55, 3.6, 0.9, '1년에 몇 번 겪는다\n겪은 사람: 아는 형 한 명\n비짓제주 같은 서비스가 이미 있다', BODY, DIMW, FONT, align='ctr', lnspc=135000)]
s.shape('rightArrow', 4.6, 1.85, 0.8, 0.45, fill=LIGHT)
b = [s.t1(5.5, 1.5, 3.6, 1.0, '제주대', KW + 10, WHITE, FONT_KW, align='ctr', anchor='ctr'),
     s.t1(5.5, 2.55, 3.6, 0.9, '매주 겪는다\n겪은 사람: 내가 매주\n학교·학과 게시판을 하나씩 돌아본다', BODY, WHITE, FONT, align='ctr', lnspc=135000)]
c = [s.t1(0.6, 4.15, 8.8, 0.45, '『린 스타트업』의 말로: 첫 번째 방향 전환', LABEL, HI, FONT_KW, align='ctr', anchor='ctr')]
src(s, '11/20 관광 → 11/21 제주대 정보 (18 텍스트 Ⅰ-3)')
s.builds([b, c])
s.save()

# ---------- 4 정말 흩어져 있다 ----------
s = blank(4)
title(s, '정말 흩어져 있는지 셌다')
names = [('본부 공지', 0.7, 1.4), ('학과 게시판', 2.6, 1.15), ('학생생활관', 0.9, 2.35), ('진로취업센터', 2.9, 2.15),
         ('국제교류본부', 1.2, 3.25), ('중앙도서관', 3.1, 3.1), ('제대로 산학1번지', 1.9, 4.0)]
chips = []
for t, x, y in names:
    chips.append(s.shape('roundRect', x, y, 1.75, 0.5, fill=BOX, line=LIGHT, lw=1, adj={'adj': 50000}, text=t, size=BODY, tcolor=WHITE, font=FONT_SB))
big = [s.t1(5.4, 1.25, 4.0, 1.3, '45곳', NUM + 18, WHITE, FONT_KW, align='ctr', anchor='ctr'),
       s.t1(5.4, 2.5, 4.0, 0.35, '공지가 올라오는 곳 (학교 밖 포함)', BODY, LIGHT, FONT, align='ctr')]
more = [s.t1(5.4, 3.15, 4.0, 1.5, '학과 홈페이지 101곳 중 공지 게시판 92곳\n장학 목록에는 마감일 칸이 없다\n같은 장학 글이 본부·약학대학·간호학과에 세 번', BODY, WHITE, FONT, align='ctr', lnspc=150000)]
src(s, '07 정보원 종합 · 02-1 학과 전수표 (2026-11-21~22 확인)')
s.builds([chips, big, more])
s.save()

# ---------- 5 학생들도 같은 말 ----------
s = blank(5)
title(s, '학생들도 같은 말을 한다', '에브리타임 제주대 자유게시판, 2026년 6~11월 · 일곱 개 모두 "어디서 보나요"')
qs = [('“등록금 환불 관련 공지는 어디서 볼 수 있을까요?? ㅠㅠ 못 찾겠어서”', '11/26 · 댓글 0'),
      ('“아니 긱사 신청 어디서 하는 거임”', '6/19'),
      ('“수강포기 하려는데 포털에 신청기간이 아니래요”', '9/7')]
steps = []
for i, (q, d) in enumerate(qs):
    y = 1.5 + i * 0.72
    steps.append([box(s, 0.6, y, 5.3, 0.6), s.t1(0.8, y, 4.0, 0.6, q, BODY - 1, WHITE, FONT, anchor='ctr'), s.t1(4.85, y, 0.95, 0.6, d, SRC - 1, LIGHT, FONT, align='r', anchor='ctr')])
stat = [s.t1(6.2, 1.4, 3.2, 1.1, '40%', NUM + 6, WHITE, FONT_KW, align='ctr', anchor='ctr'),
        s.t1(6.2, 2.45, 3.2, 0.7, '장학금 안 낸 학생 중\n"그런 장학금이 있는지 몰랐다"', BODY - 1, LIGHT, FONT, align='ctr', lnspc=135000),
        s.t1(6.2, 3.15, 3.2, 0.3, '서강동문장학회 2020, 352명', SRC - 1, DIMW, FONT, align='ctr')]
last = [s.t1(0.6, 4.05, 8.8, 0.6, '같은 불편을 느껴 공지 모음 사이트를 직접 만든 제주대 학생이 이미 있다', LABEL - 1, HI, FONT_KW, align='ctr', anchor='ctr')]
src(s, '18 텍스트 Ⅰ-5 (닉네임은 싣지 않음)')
s.builds(steps + [stat, last])
s.save()

# ---------- 6 문제 정의, 그리고 이것도 가설 ----------
s = blank(6)
title(s, '문제 정의')
s.t1(0.9, 1.4, 8.2, 2.0, '제주대 학생은 장학금·행사·학과 공지를 챙기려는데,\n공지가 여러 곳에 흩어져 있고\n마감일이 제목이나 첨부 안에만 있어서 놓친다.', LABEL + 4, WHITE, FONT_KW, lnspc=140000)
st = [s.shape('roundRect', 6.6, 3.55, 2.4, 0.85, fill=None, line=HI, lw=3, rot=-8, adj={'adj': 20000}, text='가설', size=KW - 8, tcolor=HI, font=FONT_KW),
      s.t1(0.9, 3.7, 5.5, 0.6, '여기까지는 남이 남긴 흔적. 우리 학교 학생이 정말 다시 들어올지는 아직 모른다', BODY, LIGHT, FONT, lnspc=135000)]
s.builds([st])
s.save()

# ---------- 7 문제 하나에 기능 하나 ----------
s = blank(7)
title(s, '문제 하나에 기능 하나')
rows = [('흩어져 있다', '한곳에 모아 보기', '학과 게시판 · 본부 · 생활관 · 학식 · 학교 밖'),
        ('마감일이 숨어 있다', '마감 순 + 어디서 읽었는지', '틀린 마감일은 없는 것보다 해롭다'),
        ('몰라서 놓친다', '나에게 맞는 것만', '"내 해당" 먼저 · "AI 추정" 표시')]
steps = []
for i, (p_, f, d) in enumerate(rows):
    y = 1.3 + i * 1.12
    steps.append([box(s, 0.6, y, 5.6, 0.98),
                  s.t1(0.8, y + 0.1, 2.0, 0.4, p_, BODY, LIGHT, FONT_SB),
                  s.t1(0.8, y + 0.42, 5.2, 0.45, f, LABEL + 1, WHITE, FONT_KW),
                  s.t1(2.9, y + 0.12, 3.2, 0.35, d, SRC - 1, LIGHT, FONT, align='r')])
shot(s, 'c_scholar.png', 6.5, 1.25, 2.95, 3.85, frame=True)
src(s, '18 텍스트 Ⅱ-2 · 화면은 c 판 장학 (12/4)')
s.builds(steps)
s.save()

# ---------- 8 말로 만들고, 한 번 실수했다 ----------
s = blank(8)
title(s, '말로 만들고, 한 번 실수했다')
flow = ['학교 게시판\n첫 페이지', '하루 4번\n자동 수집', 'JSON 파일\n(DB 없음)', '사이트\n다시 올림']
els = []
for i, t in enumerate(flow):
    x = 0.6 + i * 2.25
    els.append(box(s, x, 1.45, 1.85, 1.05))
    els.append(s.t1(x, 1.45, 1.85, 1.05, t, BODY + 1, WHITE, FONT_SB, align='ctr', anchor='ctr', lnspc=125000))
    if i < 3:
        els.append(s.shape('rightArrow', x + 1.9, 1.85, 0.3, 0.25, fill=LIGHT))
s.t1(0.6, 2.75, 8.8, 0.7, '코드는 거의 다 Claude Code 에게 말로 시켰다 · 로그인·DB·서버 없음 · 운영비 0원\nrobots.txt 를 지켜 첫 페이지만, 요청 사이 2.5초', BODY, LIGHT, FONT, align='ctr', lnspc=140000)
oops = [box(s, 1.6, 3.85, 6.8, 0.75, fill=None, line=HI),
        s.t1(1.6, 3.85, 6.8, 0.75, '11/26 밤, 요청이 몰려 학교가 연결을 끊었다', LABEL + 1, HI, FONT_KW, align='ctr', anchor='ctr')]
src(s, '18 텍스트 Ⅱ-6 · 이야기는 14컷 "다섯 번 왜"로 이어진다')
s.builds([oops])
s.save()

# ---------- 9 시연 ----------
s = blank(9)
title(s, '직접 보여 드리겠습니다')
s.t1(0.6, 1.25, 3.6, 0.4, URL, BODY, WHITE, FONT_SB)
s.t1(0.6, 1.85, 3.6, 2.6, '첫 화면: 큰 칸 여섯\n→ 공지 → 마감 임박\n→ 글 상세 → 원문 열기\n→ 장학: 내 조건 · 내 해당\n→ 버스: 다음 차', BODY + 1, WHITE, FONT, lnspc=155000)
s.picture(f'{SHOTS}/qr_c.png', 3.15, 3.95, 1.0, 1.0, name='QR')   # 실제 사이트로 시연 (그냥 주소 = c 판)
shot(s, 'c_screens.png', 4.35, 1.15, 5.1, 3.95)
s.save()

# ---------- 10 칭찬이 아니라 행동 ----------
s = blank(10)
title(s, '칭찬이 아니라 행동을 센다')
left = [box(s, 0.6, 1.5, 3.0, 2.6, fill=None, line=DIMW),
        s.t1(0.75, 1.65, 2.7, 1.3, '“이런 거 있으면\n쓸래?”', LABEL + 2, DIMW, FONT_KW, align='ctr', anchor='ctr', lnspc=130000),
        s.t1(0.75, 3.05, 2.7, 0.9, '다들 좋다고 한다. 예의니까\n→ 허무 지표', BODY - 1, DIMW, FONT, align='ctr', lnspc=135000)]
four = [('홈 화면에 추가', '곁에 둘 만큼 쓸모 있나'), ('학과 설정', '계속 쓸 생각이 있나'),
        ('친구에게 링크', '남에게 권할 만한가 · 성장 가설'), ('다음 주 재방문', '정말 다시 오나 · 가치 가설')]
right = []
for i, (a_, b_) in enumerate(four):
    x, y = 4.0 + (i % 2) * 2.75, 1.5 + (i // 2) * 1.35
    right += [box(s, x, y, 2.55, 1.2), s.t1(x + 0.18, y + 0.18, 2.2, 0.45, a_, LABEL, WHITE, FONT_KW), s.t1(x + 0.18, y + 0.65, 2.25, 0.45, b_, SRC, LIGHT, FONT)]
s.t1(0.6, 4.4, 8.8, 0.45, '돈이 안 드는 서비스라 시간과 습관을 약속으로 받고, 실제로 했는지를 센다', BODY, HI, FONT_SB, align='ctr')
src(s, '『린 스타트업』 허무 지표 · 『The Mom Test』 지난 일을 묻기 (18 텍스트 Ⅲ-1-2)')
s.builds([right])
s.save()

# ---------- 11 사이트가 스스로 센다 ----------
s = blank(11)
title(s, '사람이 묻지 않아도 사이트가 센다', 'IMVU 처럼 만들기-측정-학습 고리를 구조로 · 쿠키 없는 통계(GoatCounter), 이름·학과는 보내지 않음')
cnt = ['처음 온 주별로 다시 왔는지 (코호트)', '홈 화면 아이콘으로 열었는지 (재방문 엔진)', '처음 설정 어디서 그만뒀는지 (깔때기)']
c_els = []
for i, t in enumerate(cnt):
    y = 1.5 + i * 0.55
    c_els += [s.shape('ellipse', 0.65, y + 0.14, 0.16, 0.16, fill=LIGHT), s.t1(0.95, y, 4.2, 0.45, t, BODY, WHITE, FONT, anchor='ctr')]
ab = []
for i, (k, a_, b_) in enumerate([('홈 띠 문구', '"홈 화면에 두면 앱처럼 열려요"', '"장학금 마감, 아이콘 하나로 확인해요"'),
                                 ('처음 설정 앞 그림', '그림 없음', '실제 장학 칸 한 장')]):
    y = 1.45 + i * 0.95
    ab += [box(s, 5.4, y, 4.0, 0.8), s.t1(5.55, y + 0.06, 3.7, 0.3, k + ' A/B', SRC + 1, LIGHT, FONT_SB),
           s.t1(5.55, y + 0.36, 3.7, 0.4, f'A {a_}  ·  B {b_}', SRC, WHITE, FONT)]
ed = [box(s, 0.6, 3.6, 8.8, 0.9, fill=None, line=LIGHT),
      s.t1(0.8, 3.62, 8.4, 0.86, '피드백을 반영해도 원래 판은 덮어쓰지 않는다\n그냥 주소(c 큰 칸) · ?v=a 색만 바꾼 판 · ?v=b 틀까지 바꾼 판 — 나란히 두고 고른다', BODY, WHITE, FONT_SB, align='ctr', anchor='ctr', lnspc=140000)]
src(s, '18 텍스트 Ⅲ-1-3·4 · 사람이 적으면 A/B 숫자는 참고만')
s.builds([ab, ed])
s.save()

# ---------- 12 네 번 돌렸다 ----------
s = blank(12)
title(s, '네 번 돌렸다')
s.line(0.9, 1.55, 5.4, 1.55, LIGHT, 2)
nodes = [('1차 · 11/27', '조원 공유 문서\n기능 더하기'), ('2차 · 12/1', '스스로 "친구에게\n추천?" 5개'), ('3차 · 12/2', '처음 보는 친구 B\n의견 24개'), ('4차 · 12/3~4', '"정신없다" "AI 티"\n색인지 틀인지')]
steps = []
for i, (a_, b_) in enumerate(nodes):
    x = 0.9 + i * 1.5
    steps.append([s.shape('ellipse', x - 0.11, 1.44, 0.22, 0.22, fill=HI if i == 3 else WHITE), s.t1(x - 0.55, 1.75, 1.5, 0.35, a_, BODY, WHITE, FONT_KW),
                  s.t1(x - 0.55, 2.1, 1.6, 0.65, b_, SRC - 1, LIGHT, FONT, lnspc=125000)])
q = [s.t1(0.6, 2.85, 5.5, 0.75, '“이 페이지가 무엇을 하는 페이지인지\n직관적으로 알기 어려움” (3차)', BODY - 1, WHITE, FONT_SB, lnspc=135000)]
bars = [('말·라벨이 어렵다', 8, False), ('시선이 엉뚱한 곳에', 6, False), ('화면이 깨진다', 5, False), ('설정과 필터가 섞였다', 4, False)]
bels = []
for i, (t, n, hot) in enumerate(bars):
    y = 3.7 + i * 0.32
    bels += [s.t1(0.6, y, 1.9, 0.28, t, SRC, WHITE, FONT, anchor='ctr'),
             s.shape('rect', 2.55, y + 0.04, n * 0.36, 0.2, fill=LIGHT),
             s.t1(2.6 + n * 0.36, y, 0.4, 0.28, str(n), SRC, WHITE, FONT_SB, anchor='ctr')]
hh = [s.t1(6.35, 1.2, 1.4, 0.3, '12/3 판', SRC, DIMW, FONT_SB, align='ctr'), s.t1(7.95, 1.2, 1.4, 0.3, '12/4 c 판', SRC, WHITE, FONT_SB, align='ctr')]
shot(s, 'h_home.png', 6.35, 1.5, 1.4, 3.03)
shot(s, 'c_home.png', 7.95, 1.5, 1.4, 3.03, frame=True)
hh.append(s.t1(6.2, 4.6, 3.3, 0.45, '색인지 틀인지 먼저 묻고,\n참고 화면대로 큰 칸으로', SRC - 1, HI, FONT_SB, align='ctr', lnspc=125000))
src(s, '1·2차는 더하라는, 3·4차는 빼라는 피드백 (18 텍스트 Ⅲ-2)', 5.2)
s.builds(steps[1:] + [q, bels, hh])
s.save()

# ---------- 13 처음 보는 학생 ----------
s = blank(13)
title(s, '4차: 친구 6명에게 숫자로 (기준선)', '점수는 모두 4 이상, 홈 화면 추가 5/5 · 그런데 공유·다시 오겠다는 2/5')
cells = [('문제 해결 만족도', '4.8'), ('사용 편의성', '4.3'), ('정보 신뢰도', '4.8'), ('다시 오겠다', '2/5명')]
for i, (a_, b_) in enumerate(cells):
    x = 0.6 + i * 2.25
    box(s, x, 1.5, 2.0, 1.25)
    s.t1(x, 1.6, 2.0, 0.35, a_, SRC + 1, LIGHT, FONT, align='ctr')
    s.t1(x, 1.95, 2.0, 0.7, b_, KW - 14, WHITE, FONT_KW, align='ctr', anchor='ctr')
crit = [('약속이 많고 다시 온 사람이 있다', '유지 · 가장 많이 나온 불편부터'),
        ('"좋다"는 많은데 약속이 없다', '핵심 가치를 다시 본다'),
        ('학식만 쓰고 공지는 안 본다', '방향 전환 후보')]
cl = []
for i, (a_, b_) in enumerate(crit):
    y = 3.05 + i * 0.5
    cl += [s.t1(0.8, y, 4.4, 0.42, a_, BODY, WHITE, FONT, anchor='ctr'), s.shape('rightArrow', 5.25, y + 0.11, 0.35, 0.2, fill=LIGHT),
           s.t1(5.75, y, 3.6, 0.42, b_, BODY, HI if i == 0 else WHITE, FONT_SB, anchor='ctr')]
src(s, '5점 만점, 점수 준 5명 평균 · 판단: 유지 → 다음엔 가장 낮은 편의성(항목 사이 이동) 하나만 고치고 다시 잰다 (18 텍스트 Ⅲ-2-6)')
s.builds([cl])
s.save()

# ---------- 14 다섯 번 왜 ----------
s = blank(14)
title(s, '다섯 번 왜: 학교가 연결을 끊은 일')
whys = [('왜 공지가 안 들어오나', '학교 사이트가 연결을 끊는다'), ('왜 끊나', '짧은 시간에 요청이 몰렸다'),
        ('왜 몰렸나', '코드를 올릴 때마다 수집이 돌았다'), ('왜 올릴 때마다 돌았나', '설정에 "올릴 때도 실행"이 켜져 있었다'),
        ('왜 못 막았나', '"하루 4번" 규칙이 문서에만 있었다')]
steps = []
for i, (a_, b_) in enumerate(whys):
    x, y = 0.6 + i * 0.55, 1.25 + i * 0.72
    last = i == 4
    steps.append([box(s, x, y, 6.6, 0.6, fill=None if last else BOX, line=HI if last else None),
                  s.t1(x + 0.2, y, 2.4, 0.6, a_, BODY - 1, LIGHT, FONT, anchor='ctr'),
                  s.t1(x + 2.6, y, 3.9, 0.6, b_, BODY + 1, HI if last else WHITE, FONT_KW if last else FONT_SB, anchor='ctr')])
s.t1(0.6, 4.95, 8.8, 0.4, '고칠 곳은 코드 한 줄이 아니라 규칙을 적어 두는 자리였다', BODY, WHITE, FONT_SB, align='r')
s.builds(steps[1:])
s.save()

# ---------- 15 감사합니다 ----------
s = S(15)
s.retext('Google Shape;700;p70', '감사합니다', KW - 4, WHITE, FONT_KW, align='ctr', anchor='ctr')
for g in ('Google Shape;703;p70', 'Google Shape;704;p70', 'Google Shape;709;p70'):
    try: s.remove(g)          # SNS 아이콘 (우리 것이 아님, 글과 겹침). 크레딧 줄은 남긴다
    except KeyError: pass
s.retext('Google Shape;701;p70', 'rhombusbork.github.io/hra_companywork' + '\n\n들어가 보시고 걸리는 점을 알려 주시면\n그걸로 다음 한 바퀴를 돌리겠습니다',
         BODY + 1, WHITE, FONT, align='ctr', anchor='t', lnspc=145000)
s.shape('roundRect', 7.55, 1.55, 1.75, 1.75, fill=WHITE, adj={'adj': 8000})
s.picture(f'{SHOTS}/qr_c.png', 7.62, 1.62, 1.61, 1.61, name='QR')   # qr_c.png 는 shots 폴더 (임시 venv 의 qrcode 로 만듦, 그냥 주소)
s.save()   # 크레딧 줄은 그대로 (무료 사용 조건)

g, u = prep.prune_media()

# ---------- 사이트 파랑: 템플릿의 남색 바탕·테마 색을 c 판 파랑으로 (12/4) ----------
import glob, re as _re
_BG = (f'<p:bg><p:bgPr><a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="{BG1}"/></a:gs>'
       f'<a:gs pos="100000"><a:srgbClr val="{BG2}"/></a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill></p:bgPr></p:bg>')
_SWAP = {'0E2A75': BG1, '0B1D52': BG2, '0E2A47': BG2, '3C3C6C': BG1, '435D74': '3B5FA8', '1B3A8F': BOX}
for f in glob.glob(f'{DECK}/ppt/slides/*.xml') + glob.glob(f'{DECK}/ppt/slideLayouts/*.xml') + glob.glob(f'{DECK}/ppt/slideMasters/*.xml') + glob.glob(f'{DECK}/ppt/theme/*.xml'):
    x = open(f, encoding='utf-8').read()
    y = _re.sub(r'<p:bg>.*?</p:bg>', _BG, x, flags=_re.S) if '/theme/' not in f else x
    for a, b in _SWAP.items():
        y = y.replace(f'val="{a}"', f'val="{b}"')
    if '/theme/' in f:   # 테마의 파란 바탕색(lt1)을 사이트 파랑으로. 흰 글자(FFFFFF)는 그대로
        y = _re.sub(r'(<a:lt1><a:srgbClr val=")3B60[0-9A-F]{2}', r'\g<1>1E40AF', y)
    if y != x:
        open(f, 'w', encoding='utf-8').write(y)
if os.path.exists(OUT):
    os.remove(OUT)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(DECK):
        for f in files:
            p = os.path.join(base, f)
            z.write(p, os.path.relpath(p, DECK))
print('wrote', OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB')
