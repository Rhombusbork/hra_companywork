# -*- coding: utf-8 -*-
"""15컷 발표 pptx 를 만든다. prep.py 를 먼저 돌려야 한다.

사용: python3 prep.py && python3 build.py
대본은 ../발표대본.md, 컷-장 매핑은 ../PPT_제작계획.md 6절.
사이트 캡처는 디자인 작업이 끝난 뒤에 넣는다. 지금은 점선 자리만 둔다.
"""
import os, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from lib import ns

W = os.path.dirname(os.path.abspath(__file__))
PPT = os.path.dirname(W)
DECK = f'{PPT}/work/deck'
S = lambda n: Slide(f'{DECK}/ppt/slides/slide{n}.xml')

# 캔버스 10 x 5.625in (보통 13.33in 의 0.75배) → 글씨는 0.75 를 곱해 생각한다
KW = 44       # 키워드 (13.33in 기준 59pt)
NUM = 54      # 큰 숫자
TITLE = 28    # 장 제목
LABEL = 18    # 이름표
BODY = 14     # 본문
SRC = 11      # 보조 줄 (13.33in 기준 15pt)

SHOTS = f'{PPT}/work/shots'

def shot(s, name, x, y, w, h):
    """캡처를 상자 안에 비율 그대로 넣는다. 캡처가 없으면 점선 자리를 남긴다."""
    f = f'{SHOTS}/{name}'
    if not os.path.exists(f):
        return None
    from PIL import Image
    iw, ih = Image.open(f).size
    r = min(w / iw, h / ih)
    cw, ch = iw * r, ih * r
    return s.picture(f, x + (w - cw) / 2, y + (h - ch) / 2, cw, ch, name=f'캡처 {name}')


def ph(s, x, y, w, h, label):
    """캡처 자리 (사이트 디자인이 끝나면 여기에 넣는다)"""
    return s.shape('roundRect', x, y, w, h, line=LIGHT, lw=1.25, dash='dash',
                   adj={'adj': 4000}, text=label, size=BODY, tcolor=LIGHT, name='캡처자리')

# ---------- 1컷 표지 ----------
s = S(1)
s.remove('Google Shape;175;p38')          # ATM 결제 사진 (주제와 무관)
s.set_fill('Google Shape;176;p38', '0E2A75')   # 레이아웃의 도시 사진을 덮는다
s.retext('Google Shape;177;p38', '제주대 모아보기', 52, WHITE, FONT_KW, align='l', anchor='b')
s.retext('Google Shape;178;p38', 'HRA 20기 1조 · 기업실무 기획과제 — 바이브코딩을 활용한 제주 로컬 웹서비스 MVP',
         15, WHITE, FONT, align='l', anchor='ctr')
s.move('Google Shape;178;p38', w=5.95)
s.retext('Google Shape;182;p38', '2026. 12. 12.', 12, WHITE, FONT_SB, align='ctr', anchor='ctr')
if shot(s, 'home.png', 6.90, 1.10, 1.75, 3.78) is None:
    ph(s, 6.90, 1.10, 1.75, 3.78, '홈 화면\n캡처 자리')
s.save()

