"""18 기업실무 텍스트(.md) → 제출용 hwpx. (2026-12-01)

1) 18 을 hra-write 원고 형식으로 바꾸고 (`[ Ⅰ. … ]` → #, `1.` → ##, `1)` → ###, `①` → ####, 표는 그대로)
2) ~/hra/text 의 hra-write 로 기업실무 틀(다른 조의 _수정본.hwpx)에 입히고
3) hra-fix fix 로 서식을 맞춘다.

결과 hwpx 와 원고는 _private/제출/ 에 둔다 (git 제외: 표지에 이름이 들어감).
표지의 조원·담당교수는 공개 저장소에 적지 않으므로 _private/제출/표지.txt 에서 읽는다 (없으면 빈칸 표시).
  표지.txt 예:  조원: 약학과 2학년 ○○○; 경영학과 3학년 ○○○
               발표자: ○○○
               담당교수: ○○○ 교수님

python 제출/make_hwpx.py            # 18 이 바뀔 때마다 다시 돌리면 된다
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "제주_웹서비스_MVP" / "18_기업실무_텍스트_초안.md"
OUT = ROOT / "_private" / "제출"
TEXT = Path.home() / "hra" / "text"
TEMPLATE = TEXT / "output" / "HRA20_3조-기업실무(카페영업활성화)_수정본.hwpx"
NAME = "HRA20_1조-기업실무(바이브코딩 활용 제주 로컬 웹서비스 MVP)"
META = {
    "제목": "바이브코딩을 활용한 제주 로컬 웹서비스 MVP",
    "소속": "HRA 20기 1조",
    "조원": "(조원)",
    "발표자": "(발표자)",
    "담당교수": "(담당교수)",
    "발표일": "2026. 12. 12. (토)",
}


def inline(s):
    s = re.sub(r"\*\*(.+?)\*\*", r"\1", s)
    s = re.sub(r"`([^`]+)`", r"\1", s)
    s = re.sub(r"\[([^\]]+)\]\((?:[^)]+)\)", r"\1", s)
    return s


FIG_DIRS = [Path.home() / "hra/companywork/제주_웹서비스_MVP/결과물들/텍스트_그림", ROOT / "ppt/work/shots"]


def fig(name):
    for d in FIG_DIRS:
        if (d / name).exists():
            return d / name
    raise FileNotFoundError(name)


def convert(md):
    out, body = [], False
    for raw in md.splitlines():
        s = raw.rstrip()
        m = re.match(r"^\[\s*([ⅠⅡⅢⅣⅤⅥ]\.\s*.+?)\s*\]$", s.strip())
        if m:
            body = True
            out += ["", "# " + m[1]]
            continue
        if not body:
            continue
        t = s.strip()
        if not t or t == "---":
            out.append("")
            continue
        if t.startswith("|"):
            out.append(inline(t))
            continue
        m = re.match(r"^\[그림:\s*(.+?)\s*\|\s*(.+?)\s*\]$", t)
        if m:  # 본문 그림: hra-write 의 [그림: 파일, 파일 | 설명]. 파일은 FIG_DIRS 에서 찾아 절대 경로로
            out += ["", "[그림: " + ", ".join(str(fig(x.strip())) for x in m[1].split(",")) + " | " + m[2] + "]", ""]
            continue
        t = inline(t)
        if t.startswith("출처:") or t.startswith("출처 :"):
            out.append("> " + t)
        elif re.match(r"^\d+\.\s", t):
            out += ["", "## " + t]
        elif re.match(r"^\d+\)\s", t):
            out += ["", "### " + t]
        elif re.match(r"^[①-⑳]", t):
            out += ["", "#### " + t]
        else:
            out.append(t)
    return "\n".join(out) + "\n"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    meta = dict(META)
    cover = OUT / "표지.txt"
    if cover.exists():
        for line in cover.read_text(encoding="utf-8").splitlines():
            k, _, v = line.partition(":")
            if k.strip() in meta and v.strip():
                meta[k.strip()] = v.strip()
    head = "---\n" + "".join(f"{k}: {v}\n" for k, v in meta.items()) + "---\n"
    ms = OUT / (NAME + ".md")
    ms.write_text(head + convert(SRC.read_text(encoding="utf-8")), encoding="utf-8")
    raw = OUT / (NAME + ".hwpx")
    py = TEXT / ".venv" / "bin" / "python"
    subprocess.run([str(py), "-m", "hra_text.write", str(TEMPLATE), str(ms), "-o", str(raw)], cwd=TEXT, check=True)
    subprocess.run([str(TEXT / ".venv" / "bin" / "hra-fix"), "fix", str(raw), "-o", str(OUT)], check=True)
    print("원고:", ms)
    print("제출본:", OUT / (NAME + "_수정본.hwpx"))


if __name__ == "__main__":
    sys.exit(main())
