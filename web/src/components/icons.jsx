// 선 하나 굵기, 한 색 아이콘
const S = ({ size = 18, sw = 1.8, children }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const Star = ({ on }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
  </svg>
);
export const Search = () => <S><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></S>;
export const Gear = () => (
  <S><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></S>
);
export const Clip = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M20 11.5l-8.3 8.3a5 5 0 0 1-7.1-7.1l8.7-8.7a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9" /></svg>
);
export const Grid = () => <S size={16}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></S>;
export const Dots = () => <S size={18} sw={2.4}><path d="M6 12h.01M12 12h.01M18 12h.01" /></S>;
export const Minus = () => <S size={14} sw={2.6}><path d="M6 12h12" /></S>;
export const Plus = () => <S size={16} sw={2.2}><path d="M12 6v12M6 12h12" /></S>;
export const Move = () => <S size={14} sw={2}><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" /></S>;

// 12/3 아래 탭 줄 아이콘
export const Bell = () => <S size={22}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></S>;
export const Cap = () => <S size={22}><path d="M2.5 9.5 12 5l9.5 4.5L12 14z" /><path d="M6.5 11.5V16c1.6 1.4 3.4 2 5.5 2s3.9-.6 5.5-2v-4.5" /></S>;
export const Cal = () => <S size={22}><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></S>;
export const Bowl = () => <S size={22}><path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z" /><path d="M9 4.5c-.8 1 .8 2 0 3M13 4.5c-.8 1 .8 2 0 3" /></S>;
export const Menu = () => <S size={22}><path d="M4.5 7h15M4.5 12h15M4.5 17h15" /></S>;
export const Key = () => <S size={17}><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8M16 7l2.5 2.5M14 9l2 2" /></S>;

// 12/4 c2 판 첫 화면 큰 아이콘
export const HomeI = () => <S size={22}><path d="M3.5 11 12 4l8.5 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5.5h4V20" /></S>;
export const BusI = ({ size = 22 }) => <S size={size}><rect x="4.5" y="3.5" width="15" height="14" rx="3" /><path d="M4.5 11h15M8 3.5v7.5M16 3.5v7.5" /><circle cx="8" cy="14.5" r="1" /><circle cx="16" cy="14.5" r="1" /><path d="M7 17.5V20M17 17.5V20" /></S>;
export const BuildingI = ({ size = 22 }) => <S size={size}><path d="M3 20.5h18" /><path d="M5 20.5V9l7-4.5L19 9v11.5" /><path d="M9 20.5v-4.5h6v4.5" /><path d="M8.5 12h1M14.5 12h1" /></S>;
export const BigI = ({ k }) => {   // 첫 화면 큰 칸 안쪽 그림 (선 굵게, 크게)
  const p = { size: 34 };
  return k === "notice" ? <S size={34} sw={1.9}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></S>
    : k === "scholar" ? <S size={34} sw={1.9}><path d="M2.5 9.5 12 5l9.5 4.5L12 14z" /><path d="M6.5 11.5V16c1.6 1.4 3.4 2 5.5 2s3.9-.6 5.5-2v-4.5" /></S>
    : k === "schedule" ? <S size={34} sw={1.9}><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /><path d="M8 14h2M12 14h2M8 17h2" /></S>
    : k === "meal" ? <S size={34} sw={1.9}><path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z" /><path d="M9 4.5c-.8 1 .8 2 0 3M13 4.5c-.8 1 .8 2 0 3" /></S>
    : k === "bus" ? <BusI {...p} /> : <BuildingI {...p} />;
};

export const Pencil = () => <S size={20}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></S>;
