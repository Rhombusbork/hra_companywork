"""Claude 가 공고문을 읽고 쓴 결과(ai_queue/out/*.json)를 검사해서 site/data 에 넣는다. (12/1)

흐름 (.github/workflows/collect.yml):
  collect.py (AI_QUEUE=ai_queue) → 규칙으로 덜 읽힌 공고문 글자를 ai_queue/*.txt 로
  → claude-code-action (Claude 구독, CLAUDE_CODE_OAUTH_TOKEN) 이 읽고 ai_queue/out/<같은 이름>.json 을 씀
  → 이 파일: 칸 이름·값을 하나하나 검사해 맞는 것만 conditions.json 의 ai 에, 마감일은 items.json 에도.

공고문 글자는 남이 쓴 글이라 Claude 가 엉뚱한 것을 쓸 수 있다. 그래서 여기서 정해진 칸·범위만 받고 나머지는 버린다.
python collector/ai_merge.py [ai_queue]
"""
import json
import os
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("AI_DATA") or ROOT / "site" / "data")   # 시험할 때 다른 폴더
TODAY = datetime.now(timezone(timedelta(hours=9))).date()
MODEL_NOTE = "Claude (Actions, 구독)"


def _str(v, n):
    return " ".join(str(v).split())[:n] if isinstance(v, str) and v.strip() else None


def clean_cond(c):
    out = {}
    if not isinstance(c, dict):
        return out
    v = c.get("income_max")
    if isinstance(v, int) and not isinstance(v, bool) and 1 <= v <= 10:
        out["income_max"] = v
    v = c.get("gpa_min")
    if isinstance(v, (int, float)) and not isinstance(v, bool) and 1.0 <= float(v) <= 4.5:
        out["gpa_min"] = round(float(v), 2)
    v = c.get("year")
    if isinstance(v, list) and v and all(isinstance(x, int) and not isinstance(x, bool) and 1 <= x <= 6 for x in v):
        out["year"] = sorted(set(v))
    v = c.get("intl")
    if isinstance(v, bool):
        out["intl"] = v
    v = c.get("level")
    if isinstance(v, list) and v and all(x in ("학부", "대학원") for x in v) and len(set(v)) == 1:
        out["level"] = list(set(v))
    v = c.get("status")
    if isinstance(v, list) and v and all(x in ("재학", "휴학", "졸업예정", "신입") for x in v):
        out["status"] = sorted(set(v))
    v = c.get("gender")
    if v in ("여", "남"):
        out["gender"] = v
    v = c.get("age_max")
    if isinstance(v, int) and not isinstance(v, bool) and 15 <= v <= 60:
        out["age_max"] = v
    v = c.get("jeju")
    if v is True:
        out["jeju"] = True
    return out


def clean_one(o, posted):
    if not isinstance(o, dict):
        return None
    cond = clean_cond(o.get("cond"))
    ev_in = o.get("ev") if isinstance(o.get("ev"), dict) else {}
    ev = {k: _str(ev_in.get(k), 90) for k in cond if _str(ev_in.get(k), 90)}
    r = {"cond": cond, "ev": ev}
    dl = o.get("deadline")
    if isinstance(dl, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", dl):
        try:
            d = date.fromisoformat(dl)
            base = date.fromisoformat(posted) if posted else TODAY
            if base - timedelta(days=1) <= d <= base + timedelta(days=200):
                r["deadline"] = dl
                r["deadline_ev"] = _str(o.get("deadline_ev"), 90)
                st = o.get("apply_start")
                if isinstance(st, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", st):
                    try:
                        sd = date.fromisoformat(st)
                        if sd <= d and (d - sd).days <= 120:
                            r["apply_start"] = st
                    except ValueError:
                        pass
        except ValueError:
            pass
    summ = o.get("summary")
    if isinstance(summ, list):
        lines = [_str(x, 70) for x in summ[:3]]
        lines = [x for x in lines if x]
        if lines:
            r["summary"] = lines
    r["checked"] = TODAY.isoformat()
    r["by"] = MODEL_NOTE
    return r


def main(qdir):
    q = Path(qdir)
    outs = sorted((q / "out").glob("*.json")) if (q / "out").is_dir() else []
    cpath = DATA / "conditions.json"
    ipath = DATA / "items.json"
    cond = json.loads(cpath.read_text(encoding="utf-8"))
    items = json.loads(ipath.read_text(encoding="utf-8"))
    by_id = {it["id"]: it for it in items["items"]}
    ai = cond.setdefault("ai", {})
    n = n_dl = 0
    for p in outs:
        src = q / (p.stem + ".txt")
        if not src.exists():
            continue
        head = src.read_text(encoding="utf-8").split("\n", 1)[0]
        iid = head[4:].strip() if head.startswith("id: ") else None   # id 는 우리가 쓴 첫 줄에서 (Claude 가 쓴 값은 믿지 않음)
        if not iid or iid not in by_id:
            continue
        try:
            o = json.loads(p.read_text(encoding="utf-8")[:20000])
        except Exception as e:
            print(f"  AI {iid}: JSON 아님 {e}"[:120])
            continue
        r = clean_one(o, by_id[iid].get("date"))
        if not r:
            continue
        ai[iid] = r
        n += 1
        it = by_id[iid]
        if r.get("deadline") and not it.get("deadline"):
            it["deadline"], it["deadline_src"], it["deadline_ev"] = r["deadline"], "ai", r.get("deadline_ev")
            if r.get("apply_start"):
                it["apply_start"] = r["apply_start"]
            n_dl += 1
        print(f"  AI {iid}: {r['cond'] or '-'} 마감 {r.get('deadline') or '-'}")
    cpath.write_text(json.dumps(cond, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    if n_dl:
        ipath.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"AI 결과 {n}건 넣음 (파일 {len(outs)}개), 마감일 {n_dl}건")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "ai_queue")
