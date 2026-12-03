# 제주대 정보 모아 보기 — 인수인계

HRA 20기 1조 기업실무 기획과제(바이브코딩 제주 로컬 웹서비스 MVP)를 이어서 할 사람을 위한 문서다. 2026-11-26 기준.

## 무엇을 만드나

제주대 공지는 본부, 학과, 생활관, 취업센터, 국제교류에 흩어져 있다. 장학금 공고는 일주일에 4건쯤 올라오는데 마감일은 제목이나 첨부 파일 안에만 있다. 학식은 식당마다 올리는 곳이 다르다.

그래서 이것들을 한 화면에 모은다. 학과·키워드·분류(장학, 행사 …)를 정해 두면 그에 맞는 글만, 마감이 가까운 순으로 보여 준다. 로그인은 없고, 관심사는 브라우저에 저장한다.

```
GitHub Actions (하루 몇 번) → 학교 게시판·식단 읽기 → JSON → GitHub Pages
브라우저: JSON 을 받아 관심사(브라우저 저장)로 거름
```

## 일정

| 날짜 | 할 일 |
|---|---|
| 12/07(월) 자정 | 제출: 서비스 기획서, MVP 링크나 캡처, 사용자 5명 이상 피드백 분석표, 개선 제안 |
| 12/12(토) | 발표 |

평가는 문제 정의의 명확성, MVP 기능의 적절성, 사용 편의성, 문제 해결 만족도, 재사용 의향으로 한다. 자세한 건 [00_과제_정리.md](제주_웹서비스_MVP/00_과제_정리.md).

## 지금까지 된 것 (11/26)

- 조사 5개와 종합: [07_정보원_종합.md](제주_웹서비스_MVP/07_정보원_종합.md)
- **수집기** [collector/collect.py](collector/collect.py): 본부 공지·생활관·국제교류·clip·약학대학·간호대학·jedaero·중앙도서관, 학식 3곳(백두관·6호관·사라). 받을 곳은 [collector/sources.json](collector/sources.json)
- **자동 갱신** [.github/workflows/collect.yml](.github/workflows/collect.yml): 하루 4번(07·12·17·22시) 수집 → 데이터 커밋 → Pages 다시 배포
- **화면** https://rhombusbork.github.io/hra_companywork/ (11/26 v1·v2 합침, 옛 /v2/ 는 여기로 넘어감). 제목을 누르면 상세 창, ★ 북마크 창. 처음엔 바로 홈, 학과는 "학과 넣기"로. `?dept=약학` 처럼 학과 링크
- 문서: 테스트 질문지(12), 피드백 분석표 틀(13), 서비스 기획서 초안(14), 개선 제안 초안(15)
- 남은 일 체크리스트: [11_남은_작업_계획.md](제주_웹서비스_MVP/11_남은_작업_계획.md)

알아 둘 사실이 몇 개 있다.

- 학교 사이트는 본부부터 학과까지 거의 다 같은 CMS(artpq)라서 목록 파서 하나로 대부분 읽힌다.
- 학교 서버가 중간 인증서를 보내지 않는다. [certs/](certs/) 의 중간 인증서를 시스템 루트와 합쳐 검증한다(07 5절). `verify=False` 는 쓰지 않는다.
- 학과가 본부 글을 다시 올리면 글 번호(seq)가 새로 붙는다. 수집기가 제목으로 묶어 본부 글에 "함께 게시"로 붙인다.
- 1호관 점심·저녁 메뉴는 인스타그램 이미지에만 있다. 직접 긁지 않고 링크만 둔다.
- jedaero 는 robots.txt 가 없어서(404) 3쪽까지 본다. 나머지 학교 사이트는 첫 페이지만.

## 수집기 돌리기

```
pip install -r collector/requirements.txt
python collector/collect.py                 # site/data 를 갱신
python collector/collect.py --cache /tmp/c  # 받은 원본을 저장해 두고 다시 받지 않음 (고칠 때)
```

