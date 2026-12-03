// 나이·평점 고르기 (12/3, 책 P47 "입력은 고르기로"). 직접 쓰면 오타·범위 밖 값이 들어가서 목록에서 고르게 한다.
// 전에 직접 써 둔 값(예: 3.75)이 목록에 없으면 그 값도 한 줄 넣어 그대로 보이게 한다.

const AGES = Array.from({ length: 24 }, (_, i) => 17 + i); // 17~40
const GPAS = Array.from({ length: 46 }, (_, i) => Math.round((4.5 - i * 0.1) * 10) / 10); // 4.5~0.0

function Sel({ id, label, value, list, show, onPick }) {
  const opts = value != null && !list.includes(value) ? [value, ...list] : list;
  return (
    <select id={id} aria-label={label} value={value == null ? "" : String(value)} onChange={(e) => onPick(e.target.value === "" ? null : +e.target.value)}>
      <option value="">고르기</option>
      {opts.map((v) => <option key={v} value={String(v)}>{show(v)}</option>)}
    </select>
  );
}

export const AgeSelect = ({ id, value, onPick }) => (
  <Sel id={id} label="만 나이" value={value} list={AGES} show={(v) => (v >= 40 ? "만 40세 이상" : `만 ${v}세`)} onPick={onPick} />
);
export const GpaSelect = ({ id, value, onPick }) => (
  <Sel id={id} label="직전 학기 평점" value={value} list={GPAS} show={(v) => (Number.isInteger(v) ? v.toFixed(1) : String(v))} onPick={onPick} />
);
