import { useEffect, useRef, useState } from "react";
import { Map } from "./components/Map";
import { LineChart } from "./components/LineChart";
import { PostcodeSearch } from "./components/PostcodeSearch";
import { VapiButton } from "./components/VapiButton";

interface Step {
  region: string;
  title: string;
  body: string;
  isIntro?: boolean;
  isHandover?: boolean;
}

const STORY: Step[] = [
  {
    region: "UK",
    title: "UK House Prices: Find Your Area",
    body: "How average property prices have changed by region since 2015. Scroll to explore — then look up your postcode.",
    isIntro: true,
  },
  {
    region: "UK",
    title: "A regional story",
    body: "Since 2015, average UK house prices have risen by 45% — from £176,000 to £256,000. But that single number hides a story of regional winners and losers.",
  },
  {
    region: "E15000007", // London
    title: "London grew slowest",
    body: "The capital rose just 28% — less than half the gains in some northern regions. London's prices peaked in 2017, drifted sideways through Brexit, and have only recently begun to recover.",
  },
  {
    region: "E15000005", // West Midlands
    title: "The West Midlands led the country",
    body: "Up 61% — driven by Birmingham's regeneration and the spillover from London's affordability crisis. Cheaper regions have seen the largest gains.",
  },
  {
    region: "UK",
    title: "Then the mini-budget hit",
    body: "In September 2022, the Truss/Kwarteng mini-budget sent mortgage rates soaring. Every region — fast-growing or slow — recorded a fall in 2024.",
  },
  {
    region: "UK",
    title: "Now find your area",
    body: "How has the average price in your postcode changed since 2015?",
    isHandover: true,
  },
];

export default function App() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [userLocked, setUserLocked] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  // Active region: hover wins, then user click/postcode, then story-driven
  const active = hovered ?? userLocked ?? STORY[step].region;

  const stepRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = Number((e.target as HTMLElement).dataset.step);
            setStep(idx);
            // When the story moves on, drop any user lock so the narrative wins again
            setUserLocked(null);
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    stepRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="app">
      <section className="scrolly" aria-label="Scroll-driven story">
        <div className="scrolly__steps">
          {STORY.map((s, i) => (
            <article
              key={i}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              data-step={i}
              className={`step ${step === i ? "is-active" : ""}`}
            >
              <div
                className={`step__card ${s.isIntro ? "step__card--intro" : ""}`}
              >
                {s.isIntro ? <h1>{s.title}</h1> : <h2>{s.title}</h2>}
                <p>{s.body}</p>
                {s.isHandover && (
                  <PostcodeSearch onResolve={(code) => setUserLocked(code)} />
                )}
              </div>
            </article>
          ))}
        </div>

        <div className="scrolly__graphic" aria-hidden={false}>
          <div className="scrolly__graphic-inner" style={{ position: "relative" }}>
            <Map
              active={active}
              onHover={setHovered}
              onClick={setUserLocked}
            />
            <LineChart regionCode={active} />
            <div className="vapi-wrapper">
              <VapiButton step={step} story={STORY} />
            </div>
          </div>
        </div>
      </section>

      <footer>
        <p>
          Data:{" "}
          <a
            href="https://landregistry.data.gov.uk/app/ukhpi"
            target="_blank"
            rel="noreferrer"
          >
            HM Land Registry / ONS UK House Price Index
          </a>
          . Postcodes via{" "}
          <a href="https://postcodes.io" target="_blank" rel="noreferrer">
            postcodes.io
          </a>
          . Built with React + D3 (d3-geo, d3-scale, d3-shape, d3-array).
        </p>
      </footer>
    </div>
  );
}
