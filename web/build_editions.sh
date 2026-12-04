#!/usr/bin/env bash
# 판(버전)별로 다시 빌드해 site/ 에 모은다 (12/2).
#   site/          원래 판   ← 브랜치 ed-orig (D 시안 전 그대로, 고치지 않음)
#   site/m1/       a·b 판    ← 브랜치 ed-m1  (M1 디자인 + 마케팅 + 처음 설정 그림 A/B)
#   site/c/        c 판      ← 브랜치 ed-c   (원래 판 + 오늘 기능, 마케팅 없음)
#   site/d/        d 판      ← 브랜치 main   (c + 마케팅 기법)
#   site/e/        e 판      ← 브랜치 ed-e   (d + 12/2 밤 피드백, 21 문서)
#   site/f/        f 판      ← 브랜치 ed-f   (a·b + 12/2 밤 피드백)
#   site/g/        g 판      ← 브랜치 ed-g   (기본 판 + 12/2 피드백 전부 + 책 원칙, 22 문서)
#   site/h/        h 판      ← 브랜치 ed-h   (기본 판 + 12/2 피드백 전부 + 책 원칙 다시, g 없이, 23 문서. 12/4 색만 파란 계열)
#   site/c2/       c2 판     ← 브랜치 ed-c2  (i 판 + 첫 화면 큰 칸 여섯 개, 27 문서. 링크 ?v=c)
#   site/i/        i 판      ← 브랜치 ed-i   (h 판 + 12/4 파란 디자인 형식까지: 히어로·마감 세 칸·카드 그리드·보기 탭, 26 문서)
# 링크 (12/4 저녁~): 그냥 주소·?v=c·그 밖 → c2/ (기본), ?v=a → h/, ?v=b → i/ (맨 위 index.html 의 작은 넘김 스크립트). 다른 판은 폴더만 남음.
# data·아이콘·sw.js·onb-schol.jpg 는 맨 위 것을 모든 판이 같이 쓴다.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
WT="${TMPDIR:-/tmp}/jnu-moa-editions"
mkdir -p "$WT"
build() {   # build <브랜치> <ED>
  local br="$1" ed="$2" d="$WT/$1"
  if [ ! -d "$d/.git" ] && [ ! -f "$d/.git" ]; then git -C "$REPO" worktree add -q --force "$d" "$br"; else git -C "$d" checkout -q "$br" && git -C "$d" reset -q --hard "$br"; fi
  ln -sfn "$REPO/web/node_modules" "$d/web/node_modules"
  (cd "$d/web" && ED="$ed" npm run build >/dev/null) || { echo "✗ $br 빌드 실패" >&2; exit 1; }
}
# 원래 판: 그 브랜치의 빌드는 자기 site/ 에 낸다 → 맨 위로 복사
build ed-orig root
rm -rf "$REPO/site/assets"; cp -r "$WT/ed-orig/site/assets" "$REPO/site/assets"
python3 - "$WT/ed-orig/site/index.html" "$REPO/site/index.html" <<'PY'
import sys
s = open(sys.argv[1], encoding="utf-8").read()
# 12/4 사용자: c 판(c2, 파란 큰 칸)이 기본. 그냥 주소와 a·b 를 뺀 모든 ?v= 는 c2. ?v=a → h 판(색만), ?v=b → i 판(형식까지).
# 다른 판 폴더(site/m1·c·d·e·f·g)와 브랜치는 남겨 둠 (링크만 끊음. 되돌리려면 git 기록에서 12/4 전 넘김 줄을 다시 씀).
redirect = ('<script>(function(){var v="";try{v=(new URLSearchParams(location.search).get("v")||"").toLowerCase();}catch(e){}'
            'location.replace((v==="a"?"h/":v==="b"?"i/":"c2/")+location.search+location.hash);})();</script>')
s = s.replace("<head>", "<head>\n" + redirect, 1)
open(sys.argv[2], "w", encoding="utf-8").write(s)
PY
for pair in "ed-m1 m1" "ed-c c" "ed-e e" "ed-f f" "ed-g g" "ed-h h" "ed-i i" "ed-c2 c2"; do
  set -- $pair
  build "$1" "$2"
  rm -rf "$REPO/site/$2"; cp -r "$WT/$1/site/$2" "$REPO/site/$2"
done
(cd "$REPO/web" && ED=d npm run build >/dev/null)
# 판마다 manifest: 홈 화면에 추가하면 그 판으로 열리게 (맨 위 manifest 는 원래 판을 연다)
for ed in m1 c d e f g h i c2; do
  python3 - "$REPO/site/manifest.webmanifest" "$REPO/site/$ed" <<'PY'
import json, sys, re
m = json.load(open(sys.argv[1], encoding="utf-8")); d = sys.argv[2]
m["start_url"] = "./"; m["scope"] = "./"
for ic in m.get("icons", []):
    if not ic["src"].startswith(("http", "/", "../")): ic["src"] = "../" + ic["src"]
json.dump(m, open(d + "/manifest.webmanifest", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
p = d + "/index.html"; s = open(p, encoding="utf-8").read()
open(p, "w", encoding="utf-8").write(s.replace('href="../manifest.webmanifest"', 'href="manifest.webmanifest"'))
PY
done
echo "판 빌드 끝: site/ (기본) · site/m1 (a·b) · site/c · site/d · site/e · site/f · site/g · site/h · site/i · site/c2"
