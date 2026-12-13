# CLAUDE.md — 제주대 모아보기 (GitHub Pages maintenance)

HRA 20th cohort Team 1 기업실무 project "바이브코딩을 활용한 제주 로컬 웹서비스 MVP" (presented 12/12) is finished. **This repo now only maintains
the site https://rhombusbork.github.io/hra_companywork/** (user, 12/4). The next 기업실무 happens in `~/hra/working_system`.

## Task → doc

| Task | Read |
|---|---|
| Find removed files / the 12/12 final version (tag `final-1212`, branch `archive/1212-full`), per-edition source branches | `docs/유지_안내.md` '최종 배포와 전체 기록' |
| Site URLs, editions (`?v=…`), folders | `docs/유지_안내.md` '사이트 주소' |
| How it runs: collectors, Actions, data, certificates | `docs/유지_안내.md` '남긴 것과 돌아가는 방식' |
| Decision log (one dated line per change) | `제주_웹서비스_MVP/06_이어하기.md` |
| Collection design criteria, information sources | `제주_웹서비스_MVP/07_정보원_종합.md` |

## Rules

- **Public repo.** Never upload real names, contacts, student numbers, KakaoTalk captures or API keys. Keys only in GitHub Secrets.
  Final submissions live in `제주_웹서비스_MVP/결과물들/` (git-ignored; real names on covers).
- The school site's robots.txt blocks everything. Collect first pages only, 2–4 times a day, 2–3 s between requests, always link the original.
  Exception (11/29): scholarship/recruitment posts — to read eligibility, body plus up to two attachments, at most 6 new posts per run, each post once,
  never open result/list-of-names posts. Never store the original text.
- On connection failures: per request retry up to 3 times after 10/30/60 s; a host failing 3 times in a row is skipped for that run;
  failed boards retry once 90 s after the end; failed cells retry once 40 min later.
- `git pull` at start; commit and push right after edits (data commits arrive often).
