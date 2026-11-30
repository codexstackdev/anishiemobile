import { File, Paths } from "expo-file-system";

const API = process.env.EXPO_PUBLIC_API_AI as string;

export type FanType = {
  type: string;
  emoji: string;
  summary: string;
  traits: string[];
  topGenres: string[];
  recommendation: string;
};

type FanInput = {
  title: string;
  genres?: string[];
  status: string;
  rating: number;
  year: number;
  episodeCount: number;
  currentEpisode: number;
};

type Saved = { month: string; result: FanType };

let fileRef: File | null = null;
const getFile = () => {
  if (!fileRef) fileRef = new File(Paths.document, "fan-type.json");
  return fileRef;
};

const monthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function daysUntilRefresh(): number {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Math.max(1, Math.ceil((nextMonth.getTime() - now.getTime()) / 86_400_000));
}

async function readSaved(): Promise<Saved | null> {
  try {
    const file = getFile();
    if (!file.exists) return null;
    const parsed = JSON.parse(await file.text());
    return parsed?.month && parsed?.result ? parsed : null;
  } catch {
    return null;
  }
}

function writeSaved(saved: Saved) {
  try {
    const file = getFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify(saved));
  } catch (error) {
    console.log("fan type save failed:", error);
  }
}

export async function peekFanType(): Promise<FanType | null> {
  const saved = await readSaved();
  return saved?.month === monthKey() ? saved.result : null;
}

export type FanTypeResult =
  | { status: "ready"; month: string; result: FanType; cached: boolean }
  | { status: "not-enough" | "error"; previous?: FanType };

export async function getFanType(
  list: FanInput[],
  force = false,
): Promise<FanTypeResult> {
  const month = monthKey();
  const saved = await readSaved();

  if (!force && saved?.month === month) {
    return { status: "ready", month, result: saved.result, cached: true };
  }

  const items = list
    .filter((a) => a.currentEpisode > 0 || a.status !== "Plan to watch")
    .map((a) => ({
      title: a.title,
      genres: a.genres ?? [],
      status: a.status,
      rating: a.rating,
      year: a.year,
      progress:
        a.episodeCount > 0
          ? Math.min(100, Math.round((a.currentEpisode / a.episodeCount) * 100))
          : 0,
    }));

  if (items.length < 3) return { status: "not-enough", previous: saved?.result };

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const json = await res.json();
    if (!json?.success) return { status: "error", previous: saved?.result };
    writeSaved({ month, result: json.result });
    return { status: "ready", month, result: json.result, cached: false };
  } catch (error) {
    console.log("fan type failed:", error);
    return { status: "error", previous: saved?.result };
  }
}