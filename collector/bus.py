"""교내 순환버스 시간표 받기 (12/4 기능 세션). site/data/bus.json 을 만든다.

학교 순환버스 사이트(bus.jejunu.ac.kr, 로그인 없음)가 자기 화면에 쓰는 /api/config 한 번만 부른다.
시간표는 학기에 한 번쯤 바뀌므로 하루 한 번이면 된다: bus.json 이 오늘(한국 시간) 받은 것이면 요청하지 않는다.
학교 사이트라 PC 수집(pc_collect.sh)에서만 부른다 (GitHub 러너는 학교가 끊음). 못 받으면 옛 파일을 그대로 둔다.
화면 쪽 계산은 web/src/lib/bus.js (파일이 없으면 거기 넣어 둔 12/4 시간표를 씀).

    python collector/bus.py          오늘 이미 받았으면 건너뜀
    python collector/bus.py --force  그래도 받음
"""
import json
import sys
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
from collect import KST, NOW, NOW_S, OUT_DIRS, UA, ca_bundle  # noqa: E402

URL = "https://bus.jejunu.ac.kr/api/config"
PAGE = "https://bus.jejunu.ac.kr/"
TIME = r"^\d{2}:\d{2}$"


def valid(tables):
    import re
    if not isinstance(tables, dict) or not tables:
        return False
    for k, v in tables.items():
        if not re.match(r"^[AB]_\w+$", k) or not isinstance(v, list) or not all(isinstance(t, str) and re.match(TIME, t) for t in v):
            return False
    return any(len(v) for v in tables.values())


def main():
    force = "--force" in sys.argv
    out = OUT_DIRS[0] / "bus.json"
    if out.exists() and not force:
        try:
            old = json.loads(out.read_text(encoding="utf-8"))
            if old.get("fetched_at", "")[:10] == NOW.strftime("%Y-%m-%d"):
                print("bus: 오늘 이미 받음 — 건너뜀")
                return 0
        except ValueError:
            pass
    try:
        r = requests.get(URL, headers={"User-Agent": UA}, timeout=20, verify=ca_bundle())
        r.raise_for_status()
        j = r.json()
    except (requests.RequestException, ValueError) as e:
        print(f"bus: 못 받음 ({e}) — 옛 파일 그대로")
        return 0
    data = j.get("data") or {}
    tables = data.get("BUS_TIME_TABLE") or {}
    tables = tables.get("value", tables) if isinstance(tables, dict) else {}
    terms = data.get("TERM_GIJUN") or []
    if isinstance(terms, dict):
        terms = terms.get("value", [])
    if not valid(tables):
        print("bus: 시간표 모양이 다름 — 옛 파일 그대로")
        return 0
    terms = [{"start": t.get("start"), "end": t.get("end"), "term": t.get("term"), "text": t.get("text", "")}
             for t in terms if isinstance(t, dict) and t.get("start") and t.get("end") and t.get("term")]
    doc = {"fetched_at": NOW_S, "source": PAGE, "tables": tables, "terms": terms}
    for d in OUT_DIRS:
        (d / "bus.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"bus: 시간표 {', '.join(f'{k} {len(v)}' for k, v in tables.items())}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
