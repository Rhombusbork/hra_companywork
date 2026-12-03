#!/usr/bin/env bash
# companywork 저장소가 GitHub(origin/main)보다 뒤처졌는지 확인하고, 뒤처졌으면 받아 온다.
# SessionStart / UserPromptSubmit 훅에서 부른다. 10분에 한 번만 fetch 한다.
# 출력은 Claude 에게 맥락으로 들어간다.
REPO="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
STAMP="$REPO/.git/.pull_check_stamp"
cd "$REPO" 2>/dev/null || exit 0

if [ "$1" != "force" ] && [ -f "$STAMP" ] && [ $(( $(date +%s) - $(stat -c %Y "$STAMP" 2>/dev/null || stat -f %m "$STAMP") )) -lt 600 ]; then
  exit 0
fi
touch "$STAMP"

timeout 20 git fetch -q origin 2>/dev/null || { echo "[companywork] GitHub fetch 실패 (네트워크?). pull 여부 확인 못 함."; exit 0; }

branch=$(git rev-parse --abbrev-ref HEAD)
behind=$(git rev-list --count HEAD..origin/main 2>/dev/null || echo 0)
ahead=$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)

if [ "$behind" -eq 0 ]; then
  [ "$ahead" -gt 0 ] && echo "[companywork] GitHub 와 같음, 다만 push 안 한 커밋 ${ahead}개 (브랜치 $branch)."
  exit 0
fi

who=$(git log --format='%an' HEAD..origin/main | sort | uniq -c | sort -rn | awk '{printf "%s %s개, ", $2, $1}')
latest=$(git log -1 --format='%ad %s' --date=format:'%m/%d %H:%M' origin/main)

if [ "$branch" = "main" ] && git pull -q --rebase --autostash origin main 2>/dev/null; then
  echo "[companywork] GitHub 에 새 커밋 ${behind}개가 있어 자동으로 pull 함 (${who%, }). 가장 최근: $latest"
else
  echo "[companywork] GitHub 보다 커밋 ${behind}개 뒤처짐 (${who%, }). 자동 pull 실패/보류 (브랜치 $branch). 작업 전에 직접 'git pull --rebase' 할 것. 가장 최근: $latest"
fi
