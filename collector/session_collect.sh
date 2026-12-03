#!/usr/bin/env bash
# SessionStart 훅 (2026-12-03): 이 저장소에서 Claude Code 를 열면, 학교 공지를 3시간 넘게 아무 PC 도 안 모았을 때
# 뒤에서 pc_collect.sh --if-due 를 돌린다. 사용자 PC 가 꺼져 있어도 조원 중 누가 Claude 를 열면 학교 공지가 채워지게.
# 학교 사이트는 데이터센터 IP(GitHub 러너)를 끊으므로 집·학교 인터넷인 개인 PC 에서만 의미가 있다.
#
# - 훅은 바로 끝난다 (수집은 뒤에서, 몇 분). 기록: ~/.local/share/hra_collect/session.log
# - 웹 Claude Code(클라우드)에서는 돌지 않는다. 시험하려면 HRA_COLLECT_REMOTE=1
# - 끄려면 HRA_COLLECT=0 (셸이나 .claude/settings.local.json 의 env)
# - AI 공고문 읽기(--ai)는 하지 않는다 (조원 Claude 사용량·남이 쓴 글자). 그건 사용자 PC 에서만.
[ "${HRA_COLLECT:-1}" = "0" ] && exit 0
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && [ -z "${HRA_COLLECT_REMOTE:-}" ] && exit 0
REPO="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
[ -f "$REPO/collector/pc_collect.sh" ] || exit 0
BASE="${HRA_COLLECT_DIR:-$HOME/.local/share/hra_collect}"
mkdir -p "$BASE" || exit 0
# 기록이 너무 커지지 않게
[ -f "$BASE/session.log" ] && [ "$(wc -c < "$BASE/session.log")" -gt 500000 ] && mv -f "$BASE/session.log" "$BASE/session.log.1"
HRA_REPO="$REPO" nohup bash "$REPO/collector/pc_collect.sh" --if-due >> "$BASE/session.log" 2>&1 < /dev/null &
exit 0
