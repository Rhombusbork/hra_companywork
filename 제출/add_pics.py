"""제출 hwpx 의 '[그림: a.png, b.png | 설명]' 문단을 실제 그림(가운데, 글자처럼 취급)과 설명 줄로 바꾼다. (2026-12-08)

hra-write 는 고전 소개 표 안의 그림만 바꿀 수 있어서, 본문 그림은 hra-fix 뒤에 이 스크립트로 넣는다.
그림 파일은 아래 DIRS 에서 찾는다. 휴대폰 화면(세로가 긴 것)은 높이 85mm, 넓은 화면은 너비 150mm.

python 제출/add_pics.py <수정본.hwpx>     # 같은 파일을 고쳐 쓴다
"""
import copy
import random
import re
import struct
import sys
import zipfile
from pathlib import Path

from lxml import etree

HP = "http://www.hancom.co.kr/hwpml/2011/paragraph"
HC = "http://www.hancom.co.kr/hwpml/2011/core"
OPF = "http://www.idpf.org/2007/opf/"
NS = {"hp": HP, "hc": HC, "opf": OPF}
DECL = b'<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'
ROOT = Path(__file__).resolve().parent.parent
DIRS = [Path.home() / "hra/companywork/제주_웹서비스_MVP/결과물들/텍스트_그림", ROOT / "ppt/work/shots"]
MM = 283.465  # hwp 단위 / mm
CENTER_PARA = "3"  # 틀 header.xml 의 가운데 정렬 문단 모양

PIC = f"""<hp:pic xmlns:hp="{HP}" xmlns:hc="{HC}" id="0" zOrder="0" numberingType="PICTURE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="0" reverse="0"><hp:offset x="0" y="0"/><hp:orgSz width="0" height="0"/><hp:curSz width="0" height="0"/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="0" centerY="0" rotateimage="1"/><hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="0" y="0"/><hc:pt2 x="0" y="0"/><hc:pt3 x="0" y="0"/></hp:imgRect><hp:imgClip left="0" right="0" top="0" bottom="0"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="0" dimheight="0"/><hc:img binaryItemIDRef="" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:effects/><hp:sz width="0" widthRelTo="ABSOLUTE" height="0" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:shapeComment>그림입니다.</hp:shapeComment></hp:pic>"""


def q(t):
    p, n = t.split(":")
    return "{%s}%s" % (NS[p], n)


def png_size(data):
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    return struct.unpack(">II", data[16:24])


def find(name):
    for d in DIRS:
        if (d / name).exists():
            return d / name
    raise FileNotFoundError(name)


def make_pic(iid, w, h, cw, ch):
    pic = etree.fromstring(PIC)
    ow, oh = w * 75, h * 75
    pic.set("id", str(random.randint(10**9, 2 * 10**9)))
    pic.set("instid", str(random.randint(10**8, 10**9)))
    pic.find(q("hp:orgSz")).attrib.update(dict(width=str(ow), height=str(oh)))
    for t in ("hp:curSz", "hp:sz"):
        pic.find(q(t)).attrib.update(dict(width=str(cw), height=str(ch)))
    pic.find(q("hp:rotationInfo")).attrib.update(dict(centerX=str(cw // 2), centerY=str(ch // 2)))
    pic.find(q("hp:renderingInfo")).find(q("hc:scaMatrix")).attrib.update(dict(e1=f"{cw / ow:.6f}", e5=f"{ch / oh:.6f}"))
    r = pic.find(q("hp:imgRect"))
    for n, (x, y) in zip(("pt0", "pt1", "pt2", "pt3"), ((0, 0), (ow, 0), (ow, oh), (0, oh))):
        r.find(q("hc:" + n)).attrib.update(dict(x=str(x), y=str(y)))
    pic.find(q("hp:imgClip")).attrib.update(dict(right=str(ow), bottom=str(oh)))
    pic.find(q("hp:imgDim")).attrib.update(dict(dimwidth=str(ow), dimheight=str(oh)))
    pic.find(q("hc:img")).set("binaryItemIDRef", iid)
    return pic


def main(path):
    path = Path(path)
    z = zipfile.ZipFile(path)
    infos = z.infolist()
    files = {i.filename: z.read(i.filename) for i in infos}
    z.close()
    sec = etree.fromstring(files["Contents/section0.xml"])
    hpf = etree.fromstring(files["Contents/content.hpf"])
    manifest = hpf.find(q("opf:manifest"))
    n_img = n_fig = 0
    pat = re.compile(r"^\[그림:\s*(.+?)\s*\|\s*(.+?)\s*\]$")
    for p in list(sec.iter(q("hp:p"))):
        text = "".join(t.text or "" for t in p.iter(q("hp:t"))).strip()
        m = pat.match(text)
        if not m:
            continue
        names = [x.strip() for x in m[1].split(",")]
        run0 = p.find(q("hp:run"))
        char = run0.get("charPrIDRef")
        img_p = copy.deepcopy(p)
        for r in img_p.findall(q("hp:run")):
            img_p.remove(r)
        img_p.set("paraPrIDRef", CENTER_PARA)
        run = etree.SubElement(img_p, q("hp:run"))
        run.set("charPrIDRef", char)
        for k, name in enumerate(names):
            data = find(name).read_bytes()
            w, h = png_size(data)
            if h / w > 1.3:  # 휴대폰 화면
                ch = round(85 * MM); cw = round(ch * w / h)
            else:
                cw = round(150 * MM); ch = round(cw * h / w)
            n_img += 1
            iid = f"image{n_img}"
            href = f"BinData/{iid}.png"
            files[href] = data
            it = etree.SubElement(manifest, q("opf:item"))
            it.attrib.update({"id": iid, "href": href, "media-type": "image/png", "isEmbeded": "1"})
            if k:
                t = etree.SubElement(run, q("hp:t")); t.text = "  "
            run.append(make_pic(iid, w, h, cw, ch))
        n_fig += 1
        cap = copy.deepcopy(p)
        cap.set("paraPrIDRef", CENTER_PARA)
        ts = list(cap.iter(q("hp:t")))
        ts[0].text = f"그림 {n_fig}. {m[2]}"
        for t in ts[1:]:
            t.text = ""
        parent = p.getparent()
        i = parent.index(p)
        parent.remove(p)
        parent.insert(i, cap)
        parent.insert(i, img_p)
    st = manifest.find(q("opf:item") + "[@id='settings']")
    if st is not None:
        manifest.append(st)
    files["Contents/section0.xml"] = DECL + etree.tostring(sec, encoding="UTF-8")
    files["Contents/content.hpf"] = DECL + etree.tostring(hpf, encoding="UTF-8")
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as o:
        o.writestr(zipfile.ZipInfo("mimetype"), files.pop("mimetype"), compress_type=zipfile.ZIP_STORED)
        order = [i.filename for i in infos if i.filename in files] + [n for n in files if n not in {i.filename for i in infos}]
        for n in order:
            o.writestr(n, files[n])
    print(f"그림 {n_fig}개 자리, 이미지 {n_img}장 넣음 -> {path.name}")


if __name__ == "__main__":
    main(sys.argv[1])
