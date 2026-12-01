// 친구에게 보내기: 내 주전공을 담은 ?dept= 링크를 공유 창으로, 안 되면 복사 (12/1)
export function shareSite(D, P, setMsg) {
  const main = P.depts && P.depts[0] && D.deps.find((d) => d.id === P.depts[0]);
  const url = location.origin + location.pathname + (main ? "?dept=" + encodeURIComponent(main.id) : "");
  const text = main ? `제주대 공지·장학·학식 한곳에. ${main.name} 공지도 같이 떠요` : "제주대 공지·장학·학식 한곳에 모아 보는 사이트";
  const copy = () => {
    const ok = () => setMsg("링크를 복사했어요. 카톡에 붙여 넣어 보내세요.");
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, () => setMsg(url));
    else setMsg(url);
  };
  if (navigator.share) navigator.share({ title: "제주대 모아보기", text, url }).then(() => setMsg(""), (e) => { if (e && e.name !== "AbortError") copy(); });
  else copy();
}
