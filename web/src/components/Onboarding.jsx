// 처음 온 사람에게 세 단계로 묻는다: 1 나 → 2 볼 것 → 3 홈 화면.
// 고른 값은 이 브라우저에 저장되고, 다시 오면 묻지 않고 바로 홈. 언제든 설정에서 같은 카드로 바꿀 수 있다.
import { useEffect, useState } from "react";
import { useApp } from "./ctx.js";
import { ROOT } from "../lib/root.js";
import { track, onbVariant, onbIntro } from "../lib/metrics.js";
import { Step1, Step3, EligFields } from "./Setup.jsx";
import { CategoryCards, RestaurantCards, TileCards } from "./Cards.jsx";

// 12/2 피드백: "나에 대해"가 한 화면에 길게 이어져 있어 나눔 (학과 / 나의 조건)
const STEPS = [
  { t: "학과", lead: "학과를 고르면 학과 공지가 홈 맨 위에 떠요. 이름·학번은 묻지 않아요." },
  { t: "나의 조건", lead: "장학 공고의 소득분위·평점·학년 조건과 맞춰 볼 때 써요. 비워 두고 넘어가도 돼요." },
  { t: "볼 것", lead: "학과에 맞춰 골라 뒀어요. 그대로 넘어가도 되고, 빼거나 더 고를 수 있어요." },
  { t: "홈 화면", lead: "홈에 둘 칸과 표시를 골라요. 자리·크기는 홈에서 칸을 길게 눌러 바꿔요." },
];

// B 판: 질문 전에 받을 것을 먼저 보여 주는 한 장 (실제 화면 캡처, 예시 조건). 조사: 장식 그림보다 실제 화면이 효과
function Intro({ onStart, onSkip }) {
  return (
    <div className="onb onb-intro">
      <header className="onb-top">
        <span className="onb-brand">제주대 모아보기</span>
        <button className="btn link" data-act="skip" onClick={onSkip}>건너뛰고 둘러보기</button>
      </header>
      <h2 className="intro-h">조건 몇 개만 넣으면<br />나에게 맞는 장학만 골라 드려요</h2>
      <figure className="intro-shot">
        <img src={ROOT + "onb-schol.jpg"} width="640" height="572" alt="나에게 맞는 장학 12건. 곧 마감 D-3, 신청 가능한 장학마다 학적 재학, 직전 학기 평점 2.7 이상처럼 조건이 맞는지 ✓ 로 보여 주는 화면" />
        <figcaption>실제 화면 · 약학과 2학년 · 소득 9구간 · 평점 3.2 일 때의 예시</figcaption>
      </figure>
      <button className="btn primary intro-cta" data-act="intro-start" onClick={onStart}>시작하기 (4단계, 1분)</button>
      <p className="hint">학교 공지·학과 게시판·학식을 모아 보여 주는 비공식 사이트예요. 모든 글은 학교 원문으로 연결돼요.</p>
    </div>
  );
}

export function Onboarding() {
  const { D, draft, ui, setUi, finishOnboarding, skipOnboarding } = useApp();
  const step = ui.obStep || 0;
  const [v] = useState(onbVariant);
  const [intro, setIntro] = useState(() => onbIntro() && !ui.obStep);
  useEffect(() => { track("onbimg-" + v + "-view"); }, []);
  if (intro) return <Intro onStart={() => { track("onbimg-" + v + "-start"); setIntro(false); window.scrollTo(0, 0); }} onSkip={skipOnboarding} />;
  const go = (n) => { if (n > step) track("onb-step" + (n + 1)); setUi({ obStep: n }); window.scrollTo(0, 0); };
  return (
    <div className="onb">
      <header className="onb-top">
        <span className="onb-brand">제주대 모아보기</span>
        <button className="btn link" data-act="skip" onClick={skipOnboarding}>건너뛰고 둘러보기</button>
      </header>
      <div className="steps" aria-label={`${STEPS.length}단계 중 ${step + 1}단계`}>{STEPS.map((_, i) => <span key={i} className={i <= step ? "on" : ""} />)}</div>
      <div className="setup">
        <p className="onb-n mono">{step + 1} / {STEPS.length}</p>
        <h2>{STEPS[step].t}</h2>
        <p className="lead">{STEPS[step].lead}</p>
        {step === 0 && <Step1 />}
        {step === 1 && <EligFields />}
        {step === 2 && <PickStep />}
        {step === 3 && <><TileCards /><h3 className="pick-h">표시</h3><Step3 /></>}
        <div className="actions onb-actions">
          {step > 0 ? <button className="btn" onClick={() => go(step - 1)}>이전</button> : <span />}
          {step < STEPS.length - 1 ? <button className="btn primary" data-act="next" onClick={() => go(step + 1)}>{step === 1 && !Object.values(draft.me || {}).some((x) => x != null) ? "건너뛰기" : "다음"}</button>
            : <button className="btn primary" data-act="finish" onClick={finishOnboarding}>시작하기</button>}
        </div>
        {step === 0 && !draft.depts.length && <p className="hint">학과는 비워 둬도 돼요. 나중에 홈의 ‘학과 넣기’로 넣을 수 있어요.</p>}
      </div>
    </div>
  );
}

// 2단계: 골라 둔 것(기본 + 학과 추천)만 펼치고, 나머지는 '더 고르기'에 접어 둔다 (12/1, 처음 설정이 길다는 피드백)
function PickStep() {
  const { D, draft } = useApp();
  const [first] = useState(() => new Set(draft.cats));
  const rest = D.cfg.categories.filter((c) => !first.has(c.id) && (!c.dorm_only || draft.dorm)).length;
  return (
    <>
      <CategoryCards title="골라 둔 것" only={first} />
      {rest > 0 && (
        <details className="more-pick">
          <summary>더 고르기 <small>{rest}개 더 있어요</small></summary>
          <CategoryCards layer={1} title="모두에게 필요한 것" except={first} />
          <CategoryCards layer={2} title="내 학과와 가까운 것" except={first} />
          <CategoryCards layer={3} title="그 밖" except={first} />
        </details>
      )}
      <RestaurantCards />
    </>
  );
}
