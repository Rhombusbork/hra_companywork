import { ROOT } from "./lib/root.js";
import { createRoot } from "react-dom/client";
import "./app.css";
import "./home.css";
import "./h.css";
import "./jeju.css";
import "./aura.css";
import "./blue.css";
import "./dash.css";
import App from "./App.jsx";
import { initMetrics } from "./lib/metrics.js";

initMetrics();

// 안드로이드 크롬의 '앱 설치' 창: 화면이 뜨기 전에 올 수 있어서 미리 받아 둔다 (홈의 '홈 화면에 추가' 버튼이 씀)
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.__bip = e; window.dispatchEvent(new Event("bip-ready")); });

createRoot(document.getElementById("app")).render(<App />);

if ("serviceWorker" in navigator) navigator.serviceWorker.register(ROOT + "sw.js").catch(() => {});
