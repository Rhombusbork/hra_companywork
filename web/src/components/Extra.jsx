// 12/4 c2 판: 첫 화면 큰 칸 중 '버스'·'단과대' 화면
import { useApp } from "./ctx.js";
import { Header, Footer } from "./Chrome.jsx";
import { PageHead } from "./Views.jsx";

// 교내 순환버스 실시간 위치. 학교 페이지(bus.jejunu.ac.kr, 로그인 없음)를 그대로 띄운다.
// 그 페이지는 다른 사이트 안에 띄우는 걸 막지 않는다(12/4 확인). 위치 데이터 API 는 다른 사이트 호출을 허용하지 않아 직접 그리지 않는다.
const BUS_URL = "https://bus.jejunu.ac.kr/";
export function BusView() {
  return (
    <>
      <Header />
      <PageHead title="버스" desc="교내 순환버스(A·B)가 지금 어디 있는지 학교 실시간 화면을 그대로 보여 줘요" />
      <div className="bus-frame">
        <iframe src={BUS_URL} title="제주대 교내 순환버스 실시간 위치" loading="lazy" referrerPolicy="no-referrer" />
      </div>
      <p className="bus-foot">
        <a className="btn" href={BUS_URL} target="_blank" rel="noopener">새 창에서 크게 보기 ↗</a>
        <span>학교가 운영하는 화면이에요. 안 보이면 새 창으로 열어 주세요.</span>
      </p>
      <Footer />
    </>
  );
}

// 단과대: 지금은 자리만, 내 단과대 하나만 (사용자 12/4: "자리만. 그리고 내 단과대만 나오게").
// 단과대별 사이트는 조에서 나중에 넣는다.
export function CollegeView() {
  const { L } = useApp();
  const b = L.myBoards()[0];
  const college = b ? b.college || b.label : null;
  return (
    <>
      <Header />
      <PageHead title="단과대" desc="내 단과대 소식과 사이트를 모아 보여 줄 자리예요" />
      <section className="college-card">
        {college ? (
          <>
            <p className="cc-k">내 단과대</p>
            <h3 className="cc-name">{college}</h3>
            <p className="cc-soon">단과대 사이트를 곧 넣을 예정이에요.</p>
          </>
        ) : (
          <>
            <p className="cc-soon">학과를 넣으면 내 단과대가 여기에 떠요.</p>
            <a className="btn primary" href="#dept">학과 넣기</a>
          </>
        )}
      </section>
      <Footer />
    </>
  );
}
