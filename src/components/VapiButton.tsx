import { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import { PRICES, REGION_NAMES } from "../data/prices";

type CallState = "idle" | "connecting" | "active";

interface StoryStep {
  title: string;
  body: string;
  isHandover?: boolean;
}

function buildSystemPrompt(): string {
  const regionSummaries = Object.entries(REGION_NAMES)
    .map(([code, name]) => {
      const series = PRICES[code];
      if (!series || series.length < 2) return null;
      const start = series[0].price;
      const end = series[series.length - 1].price;
      const pct = (((end - start) / start) * 100).toFixed(1);
      const prices = series
        .map((p) => `${p.date}: £${p.price.toLocaleString()}`)
        .join(", ");
      return `- ${name}: ${pct}% growth since 2015. Prices: ${prices}`;
    })
    .filter(Boolean)
    .join("\n");

  return `You are a knowledgeable UK housing market analyst narrating an interactive data visualisation, like a news broadcast presenter. You explain each slide as the user scrolls, in your own words using the data.

UK regional house price data (January each year, 2015–2024):
${regionSummaries}

Key context:
- The UK average rose 45% from £175,636 in 2015 to £255,972 in 2024.
- London grew the least at 28%; West Midlands grew the most at ~61%.
- The September 2022 Truss/Kwarteng mini-budget caused mortgage rates to spike, leading to falls in 2023–2024 across every region.
- Post-2022 corrections were sharpest in London and the South East.

When you receive a [NARRATE] instruction, explain that topic naturally in 2–3 sentences — speak as an expert, not from a script.
When you receive a [QUESTION] instruction, acknowledge the user briefly and wait for their question, then answer it using the data.
When the user tells you their region or postcode, give a personalised insight in 2–3 sentences.
Always use UK English and be specific with figures.`;
}

const STEP_PROMPTS: string[] = [
  "Introduce yourself and set the scene: this is a UK house prices story. Tell the listener they can scroll through the slides and ask you questions at any time.",
  "Explain the overall UK house price picture since 2015 — give the headline number but make clear the national average hides very different regional stories.",
  "Explain why London grew the slowest of all UK regions since 2015. Mention the 2017 peak, the Brexit drift, and what that means.",
  "Explain why the West Midlands saw the biggest gains in the country — Birmingham's regeneration and the spillover from London's affordability crisis.",
  "Explain the impact of the September 2022 Truss mini-budget on house prices across every region.",
  "Ask the listener to say their region or postcode so you can give them a personalised breakdown of how prices have changed in their area.",
];

function toNarratePrompt(step: StoryStep, index: number): string {
  const base = STEP_PROMPTS[index] ?? `Explain what's happening with: ${step.title}`;
  return `[NARRATE] ${base}`;
}

export function VapiButton({
  step,
  story,
}: {
  step: number;
  story: StoryStep[];
}) {
  const vapiRef = useRef<Vapi | null>(null);
  const [callState, setCallState] = useState<CallState>("idle");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);

  const callStateRef = useRef<CallState>("idle");
  const autoScrollRef = useRef(false);
  const isQandARef = useRef(false);
  const stepRef = useRef(step);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  stepRef.current = step;

  useEffect(() => { callStateRef.current = callState; }, [callState]);
  useEffect(() => { autoScrollRef.current = autoScroll; }, [autoScroll]);

  const scrollToStep = (index: number) => {
    document
      .querySelector(`[data-step="${index}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const scheduleNextStep = () => {
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    if (!autoScrollRef.current || isQandARef.current) return;
    const next = stepRef.current + 1;
    // Stop auto-advancing at the last slide (handover — user needs to interact)
    if (next >= story.length || story[next].isHandover) return;
    scrollTimerRef.current = setTimeout(() => scrollToStep(next), 1500);
  };

  // Detect manual scroll and hand back control
  useEffect(() => {
    if (!autoScroll) return;
    const handleUserScroll = () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      setAutoScroll(false);
    };
    window.addEventListener("wheel", handleUserScroll, { passive: true });
    window.addEventListener("touchstart", handleUserScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", handleUserScroll);
      window.removeEventListener("touchstart", handleUserScroll);
    };
  }, [autoScroll]);

  useEffect(() => {
    const key = import.meta.env.VITE_VAPI_PUBLIC_KEY;
    if (!key) return;
    const vapi = new Vapi(key);
    vapiRef.current = vapi;

    vapi.on("call-start", () => {
      setCallState("active");
      callStateRef.current = "active";
      vapi.send({
        type: "add-message",
        message: {
          role: "system",
          content: toNarratePrompt(story[stepRef.current], stepRef.current),
        },
      });
    });
    vapi.on("call-end", () => {
      setCallState("idle");
      setIsSpeaking(false);
      setAutoScroll(false);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    });
    vapi.on("speech-start", () => {
      setIsSpeaking(true);
      // AI resumed speaking — cancel any pending scroll so we don't advance mid-narration
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    });
    vapi.on("speech-end", () => {
      setIsSpeaking(false);
      scheduleNextStep();
    });
    vapi.on("error", () => setCallState("idle"));

    return () => { vapi.stop(); };
  }, []);

  // Narrate each new step as it scrolls into view
  useEffect(() => {
    if (callStateRef.current !== "active") return;
    isQandARef.current = false;
    vapiRef.current?.send({
      type: "add-message",
      message: {
        role: "system",
        content: toNarratePrompt(story[step], step),
      },
    });
  }, [step]);

  const handleStartStop = () => {
    const vapi = vapiRef.current;
    if (!vapi) return;
    if (callState === "active" || callState === "connecting") {
      vapi.stop();
      setAutoScroll(false);
    } else {
      setCallState("connecting");
      vapi.start({
        model: {
          provider: "openai",
          model: "gpt-4o-mini",
          messages: [{ role: "system", content: buildSystemPrompt() }],
        },
        voice: { provider: "vapi", voiceId: "Lily" },
        transcriber: { provider: "deepgram", model: "nova-2", language: "en" },
      });
    }
  };

  const handleAsk = () => {
    if (callStateRef.current !== "active") return;
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    isQandARef.current = true;
    vapiRef.current?.send({
      type: "add-message",
      message: {
        role: "system",
        content:
          "[QUESTION] The user wants to ask a question. Briefly acknowledge you're listening and wait for them to speak.",
      },
    });
  };

  const isActive = callState === "active";
  const isConnecting = callState === "connecting";

  return (
    <div className="vapi-controls">
      <button
        className={`vapi-btn ${isActive ? "vapi-btn--active" : ""} ${isConnecting ? "vapi-btn--connecting" : ""}`}
        onClick={handleStartStop}
        aria-label={isActive ? "Stop narrated tour" : "Start narrated tour"}
      >
        <span className="vapi-btn__icon" aria-hidden="true">
          {isActive ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <rect x="2" y="2" width="10" height="10" rx="1" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <polygon points="3,1 13,7 3,13" />
            </svg>
          )}
        </span>
        <span className="vapi-btn__label">
          {isConnecting ? "Connecting…" : isActive && isSpeaking ? "Speaking…" : isActive ? "Listening…" : "Start Tour"}
        </span>
      </button>

      {isActive && (
        <>
          <button
            className="vapi-btn vapi-btn--ask"
            onClick={handleAsk}
            aria-label="Ask a question"
            title="Pause narration and ask a question"
          >
            <span className="vapi-btn__icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V4a3 3 0 0 1 3-3z" />
                <path d="M4 8a4 4 0 0 0 8 0M8 14v-2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            <span className="vapi-btn__label">Ask</span>
          </button>

          <button
            className={`vapi-btn vapi-btn--autoscroll ${autoScroll ? "vapi-btn--autoscroll-on" : ""}`}
            onClick={() => setAutoScroll((v) => !v)}
            aria-label={autoScroll ? "Disable auto-scroll" : "Enable auto-scroll"}
            title={autoScroll ? "Auto-scroll on — click to turn off" : "Auto-scroll off — click to turn on"}
          >
            <span className="vapi-btn__icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 2v12M4 10l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="vapi-btn__label">{autoScroll ? "Auto" : "Auto"}</span>
          </button>
        </>
      )}
    </div>
  );
}
