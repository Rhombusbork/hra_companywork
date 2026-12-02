// 학식 판: 학교 '오늘의 식단' 창처럼 [식당 고르기] → [끼니 탭] → [메뉴 상자] 하나씩만 보여 준다.
// 홈 칸(작게 접힘)과 학식 화면(날짜 넘기기까지)에서 같이 쓴다.
import { useEffect, useMemo, useState } from "react";
import { useApp } from "./ctx.js";
import { mealInfo, cleanMenu, defaultMealIndex, mealLink, siteLabel, mealStartDay, mainIndex, openState, HOURS, slotNow } from "../lib/meals.js";
import { mdw, WD, diffDays } from "../lib/util.js";

export function useFavRest() {
  const { D, P, update } = useApp();
  const list = P.rest.filter((id) => D.meals.restaurants[id]);
  const fav = list.includes(P.mealFav) ? P.mealFav : list[0];
  const setFav = (id) => update((p) => { p.mealFav = id; });
  return { list, fav, setFav };
}

export function MealBoard({ day, compact, hPx, noRestPick }) {
  const { D, L } = useApp();
  const { list, fav, setFav } = useFavRest();
  const r = fav && D.meals.restaurants[fav];
  const iso = day || L.T;
  const meals = (r && r.days[iso]) || [];
  const [tab, setTab] = useState(null);
  // 식당·날짜가 바뀌면 시간에 맞는 끼니로 돌아간다
  // 오늘이 아닌 날(내일 등)은 첫 끼니부터
  const def = useMemo(() => defaultMealIndex(meals, iso === L.T ? null : 0), [fav, iso, meals.length]);
  useEffect(() => { setTab(null); }, [fav, iso]);
  const cur = tab == null || tab >= meals.length ? def : tab;
  const m = meals[cur];
  const info = m && mealInfo(m);
  const menu = m ? cleanMenu(m.menu) : [];
  const mi = mainIndex(menu);
  const roomy = !compact || (hPx || 0) >= 250;
  const link = mealLink(r, m);
  // 1호관: 점심·저녁은 그날 인스타에 올라온다. 아직 없으면 그날 메뉴 공지(메뉴판 그림)와 인스타로
  const lateSlots = r && r.link_insta && iso >= L.T && !meals.some((x) => mealInfo(x).slot > 0);
  const notice = r && r.notice && r.notice[iso];
  const [board, setBoard] = useState(false);

  if (!list.length) return <p className="empty">설정에서 학식 식당을 골라 주세요.</p>;
  return (
    <div className={"mealb" + (compact ? " compact" : "")}>
      {!noRestPick && <div className="mb-rest">
        {compact ? (
          <label className="mb-select">
            <span className="sr">식당</span>
            <select value={fav} onChange={(e) => setFav(e.target.value)} onClick={(e) => e.stopPropagation()} aria-label="자주 가는 식당">
              {list.map((id) => <option key={id} value={id}>{D.meals.restaurants[id].label}</option>)}
            </select>
          </label>
        ) : (
          <div className="seg mb-seg" role="tablist" aria-label="식당">
            {list.map((id) => <button key={id} role="tab" aria-selected={id === fav} className={id === fav ? "on" : ""} onClick={() => setFav(id)}>{D.meals.restaurants[id].label}</button>)}
          </div>
        )}
      </div>}
      {noRestPick && r && <h3 className="mg-h mb-picked">{r.label} 식단</h3>}
      {meals.length ? (
        <>
          <div className="mb-tabs" role="tablist" aria-label="끼니">
            {meals.map((x, i) => {
              const inf = mealInfo(x);
              return <button key={i} role="tab" aria-selected={i === cur} className={i === cur ? "on" : ""} onClick={() => setTab(i)}>{inf.label}</button>;
            })}
          </div>
          <div className="mb-box" role="tabpanel">
            {(() => { const o = openState(fav, info.slot, iso === L.T); return o ? <span className={"mb-open" + (o.open ? " on" : "")}>{o.label}</span> : null; })()}
            <b className="mb-main">{menu[mi] || "메뉴 없음"}</b>
            {roomy && menu.length > 1 && <p className="mb-rest-list">{menu.filter((_, i) => i !== mi).join(" , ")}</p>}
            {(info.tags.length > 0 || link) && (
              <p className="mb-tags">
                {info.tags.filter((t) => t !== "인스타").map((t) => <em key={t} className="mt-tag">{t === "천원" ? "천원의 아침밥" : t}</em>)}
                {link && <a className="meal-src" href={link.href} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>{link.label}</a>}
              </p>
            )}
            {m.note && !/천원|인스타/.test(m.note) && <small className="mb-note">{m.note}</small>}
          </div>
          {(lateSlots || notice) && (
            <p className="mb-later">
              {lateSlots && <>점심·저녁은 그날 인스타에 올라와요.{" "}</>}
              {notice && <button className="btn link mb-board" onClick={(e) => { e.stopPropagation(); setBoard(true); }}>메뉴판 보기</button>}{" "}
              {lateSlots && <a href={r.link_insta} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>인스타 ↗</a>}
            </p>
          )}
          {board && notice && <InstaSheet url={notice} title={`${r.label} ${mdw(iso)} 메뉴판`} onClose={() => setBoard(false)} />}
        </>
      ) : (
        <p className="empty mb-empty">
          {r.stale ? <>{r.stale_note} <a href={r.fallback} target="_blank" rel="noopener">업체 게시판</a></>
            : r.link_only ? <>{r.link_note} <a href={r.source} target="_blank" rel="noopener">업체 사이트</a></>
            : `${mdw(iso)}은 식단이 없어요.`}
        </p>
      )}
    </div>
  );
}

