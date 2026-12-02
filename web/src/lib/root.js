// 판(버전)마다 다른 폴더에 빌드해도 데이터·아이콘은 사이트 맨 위(site/)의 것을 같이 쓴다 (12/2).
// 맨 위 폴더에서 돌면 "", 하위 폴더(site/m1, site/c, site/d)에서 돌면 "../". 빌드 때 vite.config 가 정한다.
export const ROOT = import.meta.env.VITE_ROOT || "";
