"""템플릿 pptx 에서 쓸 장만 골라 순서대로 남긴 작업 폴더를 만든다.

사용: python3 prep.py
  ppt/templates/Slidesgo_Mobile_Banking_App_Pitch_Deck.pptx  →  ppt/work/deck/
장 고르기는 PPT_제작계획.md 6절 표를 따른다. 같은 장을 두 번 쓰면 복제한다.
"""
import os, re, shutil, sys, zipfile
from lxml import etree

W = os.path.dirname(os.path.abspath(__file__))
PPT = os.path.dirname(W)
SRC_PPTX = f'{PPT}/templates/Slidesgo_Mobile_Banking_App_Pitch_Deck.pptx'
RAW, DECK = f'{PPT}/work/raw', f'{PPT}/work/deck'

# 컷 → 템플릿 장 번호 (1부터). PPT_제작계획.md 6절
CUTS = [
    (1, 1,  '표지'),
    (2, 20, '흩어진 정보원 (Awards 6칸)'),
    (3, 25, '마감일이 숨어 있다 (큰 숫자)'),
    (4, 28, '같은 글이 세 번 (Timing 4칸)'),
    (5, 19, '학생들도 같은 말 (Reviews 인용)'),
    (6, 10, '관광 → 제주대 (Them/Us)'),
    (7, 15, '한 화면에 (폰 틀)'),
    (8, 29, '마감 순 + 마감일 출처 (큰 그림)'),
    (9, 14, '내 조건에 맞는 것만 (3칸)'),
    (10, 28, '서버·DB 없이 (Timing → 5단계)'),
    (11, 26, '학교 사이트 예절 (숫자 셋)'),
    (12, 16, '지금 들어오는 글 (Traction)'),
    (13, 6,  '시연 (화면 모음)'),
    (14, 27, '칭찬이 아니라 약속 (4칸)'),
    (15, 33, '마무리 (Thanks · 크레딧 유지)'),
]
RNS = 'http://schemas.openxmlformats.org/package/2006/relationships'
PNS = 'http://schemas.openxmlformats.org/presentationml/2006/main'
CTNS = 'http://schemas.openxmlformats.org/package/2006/content-types'
ns = {'p': PNS, 'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}


def unpack():
    if not os.path.exists(SRC_PPTX):
        sys.exit(f'템플릿이 없다: {SRC_PPTX}')
    shutil.rmtree(RAW, ignore_errors=True)
    os.makedirs(RAW)
    with zipfile.ZipFile(SRC_PPTX) as z:
        z.extractall(RAW)


def build_deck():
    shutil.rmtree(DECK, ignore_errors=True)
    shutil.copytree(RAW, DECK)
    shutil.rmtree(f'{DECK}/ppt/notesSlides', ignore_errors=True)
    sld = f'{DECK}/ppt/slides'
    tmp = f'{DECK}/ppt/_slides_old'
    os.rename(sld, tmp)
    os.makedirs(f'{sld}/_rels')

    for i, (cut, src, _) in enumerate(CUTS, start=1):
        shutil.copyfile(f'{tmp}/slide{src}.xml', f'{sld}/slide{i}.xml')
        rels = etree.parse(f'{tmp}/_rels/slide{src}.xml.rels')
        for r in list(rels.getroot()):
            if r.get('Type', '').endswith('/notesSlide'):
                rels.getroot().remove(r)
        rels.write(f'{sld}/_rels/slide{i}.xml.rels', xml_declaration=True, encoding='UTF-8', standalone=True)
    shutil.rmtree(tmp)

    # presentation.xml.rels: 장 관계를 새로 쓴다
    rp = f'{DECK}/ppt/_rels/presentation.xml.rels'
    rels = etree.parse(rp)
    root = rels.getroot()
    keep, n = [], 0
    for r in list(root):
        if r.get('Type', '').endswith('/slide'):
            root.remove(r)
        else:
            n = max(n, int(re.sub(r'\D', '', r.get('Id')) or 0))
    slide_rids = []
    for i in range(1, len(CUTS) + 1):
        n += 1
        rid = f'rId{n}'
        el = etree.SubElement(root, '{%s}Relationship' % RNS)
        el.set('Id', rid)
        el.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide')
        el.set('Target', f'slides/slide{i}.xml')
        slide_rids.append(rid)
    rels.write(rp, xml_declaration=True, encoding='UTF-8', standalone=True)

    # presentation.xml: sldIdLst 를 새 순서로
    pp = f'{DECK}/ppt/presentation.xml'
    pres = etree.parse(pp)
    lst = pres.getroot().find('p:sldIdLst', ns)
    for e in list(lst):
        lst.remove(e)
    for k, rid in enumerate(slide_rids):
        e = etree.SubElement(lst, '{%s}sldId' % PNS)
        e.set('id', str(256 + k))
        e.set('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id', rid)
    pres.write(pp, xml_declaration=True, encoding='UTF-8', standalone=True)

    # [Content_Types].xml: 쓰는 장만, 노트는 지움
    cp = f'{DECK}/[Content_Types].xml'
    ct = etree.parse(cp)
    r = ct.getroot()
    for o in list(r):
        pn = o.get('PartName') or ''
        if pn.startswith('/ppt/slides/slide') or pn.startswith('/ppt/notesSlides/'):
            r.remove(o)
    for i in range(1, len(CUTS) + 1):
        o = etree.SubElement(r, '{%s}Override' % CTNS)
        o.set('PartName', f'/ppt/slides/slide{i}.xml')
        o.set('ContentType', 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml')
    ct.write(cp, xml_declaration=True, encoding='UTF-8', standalone=True)


def prune_media():
    """쓰지 않는 그림을 지운다 (템플릿이 15MB 라 그대로 두면 무겁다)."""
    used = set()
    for base, _, files in os.walk(DECK):
        for f in files:
            if f.endswith('.rels'):
                for t in re.findall(r'Target="([^"]*media/[^"]+)"', open(os.path.join(base, f)).read()):
                    used.add(os.path.basename(t))
    media = f'{DECK}/ppt/media'
    gone = 0
    for f in os.listdir(media):
        if f not in used:
            os.remove(os.path.join(media, f))
            gone += 1
    return gone, len(used)


def pack(out):
    if os.path.exists(out):
        os.remove(out)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for base, _, files in os.walk(DECK):
            for f in files:
                p = os.path.join(base, f)
                z.write(p, os.path.relpath(p, DECK))
    return out


if __name__ == '__main__':
    unpack()
    build_deck()
    g, u = prune_media()
    print(f'장 {len(CUTS)}개 남김, 안 쓰는 그림 {g}개 지움 (쓰는 그림 {u}개)')
    print('작업 폴더:', DECK)
