import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 판(버전)별 빌드 (12/2): 사이트 맨 위(site/)는 원래 판, 하위 폴더는 site/m1(a·b), site/c, site/d.
// 이 브랜치(ed-c)는 c 판이다. 그냥 npm run build 하면 site/c 에 낸다.
// 모든 판을 다시 만들려면 web/build_editions.sh.
// 하위 폴더 판은 데이터·아이콘을 맨 위 것(../data, ../icons)을 쓴다 (src/lib/root.js 의 ROOT).
// 상대 경로(base "./")라서 GitHub Pages 하위 주소(/hra_companywork/)에서도 그대로 돈다.
const ED = process.env.ED || "j";   // 이 브랜치(ed-j)는 j 판: i 판 + 홈을 대시보드로 (creating-dashboards 스킬: KPI·칸 격자·홈 편집, 12/4)
const SUB = ED !== "root";
// index.html 의 %VITE_ROOT% 와 코드의 import.meta.env.VITE_ROOT 둘 다 이 값을 쓴다
process.env.VITE_ROOT = process.argv.includes("build") && SUB ? "../" : "";
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: "./",
  publicDir: command === "serve" ? "../site" : false,
  build: { outDir: SUB ? `../site/${ED}` : "../site", emptyOutDir: SUB, assetsDir: "assets", sourcemap: false },
}));