// 식당 여러 곳 한눈에 (12/1): 고른 식당마다 그 날 지금 끼니(오늘이 아니면 점심)의 메인 한 줄. 누르면 그 식당으로
export function MealGlance({ day, onPick }) {
  const { D, L } = useApp();
  const { list, fav, setFav } = useFavRest();
  const iso = day || L.T;
  const want = iso === L.T ? slotNow() : 1;
  return (
    <ul className="meal-glance">
      {list.map((id) => {
        const r = D.meals.restaurants[id];
        const meals = (r && r.days[iso]) || [];
        const m = meals[defaultMealIndex(meals, want)];
        const menu = m ? cleanMenu(m.menu) : [];
        const info = m && mealInfo(m);
        const o = info && openState(id, info.slot, iso === L.T);
        return (
          <li key={id} className={id === fav ? "on" : ""}>
            <button onClick={(e) => { e.stopPropagation(); setFav(id); onPick && onPick(id); }}>
              <span className="mg-rest">{r.label}{info && <small> {info.label}</small>}</span>
              <span className="mg-main">{menu.length ? menu[mainIndex(menu)] : r.link_insta && iso >= L.T ? "점심·저녁은 그날 인스타에" : "식단 없음"}</span>
              {o && <small className={"mb-open" + (o.open ? " on" : "")}>{o.label}</small>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// 인스타 게시물(메뉴판 그림)을 사이트 안에서 본다. 인스타 공식 퍼가기 주소(/embed)를 iframe 으로.
// 누른 사람만 불러온다 (인스타 쪽 스크립트·쿠키가 모두에게 붙지 않게). 그림은 우리 저장소에 받지 않는다.
export function InstaSheet({ url, title, onClose }) {
  const src = url.replace(/\/?(\?.*)?$/, "/") + "embed/";
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="insta-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="is-box" onClick={(e) => e.stopPropagation()}>
        <div className="is-head">
          <b>{title}</b>
          <a href={url} target="_blank" rel="noopener">인스타에서 ↗</a>
          <button className="btn link" aria-label="닫기" onClick={onClose}>✕</button>
        </div>
        <iframe src={src} title={title} loading="lazy" allowTransparency="true" scrolling="yes" />
        <small className="is-foot">업체(쉐프스키스) 인스타그램 게시물을 인스타 퍼가기로 보여 줘요.</small>
      </div>
    </div>
  );
}

// 학식 화면: 날짜 넘기기 + 판
export function MealPage() {
  const { D, L } = useApp();
  const { fav, list } = useFavRest();
  const [day, setDay] = useState(() => mealStartDay(L.T));
  const r = fav && D.meals.restaurants[fav];
  const days = r ? Object.keys(r.days).sort() : [];
  const prev = days.filter((d) => d < day).pop(), next = days.find((d) => d > day);
  const [y, m] = day.split("-");
  return (
    <section className="card meal-page">
      <div className="mp-date">
        <span className="mp-ym mono">{y}.{m}</span>
        <button className="mp-nav" aria-label="이전 날" disabled={!prev} onClick={() => prev && setDay(prev)}>‹</button>
        <b className="mp-d">{+day.slice(8)}<small>({WD[new Date(day + "T12:00:00Z").getUTCDay()]})</small>{day !== L.T && <em className="mp-rel">{diffDays(day, L.T) === 1 ? "내일" : diffDays(day, L.T) === -1 ? "어제" : ""}</em>}</b>
        <button className="mp-nav" aria-label="다음 날" disabled={!next} onClick={() => next && setDay(next)}>›</button>
        {day !== L.T && <button className="btn link" onClick={() => setDay(L.T)}>오늘</button>}
        {r && <a className="mp-src" href={r.source} target="_blank" rel="noopener">{siteLabel(r.source)}</a>}
      </div>
      {/* 식당 고르기는 '식당 한눈에' 한 곳에서만 (12/2 밤: 한눈에 목록과 식당 단추 줄이 같은 일을 두 번) */}
      {list.length > 1 && <><h3 className="mg-h">식당 한눈에 <small>누르면 아래에 그 식당 식단</small></h3><MealGlance day={day} /></>}
      <MealBoard day={day} noRestPick={list.length > 1} />
      {r && HOURS[fav] && <small className="mg-hours">{r.label} 운영 시간: {HOURS[fav].note}</small>}
    </section>
  );
}
