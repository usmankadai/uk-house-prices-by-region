import { useState, FormEvent } from "react";
import { REGION_NAMES } from "../data/prices";

interface Props {
  onResolve: (regionCode: string, regionName: string, postcode: string) => void;
}

// Reverse lookup: region name → EER13CD code
const NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(REGION_NAMES).map(([code, name]) => [name, code])
);

interface PostcodesResponse {
  status: number;
  result: {
    postcode: string;
    country: string;
    region: string | null;
  } | null;
  error?: string;
}

function resolveRegion(country: string, region: string | null): string | null {
  if (region && NAME_TO_CODE[region]) return NAME_TO_CODE[region];
  if (country === "Scotland") return "S15000001";
  if (country === "Wales") return "W08000001";
  return null; // Northern Ireland is not in the dataset
}

export function PostcodeSearch({ onResolve }: Props) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string>("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const pc = value.trim().replace(/\s+/g, "").toUpperCase();
    if (!pc) return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc)}`);
      const json: PostcodesResponse = await res.json();

      if (json.status !== 200 || !json.result) {
        setStatus("error");
        setMessage("Postcode not found. Try another.");
        return;
      }

      const code = resolveRegion(json.result.country, json.result.region);
      if (!code) {
        setStatus("error");
        setMessage(`Sorry — ${json.result.country} isn't in this dataset (the ONS index covers Great Britain).`);
        return;
      }

      const name = REGION_NAMES[code];
      onResolve(code, name, json.result.postcode);
      setStatus("idle");
      setMessage(`Showing ${name} (${json.result.postcode})`);
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Check your connection and try again.");
    }
  }

  return (
    <form className="postcode-search" onSubmit={handleSubmit}>
      <label htmlFor="postcode" className="visually-hidden">
        UK postcode
      </label>
      <div className="postcode-search__row">
        <input
          id="postcode"
          type="text"
          value={value}
          placeholder="Enter your postcode (e.g. SW1A 1AA)"
          onChange={(e) => setValue(e.target.value)}
          autoComplete="postal-code"
          spellCheck={false}
          aria-describedby="postcode-message"
        />
        <button type="submit" disabled={status === "loading" || !value.trim()}>
          {status === "loading" ? "…" : "Find my area"}
        </button>
      </div>
      <p
        id="postcode-message"
        className={`postcode-search__message ${status === "error" ? "is-error" : ""}`}
        role={status === "error" ? "alert" : undefined}
      >
        {message || "Powered by postcodes.io"}
      </p>
    </form>
  );
}
