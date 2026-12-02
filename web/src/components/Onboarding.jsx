// 처음 온 사람에게 세 단계로 묻는다: 1 나 → 2 볼 것 → 3 홈 화면.
// 고른 값은 이 브라우저에 저장되고, 다시 오면 묻지 않고 바로 홈. 언제든 설정에서 같은 카드로 바꿀 수 있다.
import { useState } from "react";
import { useApp } from "./ctx.js";
import { track } from "../lib/metrics.js";
import { Step1, Step3, EligFields } from "./Setup.jsx";
import { CategoryCards, RestaurantCards, TileCards } from "./Cards.jsx";

// g 판 (피드백 F16): 4단계로 나눔. 학과 → 나의 조건(선택, 건너뛸 수 있음) → 볼 것 → 홈 화면. 위에 단계 표시
const STEPS = [
  { t: "학과", lead: "학과를 고르면 학과 공지가 홈 맨 위에 떠요. 이름·학번은 묻지 않아요." },
  { t: "나의 조건 (선택)", lead: "넣으면 장학금 중 신청할 수 있는 것만 골라 보여요. 건너뛰어도 되고, 나중에 설정에서 넣을 수 있어요.", optional: true },
  { t: "볼 것", lead: "학과에 맞춰 골라 뒀어요. 그대로 넘어가도 되고, 빼거나 더 고를 수 있어요." },
  { t: "홈 화면", lead: "홈에 둘 칸과 표시를 골라요. 자리·크기는 홈에서 칸을 길게 눌러 바꿔요." },
];
const LAST = STEPS.length - 1;

export function Onboarding() {
  const { D, draft, ui, setUi, finishOnboarding, skipOnboarding } = useApp();
  const step = ui.obStep || 0;
  const go = (n) => { if (n > step) track("onb-step" + (n + 1)); setUi({ obStep: n }); window.scrollTo(0, 0); };
  return (
    <div className="onb">
      <header className="onb-top">
        <span className="onb-brand">제주대 모아보기</span>
        <button className="btn link" data-act="skip" onClick={skipOnboarding}>건너뛰고 둘러보기</button>
      </header>
      <ol className="steps-named" aria-label={`${STEPS.length}단계 중 ${step + 1}단계`}>{STEPS.map((s, i) => <li key={i} className={i < step ? "done" : i === step ? "on" : ""} aria-current={i === step ? "step" : undefined}><span className="mono">{i + 1}</span>{s.t.replace(" (선택)", "")}</li>)}</ol>
      <div className="setup">
        <h2>{STEPS[step].t}</h2>
        <p className="lead">{STEPS[step].lead}</p>
        {step === 0 && <Step1 />}
        {step === 1 && <EligFields />}
        {step === 2 && <PickStep />}
        {step === 3 && <><TileCards /><h3 className="pick-h">표시</h3><Step3 /></>}
        <div className="actions onb-actions">
          {step > 0 ? <button className="btn" onClick={() => go(step - 1)}>이전</button> : <span />}
          {STEPS[step].optional && <button className="btn link" data-act="skip-step" onClick={() => go(step + 1)}>넣지 않고 다음</button>}
          {step < LAST ? <button className="btn primary" data-act="next" onClick={() => go(step + 1)}>다음</button>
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