# ---------- 2컷 공지는 흩어져 있다 ----------
s = S(2)
s.retext('Google Shape;411;p57', '공지는 이만큼 흩어져 있다', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
pairs = [('Google Shape;416;p57', 'Google Shape;412;p57', '본부 공지', '2주에 76건, 그중 장학 4건'),
         ('Google Shape;417;p57', 'Google Shape;409;p57', '학과 게시판', '홈페이지 101곳 중 공지 92곳'),
         ('Google Shape;418;p57', 'Google Shape;410;p57', '학생생활관', '기숙사 신청·입주'),
         ('Google Shape;419;p57', 'Google Shape;413;p57', '진로취업센터', '채용·인턴·프로그램'),
         ('Google Shape;420;p57', 'Google Shape;414;p57', '국제교류본부', '교환학생·어학연수'),
         ('Google Shape;421;p57', 'Google Shape;415;p57', '중앙도서관', '교육·행사')]
for nm, de, a, b in pairs:
    el = s.retext(nm, a, LABEL + 2, WHITE, FONT_KW, align='ctr', anchor='ctr')
    s.move(el, x=float(s.get(nm).find('.//a:off', ns).get('x')) / 914400 - 0.3, w=2.6)
    s.retext(de, b, BODY - 1, LIGHT, FONT, align='ctr', anchor='t')
for g in ('Google Shape;422;p57', 'Google Shape;425;p57', 'Google Shape;428;p57',
          'Google Shape;432;p57', 'Google Shape;435;p57', 'Google Shape;436;p57'):
    s.remove(g)              # 트로피·별 아이콘은 뜻이 안 맞는다
s.t1(0.79, 4.80, 8.43, 0.35, '+ 제대로 산학1번지 · 학교 밖까지 보면 45곳', SRC, LIGHT, FONT, align='ctr')
s.save()

# ---------- 3컷 마감일이 숨어 있다 ----------
s = S(3)
s.retext('Google Shape;588;p62', '76', NUM + 14, WHITE, FONT_KW, align='ctr', anchor='ctr')
s.retext('Google Shape;589;p62', '2주 동안 올라온 본부 공지. 그중 장학은 4건이었다', BODY + 3, WHITE, FONT, align='ctr', anchor='t')
s.remove('Google Shape;590;p62')
if shot(s, 'school_list.png', 2.15, 2.85, 5.70, 2.35) is None:
    ph(s, 2.15, 2.85, 5.70, 2.35, '학교 공지 목록 캡처 자리 — 마감일 칸이 없는 화면\n(shots/school_list.png 로 넣으면 들어간다)')
s.t1(0.79, 5.25, 8.43, 0.33, '마감일 칸이 따로 있는 곳은 제대로 산학1번지 한 곳뿐이다', SRC, LIGHT, FONT, align='ctr')
s.save()

# ---------- 4컷 같은 글이 세 번 ----------
s = S(4)
s.retext('Google Shape;637;p65', '같은 글이 세 번 올라온다', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
cols = [('Google Shape;642;p65', 'Google Shape;646;p65', 'Google Shape;639;p65', '본부', '282814', '학교 공지에 먼저'),
        ('Google Shape;643;p65', 'Google Shape;647;p65', 'Google Shape;640;p65', '약학대학', '282815', '학과 게시판에 다시'),
        ('Google Shape;644;p65', 'Google Shape;648;p65', 'Google Shape;641;p65', '간호학과', '282825', '또 다시')]
for num, nm, de, a, b, c in cols:
    el = s.retext(num, a, LABEL + 2, WHITE, FONT_KW, align='l', anchor='ctr')
    s.move(el, w=1.97)
    el = s.retext(nm, b, LABEL + 6, LIGHT, FONT_KW, align='l', anchor='ctr')
    s.move(el, y=2.78, h=0.55)
    el = s.retext(de, c, BODY, WHITE, FONT, align='l', anchor='t')
    s.move(el, y=3.42, h=0.7)
s.remove('Google Shape;645;p65', 'Google Shape;649;p65', 'Google Shape;638;p65',
         'Google Shape;650;p65', 'Google Shape;651;p65', 'Google Shape;652;p65', 'Google Shape;653;p65')
s.t1(0.78, 4.52, 8.43, 0.8,
     '학과 게시판만 보는 학생은 본부 글을 놓치고, 여러 곳을 보는 학생은 같은 글을 세 번 본다.\n거꾸로 학과 게시판에만 올라오는 글도 있다',
     BODY, LIGHT, FONT, align='l', lnspc=135000)
s.save()

# ---------- 5컷 학생들도 같은 말을 한다 ----------
s = S(5)
s.retext('Google Shape;392;p56', '학생들도 같은 말을 한다', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
s.retext('Google Shape;394;p56', '“등록금 환불 관련 공지는 어디서 볼 수 있을까요?? ㅠㅠ 못 찾겠어서”', LABEL + 2, WHITE, FONT, align='l', anchor='ctr')
s.retext('Google Shape;396;p56', '에브리타임 제주대 · 11/26 · 댓글 0', BODY - 1, LIGHT, FONT, align='l', anchor='ctr')
s.retext('Google Shape;393;p56', '“아니 긱사 신청 어디서 하는 거임”', LABEL + 2, WHITE, FONT, align='l', anchor='ctr')
s.retext('Google Shape;395;p56', '에브리타임 제주대 · 6/19', BODY - 1, LIGHT, FONT, align='l', anchor='ctr')
s.remove('Google Shape;397;p56', 'Google Shape;400;p56')     # 말풍선 아이콘
s.t1(0.79, 4.80, 8.43, 0.5,
     '6~11월 글 일곱 개가 모두 “어디서 보나요”였다  ·  장학금 미신청자의 40%가 “있는지 몰랐다”\n서강동문장학회 2020, 학부생 352명',
     SRC, LIGHT, FONT, align='l', lnspc=135000)
s.save()

# ---------- 6컷 관광 → 제주대 ----------
s = S(6)
s.remove('Google Shape;268;p47')
el = s.retext('Google Shape;269;p47', '관광', KW, GREY, FONT_KW, align='l', anchor='ctr')
s.move(el, x=1.10, y=0.70, w=7.8, h=1.00)
el = s.retext('Google Shape;270;p47', '비짓제주·플레이제주가 이미 있다.\n인스타·여러 사이트·렌터카까지 이미 홍보하고 있었다',
              BODY + 1, GREY, FONT, align='l', anchor='t', lnspc=135000)
s.move(el, x=1.10, y=1.80, w=7.8, h=0.90)
el = s.retext('Google Shape;272;p47', '제주대', KW, WHITE, FONT_KW, align='l', anchor='ctr')
s.move(el, x=1.10, y=3.00, w=7.8, h=1.00)
el = s.retext('Google Shape;271;p47', '내가 다니는 학교다. 1년에 몇 번이 아니라 학기마다, 매주 겪는다',
              BODY + 1, WHITE, FONT, align='l', anchor='t')
s.move(el, x=1.10, y=4.10, w=7.8, h=0.60)
s.save()

# ---------- 7컷 한 화면에 ----------
s = S(7)
s.retext('Google Shape;349;p52', '학과만 넣으면 한 화면에', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
el = s.retext('Google Shape;350;p52', '흩어진 게시판의 글을 모아\n마감이 가까운 순으로 보여 준다. 로그인은 없다',
              BODY + 2, WHITE, FONT, align='l', anchor='t', lnspc=140000)
s.move(el, h=1.2)
s.remove('Google Shape;351;p52')
if shot(s, 'home.png', 6.64, 1.09, 1.60, 3.46) is None:
    ph(s, 6.64, 1.09, 1.60, 3.46, '홈 화면\n캡처 자리')
s.save()

# ---------- 8컷 마감일을 어디서 읽었는지 ----------
s = S(8)
s.retext('Google Shape;658;p66', '마감일을 어디서 읽었는지까지', TITLE + 4, WHITE, FONT_KW, align='l', anchor='ctr')
s.retext('Google Shape;659;p66', '게시판 마감 칸 · 제목의 괄호 · 공고문 본문.\n틀린 마감일은 없는 것보다 해롭다',
         BODY + 3, WHITE, FONT, align='l', anchor='t', lnspc=140000)
s.remove('Google Shape;660;p66')
if shot(s, 'deadline.png', 5.81, 0.75, 3.22, 4.10) is None:
    ph(s, 5.81, 0.75, 3.22, 4.10, '“가장 먼저 마감” 칸과\n마감일 꼬리표 캡처 자리')
s.save()

# ---------- 9컷 내 조건에 맞는 것만 ----------
s = S(9)
s.retext('Google Shape;329;p51', '내 조건에 맞는 것만', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
three = [('Google Shape;322;p51', 'Google Shape;320;p51', 'Google Shape;321;p51',
          '✓', '신청 가능', '소득분위·평점·학년이 모두 맞는 글'),
         ('Google Shape;325;p51', 'Google Shape;323;p51', 'Google Shape;324;p51',
          '?', '조건 확인', '내 정보가 없거나 공고문에서 조건을 못 읽은 글'),
         ('Google Shape;328;p51', 'Google Shape;326;p51', 'Google Shape;327;p51',
          '✗', '안 맞음', '접어 둔다. 펼쳐서 볼 수 있다')]
for mark, big, de, a, b, c in three:
    el = s.retext(mark, b, LABEL + 6, WHITE, FONT_KW, align='ctr', anchor='ctr')   # 위: 분류 이름
    s.move(el, y=1.55, h=0.6)
    el = s.retext(de, c, BODY, LIGHT, FONT, align='ctr', anchor='t', lnspc=135000) # 가운데: 설명
    s.move(el, y=2.90, h=1.0)
    el = s.retext(big, a, LABEL + 10, SKY, FONT_KW, align='ctr', anchor='ctr')     # 아래: ✓ ? ✗
    s.move(el, y=2.25, h=0.6)
for g in ('Google Shape;330;p51', 'Google Shape;336;p51', 'Google Shape;337;p51'):
    s.remove(g)                     # 엄지척·로켓·하트 아이콘
s.t1(0.79, 4.70, 8.43, 0.5, '조건은 장학·모집 글의 공고문 본문과 첨부(PDF·한글)에서 읽고,\n조건을 읽은 근거 문장을 함께 보여 준다',
     SRC, LIGHT, FONT, align='ctr', lnspc=135000)
s.save()

# ---------- 10컷 서버도 DB도 로그인도 없이 ----------
s = S(10)
s.retext('Google Shape;637;p65', '서버도 DB도 로그인도 없이', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
steps = [('Google Shape;642;p65', 'Google Shape;646;p65', 'Google Shape;639;p65', '01.', '학교 게시판', '목록 첫 페이지만 읽는다'),
         ('Google Shape;643;p65', 'Google Shape;647;p65', 'Google Shape;640;p65', '02.', 'GitHub Actions', '하루 4번 돈다'),
         ('Google Shape;644;p65', 'Google Shape;648;p65', 'Google Shape;641;p65', '03.', 'JSON 파일', 'DB 없이 저장소에 함께'),
         ('Google Shape;645;p65', 'Google Shape;649;p65', 'Google Shape;638;p65', '04.', 'Pages → 휴대폰', '설정은 브라우저에만')]
for num, nm, de, a, b, c in steps:
    s.retext(num, a, BODY, LIGHT, FONT_SB, align='l', anchor='ctr')
    el = s.retext(nm, b, LABEL, WHITE, FONT_KW, align='l', anchor='ctr')
    s.move(el, y=3.05, h=0.5)
    el = s.retext(de, c, BODY - 1, LIGHT, FONT, align='l', anchor='t', lnspc=135000)
    s.move(el, y=3.62, h=0.8)
s.t1(0.78, 4.70, 8.43, 0.4, '운영비 0원 · GitHub 무료 기능만 썼다', LABEL, ORANGE, FONT_KW, align='r')
s.save()

# ---------- 11컷 학교 사이트 예절 ----------
s = S(11)
rows = [('Google Shape;596;p63', 'Google Shape;595;p63', '하루 4번', '학교 게시판 목록 첫 페이지만 읽는다'),
        ('Google Shape;597;p63', 'Google Shape;598;p63', '2.5초', '요청과 요청 사이에 둔 간격'),
        ('Google Shape;599;p63', 'Google Shape;600;p63', '13번', '한 바퀴에 학교 사이트로 가는 요청. 30초쯤 걸린다')]
for big, de, a, b in rows:
    s.retext(big, a, NUM - 10, WHITE, FONT_KW, align='l', anchor='ctr')
    s.retext(de, b, BODY, LIGHT, FONT, align='l', anchor='ctr')
s.t1(2.75, 5.12, 6.40, 0.45, 'robots.txt 는 전체 차단이다. 한 번 요청을 몰아 보내 연결이 끊긴 뒤,\n“하루 4번”을 문서가 아니라 설정에 적었다',
     SRC, LIGHT, FONT, align='l', lnspc=135000)
s.save()

# ---------- 12컷 지금 들어오는 글 ----------
s = S(12)
s.retext('Google Shape;356;p53', '지금 들어오는 글', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
nums = [('Google Shape;357;p53', 'Google Shape;358;p53', '338', '공지 (12/1 저녁)'),
        ('Google Shape;359;p53', 'Google Shape;361;p53', '131', '학과 게시판 26곳'),
        ('Google Shape;360;p53', 'Google Shape;362;p53', '67', '학사일정 · 학식 4곳')]
for big, de, a, b in nums:
    s.retext(big, a, NUM - 12, WHITE, FONT_KW, align='l', anchor='ctr')
    s.retext(de, b, BODY, LIGHT, FONT, align='l', anchor='t')
s.remove('Google Shape;364;p53')
# 정보원별 막대 (18 텍스트 Ⅲ-1, 12/1 저녁). 학과 하나만 귤색, 나머지 회색
bars = [('학과 게시판', 131), ('본부 공지', 59), ('국제교류', 32), ('생활관', 31), ('도서관', 25),
        ('제주청년센터', 23), ('진로취업', 17), ('위비티', 15), ('장학진흥원', 3), ('산학1번지', 2)]
bx, by, bw, bh = 3.72, 1.40, 4.87, 3.00
rowh = bh / len(bars)
lab_w, maxv = 1.25, max(v for _, v in bars)
for i, (nm, v) in enumerate(bars):
    yy = by + i * rowh
    s.t1(bx, yy + rowh * 0.12, lab_w, rowh * 0.8, nm, 9, LIGHT, FONT, align='r', anchor='ctr')
    L = (bw - lab_w - 0.55) * v / maxv
    s.shape('rect', bx + lab_w + 0.1, yy + rowh * 0.22, max(L, 0.03), rowh * 0.56,
            fill=(ORANGE if i == 0 else '7E8DAA'), name=f'bar{i}')
    s.t1(bx + lab_w + 0.16 + L, yy + rowh * 0.12, 0.5, rowh * 0.8, str(v), 9,
         (ORANGE if i == 0 else LIGHT), FONT_SB, align='l', anchor='ctr')
s.retext('Google Shape;363;p53', '11월 27일에는 200건이었다. 학과 게시판은 104곳을 네 묶음으로 나눠 돌아가며 받는다',
         SRC, LIGHT, FONT, align='l', anchor='ctr')
s.save()

# ---------- 13컷 시연 ----------
s = S(13)
s.retext('Google Shape;230;p43', '직접 보여 드리겠습니다', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
s.retext('Google Shape;231;p43', 'rhombusbork.github.io/hra_companywork\n\n처음 설정 → 학과 넣기 → 홈\n→ 마감 순 장학 → 내 조건 → 학식 → 원문 열기',
         BODY + 2, WHITE, FONT, align='l', anchor='t', lnspc=150000)
s.move('Google Shape;230;p43', w=4.6)
s.move('Google Shape;231;p43', w=4.6, h=2.6)
s.remove('Google Shape;232;p43')
if shot(s, 'screens.png', 5.75, 0.70, 3.55, 4.25) is None:
    ph(s, 5.75, 0.70, 3.55, 4.25, '화면 모음 캡처 자리\n(와이파이가 불안하면 녹화)')
s.save()

# ---------- 14컷 칭찬이 아니라 약속 ----------
s = S(14)
s.retext('Google Shape;605;p64', '칭찬이 아니라 약속을 물었다', TITLE, WHITE, FONT_KW, align='l', anchor='ctr')
four = [('Google Shape;610;p64', 'Google Shape;607;p64', '홈 화면에 추가', '곁에 둘 만큼 쓸모 있다고 보는지'),
        ('Google Shape;611;p64', 'Google Shape;606;p64', '학과 설정', '계속 쓸 생각이 있는지'),
        ('Google Shape;612;p64', 'Google Shape;608;p64', '친구에게 링크', '남에게 권할 만한지 (성장 가설)'),
        ('Google Shape;613;p64', 'Google Shape;609;p64', '다음 주 재방문', '실제로 다시 오는지 (가치 가설)')]
for nm, de, a, b in four:
    s.retext(nm, a, LABEL, WHITE, FONT_KW, align='l', anchor='ctr')
    s.retext(de, b, BODY - 1, LIGHT, FONT, align='l', anchor='t', lnspc=135000)
for g in ('Google Shape;614;p64', 'Google Shape;623;p64', 'Google Shape;627;p64', 'Google Shape;630;p64'):
    s.remove(g)                     # 뜻이 안 맞는 아이콘
s.t1(0.79, 4.62, 8.43, 0.6, '“이런 거 있으면 쓸래?”는 묻지 않았다. 예의상 좋다고 하기 때문이다\n(테스트 결과 — 12/2~4에 채움)',
     SRC, 'FFA24D', FONT, align='ctr', lnspc=140000)
s.save()

# ---------- 15컷 마무리 ----------
s = S(15)
s.retext('Google Shape;700;p70', '감사합니다', KW - 4, WHITE, FONT_KW, align='ctr', anchor='ctr')
s.retext('Google Shape;701;p70', 'rhombusbork.github.io/hra_companywork\n\n들어가 보시고 걸리는 점을 알려 주시면\n그걸로 다음 한 바퀴를 돌리겠습니다',
         BODY + 1, WHITE, FONT, align='ctr', anchor='t', lnspc=145000)
s.save()   # 아래 크레딧 줄(Shape;702)은 그대로 둔다 — 무료 사용 조건

# ---------- 묶기 ----------
out = f'{PPT}/work/HRA20_1조-기업실무(바이브코딩 활용 제주 로컬 웹서비스 MVP)_발표_v1.pptx'
if os.path.exists(out):
    os.remove(out)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(DECK):
        for f in files:
            p = os.path.join(base, f)
            z.write(p, os.path.relpath(p, DECK))
print('wrote', out, round(os.path.getsize(out) / 1e6, 2), 'MB')
