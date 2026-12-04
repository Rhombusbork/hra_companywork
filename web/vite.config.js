import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 판(버전)별 빌드 (12/2): 사이트 맨 위(site/)는 원래 판, 하위 폴더는 site/m1(a·b), site/c, site/d.
// 이 브랜치(ed-c)는 c 판이다. 그냥 npm run build 하면 site/c 에 낸다.
// 모든 판을 다시 만들려면 web/build_editions.sh.
// 하위 폴더 판은 데이터·아이콘을 맨 위 것(../data, ../icons)을 쓴다 (src/lib/root.js 의 ROOT).
// 상대 경로(base "./")라서 GitHub Pages 하위 주소(/hra_companywork/)에서도 그대로 돈다.
const ED = process.env.ED || "d2";   // 이 브랜치(ed-d2)는 d2 판(링크 ?v=d): c 판 + 공지를 펼치는 판으로(12/4). 아래 설명은 c 판: i 판 + 첫 화면 큰 칸 여섯 개(공지·장학·일정·학식·버스·단과대), 27 문서
const SUB = ED !== "root";
// index.html 의 %VITE_ROOT% 와 코드의 import.meta.env.VITE_ROOT 둘 다 이 값을 쓴다
process.env.VITE_ROOT = process.argv.includes("build") && SUB ? "../" : "";
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: "./",
  publicDir: command === "serve" ? "../site" : false,
  build: { outDir: SUB ? `../site/${ED}` : "../site", emptyOutDir: SUB, assetsDir: "assets", sourcemap: false },
}));
