# -*- coding: utf-8 -*-
"""만든 pptx 를 열어 보기 전에 기계로 확인한다. (XML, 관계, 글자, 겹침 후보)"""
import os, re, sys, zipfile
from lxml import etree
W = os.path.dirname(os.path.abspath(__file__)); PPT = os.path.dirname(W)
path = sys.argv[1] if len(sys.argv) > 1 else f'{PPT}/work/HRA20_1조-기업실무(바이브코딩 활용 제주 로컬 웹서비스 MVP)_발표_v1.pptx'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
ns = {'p': P, 'a': A, 'r': R}
E = 914400
z = zipfile.ZipFile(path)
names = set(z.namelist())
bad = []
ct = etree.fromstring(z.read('[Content_Types].xml'))
declared = {o.get('PartName') for o in ct if o.get('PartName')}
pres = etree.fromstring(z.read('ppt/presentation.xml'))
sz = pres.find('p:sldSz', ns)
Wi, Hi = int(sz.get('cx')) / E, int(sz.get('cy')) / E
prels = {r.get('Id'): r.get('Target') for r in etree.fromstring(z.read('ppt/_rels/presentation.xml.rels'))}
order = [prels[e.get('{%s}id' % R)] for e in pres.find('p:sldIdLst', ns)]
print(f'{os.path.basename(path)} · {Wi:.2f}x{Hi:.2f}in · 장 {len(order)}개')
for i, tgt in enumerate(order, 1):
    part = 'ppt/' + tgt
    if part not in names:
        bad.append(f'{i}: 장 파일이 없다 {part}'); continue
    if '/' + part not in declared:
        bad.append(f'{i}: [Content_Types] 에 없다 {part}')
    x = z.read(part)
    try:
        root = etree.fromstring(x)
    except Exception as e:
        bad.append(f'{i}: XML 깨짐 {e}'); continue
    rels = {r.get('Id'): r.get('Target') for r in etree.fromstring(z.read(f'ppt/slides/_rels/{os.path.basename(part)}.rels'))}
    for rid in set(re.findall(r'r:(?:embed|link|id)="([^"]+)"', x.decode())):
        if rid not in rels:
            bad.append(f'{i}: rels 에 {rid} 없음')
        else:
            t = os.path.normpath(os.path.join('ppt/slides', rels[rid]))
            if not t.startswith('http') and t not in names:
                bad.append(f'{i}: 그림/관계 파일 없음 {t}')
    texts = [t for t in root.iter('{%s}t' % A) if (t.text or '').strip()]
    tree = root.find('.//p:cSld/p:spTree', ns)
    top = list(tree)
    empty = sum(1 for sp in top if sp.tag == '{%s}sp' % P
                and sp.find('.//a:t', ns) is not None and not ''.join(sp.itertext()).strip())
    # 화면 밖으로 나간 글상자
    out = 0
    for el in top:   # 묶음 안 도형은 좌표계가 달라 세지 않는다
        if el.tag in ('{%s}sp' % P, '{%s}pic' % P):
            xf = el.find('.//a:xfrm', ns)
            if xf is None: continue
            o, e = xf.find('a:off', ns), xf.find('a:ext', ns)
            if o is None or e is None: continue
            x0, y0 = int(o.get('x')) / E, int(o.get('y')) / E
            w, h = int(e.get('cx')) / E, int(e.get('cy')) / E
            if x0 < -0.1 or y0 < -0.1 or x0 + w > Wi + 0.1 or y0 + h > Hi + 0.1:
                out += 1
    eng = [t.text for t in texts if re.search(r'[A-Za-z]{4,}', t.text or '') and 'Slidesgo' not in t.text
           and 'github' not in t.text.lower() and 'Actions' not in t.text and 'JSON' not in t.text and 'Pages' not in t.text]
    print(f'  {i:2d}장 글 {len(texts):3d} · 빈 글상자 {empty} · 화면 밖 {out} · 영문 남음 {len(eng)}'
          + (f' → {eng[:2]}' if eng else ''))
print('문제:', bad if bad else '없음')
sys.exit(1 if bad else 0)
