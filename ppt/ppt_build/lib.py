from lxml import etree
import copy

P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
ns = {'p': P, 'a': A, 'r': R}
E = 914400

WHITE = 'FFFFFF'
PANEL = 'F7F7F7'
BLACK = '000000'
GREY = '8C8C8C'
DIM = '595959'

# 제주대 모아보기 사이트 색 (web/src/app.css). 12/12 기업실무 발표용.
NAVY = '042880'   # 기본
BLUE = '0E6FC1'
SKY = '049EDC'
TINT = 'E5F3FB'
LIGHT = 'A9D9F3'   # 어두운 바탕 위 보조 글씨 (SKY 는 바탕과 붙어 안 읽힌다)
ORANGE = 'F2711C'  # 강조. 한 장에 한 곳만
GREY2 = '5A6474'

FONT = 'Pretendard'
FONT_KW = 'Pretendard ExtraBold'
FONT_SB = 'Pretendard SemiBold'


def emu(v):
    return str(int(round(v * E)))


class Slide:
    def __init__(self, path):
        self.path = path
        self.tree = etree.parse(path)
        self.root = self.tree.getroot()
        self.sp = self.root.find('.//p:spTree', ns)
        self.next_id = max(int(e.get('id')) for e in self.root.iter('{%s}cNvPr' % P)) + 1

    def nid(self):
        i = self.next_id
        self.next_id += 1
        return i

    def get(self, name):
        """이름으로 도형을 찾는다. 묶음(grpSp) 안에 든 것도 찾는다."""
        tags = ('{%s}sp' % P, '{%s}pic' % P, '{%s}grpSp' % P, '{%s}cxnSp' % P, '{%s}graphicFrame' % P)
        for el in self.sp.iter():
            if el.tag in tags:
                c = el.find('./p:nvSpPr/p:cNvPr', ns)
                if c is None:
                    c = el.find('.//p:cNvPr', ns)
                if c is not None and c.get('name') == name:
                    return el
        raise KeyError(name)

    def names(self):
        """이 장에 있는 도형 이름을 모두 준다 (묶음 안까지). 템플릿을 열어 볼 때 쓴다."""
        out = []
        tags = ('{%s}sp' % P, '{%s}pic' % P, '{%s}grpSp' % P, '{%s}cxnSp' % P, '{%s}graphicFrame' % P)
        for el in self.sp.iter():
            if el.tag in tags:
                c = el.find('.//p:cNvPr', ns)
                if c is not None:
                    out.append((c.get('name'), el.tag.split('}')[1]))
        return out

    def sid(self, el):
        return int(el.find('.//p:cNvPr', ns).get('id'))

    def remove(self, *names):
        for n in names:
            el = self.get(n)
            el.getparent().remove(el)

    def move(self, name_or_el, x=None, y=None, w=None, h=None):
        el = self.get(name_or_el) if isinstance(name_or_el, str) else name_or_el
        xf = el.find('.//a:xfrm', ns)
        o = xf.find('a:off', ns)
        e = xf.find('a:ext', ns)
        if x is not None: o.set('x', emu(x))
        if y is not None: o.set('y', emu(y))
        if w is not None: e.set('cx', emu(w))
        if h is not None: e.set('cy', emu(h))
        return el

    # ---------- text ----------
    @staticmethod
    def _runs_xml(runs):
        """runs: list of paragraphs; each paragraph = (align, [ (text, size, color, font) ... ], lnspc)"""
        out = []
        for algn, rs, lnspc in runs:
            ppr = (f'<a:pPr algn="{algn}" indent="0" marL="0"><a:lnSpc><a:spcPct val="{lnspc}"/></a:lnSpc>'
                   f'<a:buNone/></a:pPr>')
            rr = ''
            for (t, sz, col, font) in rs:
                t = t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
                rr += (f'<a:r><a:rPr lang="ko-KR" altLang="en-US" sz="{int(sz*100)}" b="0" i="0" dirty="0">'
                       f'<a:solidFill><a:srgbClr val="{col}"/></a:solidFill>'
                       f'<a:latin typeface="{font}"/><a:ea typeface="{font}"/><a:cs typeface="{font}"/>'
                       f'</a:rPr><a:t xml:space="preserve">{t}</a:t></a:r>')
            out.append(f'<a:p>{ppr}{rr}</a:p>')
        return ''.join(out)

    def text(self, x, y, w, h, paras, anchor='t', name=None, wrap=True):
        """paras: list of (align, runs, lnspc) or a shortcut string tuple."""
        i = self.nid()
        name = name or f'Text {i}'
        xml = (f'<p:sp xmlns:p="{P}" xmlns:a="{A}"><p:nvSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
               f'<p:spPr><a:xfrm><a:off x="{emu(x)}" y="{emu(y)}"/><a:ext cx="{emu(w)}" cy="{emu(h)}"/></a:xfrm>'
               f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>'
               f'<p:txBody><a:bodyPr wrap="{"square" if wrap else "none"}" lIns="0" tIns="0" rIns="0" bIns="0" anchor="{anchor}" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>'
               f'{self._runs_xml(paras)}</p:txBody></p:sp>')
        el = etree.fromstring(xml)
        self.sp.append(el)
        return el

    def t1(self, x, y, w, h, s, size, color=WHITE, font=FONT, align='l', anchor='t', lnspc=100000, name=None):
        lines = s.split('\n')
        paras = [(align, [(ln, size, color, font)], lnspc) for ln in lines]
        return self.text(x, y, w, h, paras, anchor=anchor, name=name)

    def retext(self, name, s, size, color=WHITE, font=FONT, align=None, anchor=None, lnspc=100000):
        """Replace text of an existing template text box keeping its geometry."""
        el = self.get(name)
        tb = el.find('p:txBody', ns)
        bp = tb.find('a:bodyPr', ns)
        if anchor: bp.set('anchor', anchor)
        for k in ('tIns', 'bIns', 'lIns', 'rIns'):
            bp.set(k, '0')
        oldp = tb.find('a:p', ns)
        al = align or (oldp.find('a:pPr', ns).get('algn') if oldp is not None and oldp.find('a:pPr', ns) is not None else 'l') or 'l'
        for p_ in tb.findall('a:p', ns):
            tb.remove(p_)
        frag = etree.fromstring(f'<x xmlns:a="{A}">' + self._runs_xml([(al, [(ln, size, color, font)], lnspc) for ln in s.split('\n')]) + '</x>')
        for p_ in frag:
            tb.append(p_)
        return el

    # ---------- shapes ----------
    def shape(self, prst, x, y, w, h, fill=None, line=None, lw=2.0, dash=None, rot=0, adj=None, name=None,
              text=None, size=40, tcolor=BLACK, font=FONT, anchor='ctr', flipH=False):
        i = self.nid()
        name = name or f'{prst} {i}'
        fillx = f'<a:solidFill><a:srgbClr val="{fill}"/></a:solidFill>' if fill else '<a:noFill/>'
        if line:
            d = f'<a:prstDash val="{dash}"/>' if dash else ''
            lnx = f'<a:ln w="{int(lw*12700)}"><a:solidFill><a:srgbClr val="{line}"/></a:solidFill>{d}</a:ln>'
        else:
            lnx = '<a:ln><a:noFill/></a:ln>'
        av = ''.join(f'<a:gd name="{k}" fmla="val {v}"/>' for k, v in (adj or {}).items())
        rotx = f' rot="{int(rot*60000)}"' if rot else ''
        fl = ' flipH="1"' if flipH else ''
        if text is not None:
            body = (f'<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="{anchor}" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>'
                    + self._runs_xml([('ctr', [(ln, size, tcolor, font)], 100000) for ln in text.split('\n')]) + '</p:txBody>')
        else:
            body = ''
        xml = (f'<p:sp xmlns:p="{P}" xmlns:a="{A}"><p:nvSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
               f'<p:spPr><a:xfrm{rotx}{fl}><a:off x="{emu(x)}" y="{emu(y)}"/><a:ext cx="{emu(w)}" cy="{emu(h)}"/></a:xfrm>'
               f'<a:prstGeom prst="{prst}"><a:avLst>{av}</a:avLst></a:prstGeom>{fillx}{lnx}</p:spPr>{body}</p:sp>')
        el = etree.fromstring(xml)
        self.sp.append(el)
        return el

    def line(self, x1, y1, x2, y2, color=WHITE, lw=2.0, dash=None, head=None, name=None):
        i = self.nid()
        name = name or f'Line {i}'
        fh = ' flipH="1"' if x2 < x1 else ''
        fv = ' flipV="1"' if y2 < y1 else ''
        x, y = min(x1, x2), min(y1, y2)
        w, h = abs(x2 - x1), abs(y2 - y1)
        d = f'<a:prstDash val="{dash}"/>' if dash else ''
        he = f'<a:tailEnd type="{head}" w="med" len="med"/>' if head else ''
        xml = (f'<p:cxnSp xmlns:p="{P}" xmlns:a="{A}"><p:nvCxnSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>'
               f'<p:spPr><a:xfrm{fh}{fv}><a:off x="{emu(x)}" y="{emu(y)}"/><a:ext cx="{emu(w)}" cy="{emu(h)}"/></a:xfrm>'
               f'<a:prstGeom prst="line"><a:avLst/></a:prstGeom>'
               f'<a:ln w="{int(lw*12700)}"><a:solidFill><a:srgbClr val="{color}"/></a:solidFill>{d}{he}</a:ln></p:spPr></p:cxnSp>')
        el = etree.fromstring(xml)
        self.sp.append(el)
        return el

    def xmark(self, cx, cy, s, color, lw=2.0):
        h = s / 2
        return [self.line(cx - h, cy - h, cx + h, cy + h, color, lw), self.line(cx - h, cy + h, cx + h, cy - h, color, lw)]

    def plus(self, cx, cy, s, color, lw=2.0):
        h = s / 2
        return [self.line(cx - h, cy, cx + h, cy, color, lw), self.line(cx, cy - h, cx, cy + h, color, lw)]

    def to_front(self, el):
        self.sp.remove(el)
        self.sp.append(el)

    def group(self, els, name=None):
        """Wrap elements (already in spTree) into a p:grpSp so they animate together."""
        i = self.nid()
        name = name or f'Group {i}'
        xs, ys, xe, ye = [], [], [], []
        for el in els:
            xf = el.find('.//a:xfrm', ns)
            o, e = xf.find('a:off', ns), xf.find('a:ext', ns)
            x, y, w, h = int(o.get('x')), int(o.get('y')), int(e.get('cx')), int(e.get('cy'))
            xs.append(x); ys.append(y); xe.append(x + w); ye.append(y + h)
        X, Y, W, H = min(xs), min(ys), max(xe) - min(xs), max(ye) - min(ys)
        g = etree.fromstring(
            f'<p:grpSp xmlns:p="{P}" xmlns:a="{A}"><p:nvGrpSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
            f'<p:grpSpPr><a:xfrm><a:off x="{X}" y="{Y}"/><a:ext cx="{W}" cy="{H}"/><a:chOff x="{X}" y="{Y}"/><a:chExt cx="{W}" cy="{H}"/></a:xfrm></p:grpSpPr></p:grpSp>')
        pos = min(list(self.sp).index(el) for el in els)
        for el in els:
            self.sp.remove(el)
            g.append(el)
        self.sp.insert(pos, g)
        return g

    # ---------- animation ----------
    def builds(self, steps):
        """steps: list of lists of elements; each list appears on one click (Appear effect)."""
        for t in self.root.findall('p:timing', ns):
            self.root.remove(t)
        cid = [2]

        def n():
            cid[0] += 1
            return cid[0]
        pars = ''
        for step in steps:
            outer, inner = n(), n()
            eff = ''
            for k, el in enumerate(step):
                spid = self.sid(el)
                a, b = n(), n()
                kind = 'clickEffect' if k == 0 else 'withEffect'
                eff += (f'<p:par><p:cTn id="{a}" presetID="1" presetClass="entr" presetSubtype="0" fill="hold" nodeType="{kind}">'
                        f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr>'
                        f'<p:cTn id="{b}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
                        f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
                        f'</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set></p:childTnLst></p:cTn></p:par>')
            pars += (f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
                     f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{eff}</p:childTnLst></p:cTn></p:par>'
                     f'</p:childTnLst></p:cTn></p:par>')
        xml = (f'<p:timing xmlns:p="{P}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
               f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{pars}</p:childTnLst></p:cTn>'
               f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
               f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
               f'</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>')
        t = etree.fromstring(xml)
        clr = self.root.find('p:clrMapOvr', ns)
        clr.addnext(t)

    # ---------- 그림 (사이트 캡처) ----------
    def _rels_path(self):
        import os
        d, f = os.path.split(self.path)
        return os.path.join(d, '_rels', f + '.rels')

    def _add_image_rel(self, img_path):
        """media/ 에 그림을 넣고 이 장의 rels 에 걸어 rId 를 준다."""
        import os, shutil, re as _re
        rp = self._rels_path()
        rels = etree.parse(rp)
        RNS = 'http://schemas.openxmlformats.org/package/2006/relationships'
        root = rels.getroot()
        used = {r.get('Id') for r in root}
        n = 1
        while f'rId{n}' in used:
            n += 1
        rid = f'rId{n}'
        media = os.path.normpath(os.path.join(os.path.dirname(self.path), '..', 'media'))
        os.makedirs(media, exist_ok=True)
        ext = os.path.splitext(img_path)[1].lower()
        k = 1
        while os.path.exists(os.path.join(media, f'image_cap{k}{ext}')):
            k += 1
        name = f'image_cap{k}{ext}'
        shutil.copyfile(img_path, os.path.join(media, name))
        el = etree.SubElement(root, '{%s}Relationship' % RNS)
        el.set('Id', rid)
        el.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image')
        el.set('Target', f'../media/{name}')
        rels.write(rp, xml_declaration=True, encoding='UTF-8', standalone=True)
        return rid

    def picture(self, img_path, x, y, w, h, name=None, crop=None):
        """캡처를 장에 얹는다. crop=(l,t,r,b) 는 0~1 비율로 잘라낼 양."""
        rid = self._add_image_rel(img_path)
        i = self.nid()
        name = name or f'Capture {i}'
        if crop:
            l, t_, r_, b = (int(v * 100000) for v in crop)
            srcrect = f'<a:srcRect l="{l}" t="{t_}" r="{r_}" b="{b}"/>'
        else:
            srcrect = ''
        xml = (f'<p:pic xmlns:p="{P}" xmlns:a="{A}" xmlns:r="{R}">'
               f'<p:nvPicPr><p:cNvPr id="{i}" name="{name}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>'
               f'<p:blipFill><a:blip r:embed="{rid}"/>{srcrect}<a:stretch><a:fillRect/></a:stretch></p:blipFill>'
               f'<p:spPr><a:xfrm><a:off x="{emu(x)}" y="{emu(y)}"/><a:ext cx="{emu(w)}" cy="{emu(h)}"/></a:xfrm>'
               f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>')
        el = etree.fromstring(xml)
        self.sp.append(el)
        return el

    def swap_picture(self, name, img_path):
        """템플릿에 이미 있는 그림(목업 화면 등)의 알맹이만 캡처로 바꾼다. 자리·크기는 그대로."""
        import os, shutil
        el = self.get(name)
        blip = el.find('.//a:blip', ns)
        if blip is None:
            raise KeyError(f'{name} 은 그림이 아니다')
        rid = blip.get('{%s}embed' % R)
        rp = self._rels_path()
        rels = etree.parse(rp)
        for r in rels.getroot():
            if r.get('Id') == rid:
                tgt = r.get('Target')          # ../media/imageN.png
                dst = os.path.normpath(os.path.join(os.path.dirname(self.path), tgt))
                ext = os.path.splitext(img_path)[1].lower()
                if os.path.splitext(dst)[1].lower() != ext:
                    new = os.path.splitext(dst)[0] + ext
                    r.set('Target', os.path.splitext(tgt)[0] + ext)
                    rels.write(rp, xml_declaration=True, encoding='UTF-8', standalone=True)
                    os.remove(dst)
                    dst = new
                shutil.copyfile(img_path, dst)
                return el
        raise KeyError(f'{name} 의 rId {rid} 를 rels 에서 못 찾음')

    def set_fill(self, name, color):
        """템플릿 도형의 채우기 색을 바꾼다 (배경판 등)."""
        el = self.get(name)
        spPr = el.find('p:spPr', ns)
        for tag in ('a:solidFill', 'a:noFill', 'a:gradFill', 'a:blipFill', 'a:pattFill'):
            old = spPr.find(tag, ns)
            if old is not None:
                spPr.remove(old)
        frag = etree.fromstring(f'<a:solidFill xmlns:a="{A}"><a:srgbClr val="{color}"/></a:solidFill>')
        spPr.find('a:prstGeom', ns).addnext(frag)
        return el

    def fill_picture(self, name, img_path):
        """도형(둥근 사각형 등)의 채우기를 캡처 그림으로 바꾼다."""
        rid = self._add_image_rel(img_path)
        el = self.get(name)
        spPr = el.find('p:spPr', ns)
        for tag in ('a:solidFill', 'a:noFill', 'a:gradFill', 'a:blipFill', 'a:pattFill'):
            old = spPr.find(tag, ns)
            if old is not None:
                spPr.remove(old)
        frag = etree.fromstring(
            f'<a:blipFill xmlns:a="{A}" xmlns:r="{R}"><a:blip r:embed="{rid}"/>'
            f'<a:stretch><a:fillRect/></a:stretch></a:blipFill>')
        geom = spPr.find('a:prstGeom', ns)
        geom.addnext(frag)
        return el

    def phone_frame(self, x, y, w, name='Phone'):
        """목업이 통짜 그림이라 못 고칠 때 직접 그리는 휴대폰 틀. 화면 비는 390:844.
        돌려주는 (화면x, 화면y, 화면w, 화면h) 자리에 picture() 로 캡처를 얹는다."""
        h = w * 844 / 390
        pad = w * 0.035
        self.shape('roundRect', x - pad, y - pad, w + 2 * pad, h + 2 * pad,
                   fill=None, line=WHITE, lw=2.5, adj={'adj': 9000}, name=name + ' Frame')
        return (x, y, w, h)

    def save(self):
        self.tree.write(self.path, xml_declaration=True, encoding='UTF-8', standalone=True)