- 학과를 늘리려면 `sources.json` 의 `departments` 에 `site/data/departments.json` 의 id 를 넣는다.
- 한 곳이 실패하거나 0건이면 그곳은 이전 데이터를 쓰고, 끝날 때 실패로 끝난다(Actions 가 메일을 보냄). 원인은 `items.json` 의 `sources.<id>.error`.
- 화면 보기: 저장소 맨 위에서 `python3 -m http.server` 후 `/site/`.

### 조원 PC 에서 학교 공지 자동 수집 (12/3)

학교 사이트는 GitHub 러너 같은 데이터센터 IP 를 끊어서, 학교 공지는 개인 PC 가 모은다.
이 저장소에서 **Claude Code(터미널·VS Code)를 열기만 하면** SessionStart 훅([collector/session_collect.sh](collector/session_collect.sh))이
3시간 넘게 아무도 안 모았을 때 뒤에서 [collector/pc_collect.sh](collector/pc_collect.sh) `--if-due` 를 돌리고 `main` 에 push 한다.

- 필요한 것: git(이 저장소 push 권한), bash(윈도우는 Git Bash), 파이썬 3.9 이상. 처음 한 번은 venv 를 만드느라 몇 분 걸린다.
- 작업 폴더는 건드리지 않는다 (`~/.local/share/hra_collect/wt` 에 따로 받은 사본에서 돈다). 기록은 `~/.local/share/hra_collect/session.log`.
- 웹 Claude Code(claude.ai/code)에서는 돌지 않는다. 끄려면 환경변수 `HRA_COLLECT=0`.
- AI 공고문 읽기는 하지 않는다 (사용자 PC 에서만).

## 화면 고치기 (React)

화면 소스는 `web/` 에 있다 (React + [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout)). `site/` 의 `index.html`·`assets/` 는 빌드 결과라 직접 고치지 않는다.

```
cd web
npm install
npm run dev     # 고치면서 보기 (site/data 를 그대로 씀)
npm run build   # main 브랜치(d 판)를 site/d/ 에 다시 만든다 → 커밋. 모든 판(원래·m1·c·d)은 web/build_editions.sh (12/2, CLAUDE.md '판 나눔')
```

- 홈은 칸(위젯) 그리드다. 사용자가 '홈 편집'(또는 칸 길게 누르기)으로 칸을 옮기고·크기를 바꾸고·숨기고·색과 모양을 고른다. 배치는 그 사람 브라우저(localStorage `jnu-moa-prefs-v1` 의 `home`)에만 저장된다.
- 칸 목록과 기본 배치: `web/src/lib/layout.js`. 칸 내용: `web/src/components/Tiles.jsx`. 글을 고르는 규칙: `web/src/lib/logic.js`.
- 칸 만드는 방법은 `.claude/skills/creating-dashboards` 스킬(ancoleman/ai-design-components, MIT)을 따랐다.
- 고친 뒤 `python tests/ui_check.py` 로 화면 시험.

## 다음 할 일

[11_남은_작업_계획.md](제주_웹서비스_MVP/11_남은_작업_계획.md) 의 "사용자(사람)가 해야 하는 것".

## 웹 Claude Code 준비

1. https://claude.ai/code 에서 이 저장소(`Rhombusbork/hra_companywork`)를 고른다.
2. **환경의 네트워크 접근을 바꿔야 한다.** 기본 환경은 학교 도메인을 막는다. 새 환경을 만들어 아래 도메인을 허용하거나 전체 허용으로 둔다.
   - `jejunu.ac.kr`, `*.jejunu.ac.kr` (본부·학과·생활관·도서관·jedaero 등 모두)
   - 2단계용: `jejuyouth.com`, `data.go.kr`, `*.data.go.kr`
   - `chefskiss.co.kr` 은 클라우드 IP 를 막아서 허용해도 403 이 난다.
3. 첫 프롬프트 예시:

```
CLAUDE.md 와 README.md, 제주_웹서비스_MVP/06_이어하기.md 를 읽고 지금 상태를 짧게 알려 줘.
그다음 07_정보원_종합.md 8절의 정할 것 중 아직 안 정해진 것을 하나씩 물어봐 줘.
```
