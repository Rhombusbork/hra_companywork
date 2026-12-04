#!/usr/bin/env bash
# PC 수집 (2026-12-01 사용자 결정): 학교 사이트가 GitHub 러너 연결을 끊어서, 학교 공지·학식·학사일정·공고문 읽기는
# 사용자 PC 가 한다. 비서 엔진(~/personal_assistant/pa/hra_collect.py)이 하루 4번(07·12·17·22시 40분) 이 스크립트를 부른다.
# 엔진이 꺼져 있으면 WSL systemd 타이머(hra-collect.timer, 55분)가 --if-due 로 대신 부른다.
# 요청 규칙은 GitHub 때와 같다 (첫 페이지만, 요청 사이 2~3초, 하루 4번). GitHub 는 PC 가 5시간 안에 모았으면 건너뛰고,
# 아니면 학교 밖 정보원만 모은다 (SKIP_SCHOOL, .github/workflows/collect.yml).
#
#   collector/pc_collect.sh          수집만
#   collector/pc_collect.sh --ai     수집 + Claude 로 공고문 읽기 (비서 대시보드가 열려 있을 때만 엔진이 붙임)
#   collector/pc_collect.sh --if-due PC 가 3시간 안에 이미 모았으면 그냥 끝냄 (systemd 타이머가 씀. 엔진이 꺼져 있을 때 대신)
#
# 12/3: 조원 PC 에서도 돈다. 이 저장소에서 Claude Code 를 열면 SessionStart 훅(collector/session_collect.sh)이
# --if-due 로 뒤에서 부른다. 그래서 경로는 이 스크립트 위치에서 찾고, 맥(flock 없음)·윈도우 Git Bash(venv 가 Scripts/)도 맞춘다.
#
# 사용자 작업 폴더는 건드리지 않는다. 따로 둔 worktree 에서 origin/main 을 받아 돌리고 main 에 push 한다.
set -uo pipefail
REPO="${HRA_REPO:-$(cd "$(dirname "$0")/.." && pwd)}"
BASE="${HRA_COLLECT_DIR:-$HOME/.local/share/hra_collect}"
WT="$BASE/wt"
V="$BASE/venv"
AI="${1:-}"
mkdir -p "$BASE"
# 한 번에 하나만. flock 이 없으면(맥) 폴더 잠금, 2시간 넘은 잠금은 죽은 것으로 본다
if command -v flock >/dev/null; then
  exec 9>"$BASE/lock"
  flock -n 9 || { echo "이미 도는 중"; exit 0; }
else
  find "$BASE" -maxdepth 1 -name lock.d -mmin +120 -exec rmdir {} \; 2>/dev/null
  mkdir "$BASE/lock.d" 2>/dev/null || { echo "이미 도는 중"; exit 0; }
  trap 'rmdir "$BASE/lock.d" 2>/dev/null' EXIT
fi
echo "== PC 수집 $(date '+%m/%d %H:%M') ${AI} ($(git -C "$REPO" config user.name 2>/dev/null))"

# 파이썬: python3 이 없으면 python (윈도우). venv 안은 bin/ 또는 Scripts/
PY0=$(command -v python3 || command -v python) || { echo "파이썬이 없음"; exit 1; }
"$PY0" -c 'import sys; sys.exit(sys.version_info < (3, 9))' || { echo "파이썬 3.9 이상 필요"; exit 1; }
vpy() { [ -x "$V/bin/python" ] && echo "$V/bin/python" || echo "$V/Scripts/python"; }
[ -x "$(vpy)" ] || [ -x "$(vpy).exe" ] || "$PY0" -m venv "$V" || exit 1
VPY=$(vpy)
# GitHub 에 붙는 것도 가끔 끊긴다: 세 번까지
for i in 1 2 3; do git -C "$REPO" fetch -q origin main && break; [ $i = 3 ] && { echo "GitHub 에 못 붙음"; exit 1; }; sleep 20; done
if [ "$AI" = "--if-due" ]; then
  AI=""
  git -C "$REPO" show origin/main:site/data/items.json | "$PY0" -c '
import json, sys
from datetime import datetime, timezone, timedelta
d = json.load(sys.stdin)
at = d.get("generated_at")
sys.exit(0 if d.get("collector") == "pc" and at and datetime.now(timezone.utc) - datetime.fromisoformat(at) < timedelta(hours=3) else 1)
' && { echo "PC 가 3시간 안에 모았음 — 건너뜀"; exit 0; }
fi
[ -e "$WT/.git" ] || git -C "$REPO" worktree add -q --detach "$WT" origin/main || exit 1
cd "$WT" || exit 1
git fetch -q origin main && git reset -q --hard origin/main && git clean -fdq && rm -rf ai_queue || exit 1
"$VPY" -m pip -q install -r collector/requirements.txt || exit 1

export COLLECTOR_BY=pc
[ "$AI" = "--ai" ] && export AI_QUEUE=ai_queue
"$VPY" collector/collect.py
st=$?
# 순환버스 시간표 (12/4): 하루 한 번, 요청 하나. 못 받아도 수집 결과에는 영향 없음
"$VPY" collector/bus.py || true

n=$(ls ai_queue/*.txt 2>/dev/null | wc -l)
if [ "$AI" = "--ai" ] && [ "$n" -gt 0 ]; then
  # 공고문 글자는 남이 쓴 글이라 Claude 에게는 읽기와 ai_queue/out 쓰기만 준다 (Actions 와 같은 제한).
  # 끝나면 ai_queue 밖에서 바뀐 것은 되돌리고, ai_merge.py 가 정해진 칸·값만 받는다.
  echo "AI 줄: ${n}건"
  keep="$BASE/data_keep"; rm -rf "$keep"; cp -r site/data "$keep"; mkdir -p ai_queue/out
  CLAUDE="${CLAUDE_BIN:-$(command -v claude || ls -d "$HOME"/.vscode-server/extensions/anthropic.claude-code-*/resources/native-binary/claude 2>/dev/null | tail -1)}"
  if [ -n "$CLAUDE" ]; then
    timeout 900 "$CLAUDE" -p "collector/ai_prompt.md 를 읽고 그대로 따라라." --model sonnet --max-turns 60 \
      --allowedTools "Read,Glob,Edit(ai_queue/out/**)" \
      --disallowedTools "Bash,WebFetch,WebSearch,NotebookEdit,Task" > "$BASE/ai_last.log" 2>&1 \
      || echo "AI 읽기 실패 (수집 데이터는 그대로)"
  else
    echo "claude 를 못 찾음 — AI 읽기 건너뜀"
  fi
  git checkout -q -- . && git clean -fdq -e ai_queue
  rm -rf site/data && cp -r "$keep" site/data
  "$VPY" collector/ai_merge.py ai_queue || echo "AI 결과 넣기 실패 (수집 데이터는 그대로)"
fi
rm -rf ai_queue

git add site/data
if git diff --cached --quiet; then echo "바뀐 것 없음"; exit $st; fi
git commit -q -m "data: PC 수집 $(TZ=Asia/Seoul date '+%m/%d %H:%M')"
for i in 1 2 3; do
  # 사이에 GitHub(1호관·학교 밖)가 데이터를 올렸으면 이쪽 데이터를 우선한다
  git fetch -q origin main && git rebase -q -X theirs origin/main && git push -q origin HEAD:main && { echo "올림"; exit $st; }
  git rebase --abort 2>/dev/null; sleep 5
done
echo "push 실패"; exit 1
