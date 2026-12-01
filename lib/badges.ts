// Badges are worked out from what a traveller has done, so they never drift out of sync.
export type BadgeIcon = "flag" | "pen" | "video" | "trophy" | "map" | "crown" | "footprints" | "circuit";

export interface Badge {
  key: string;
  name: string;
  detail: string;
  icon: BadgeIcon;
  tone: string; // Tailwind gradient
  earned: boolean;
  progress?: string; // "3 / 5" when not earned yet
}

export interface BadgeInput {
  checkins: number;
  states: number; // distinct states checked in
  stories: number;
  videoStories: number;
  completed: { slug: string; title: string; badgeName: string; tone: string }[];
  following: { slug: string; title: string; badgeName: string; tone: string; done: number; total: number }[];
}

export function badgesFor(i: BadgeInput): Badge[] {
  const n = i.completed.length;
  const general: Badge[] = [
    { key: "first-stop", name: "First stop", detail: "Checked in at a circuit stop", icon: "flag", tone: "from-amber-400 to-orange-500", earned: i.checkins >= 1 },
    { key: "storyteller", name: "Storyteller", detail: "Shared a trip story", icon: "pen", tone: "from-fuchsia-500 to-rose-500", earned: i.stories >= 1 },
    { key: "filmmaker", name: "Road filmmaker", detail: "Added a YouTube video to a story", icon: "video", tone: "from-red-500 to-rose-600", earned: i.videoStories >= 1 },
    { key: "wanderer", name: "Wanderer", detail: "Checked in at 10 places", icon: "footprints", tone: "from-teal-400 to-cyan-600", earned: i.checkins >= 10, progress: `${Math.min(i.checkins, 10)} / 10` },
    { key: "five-states", name: "Five-state rover", detail: "Checked in across 5 states", icon: "map", tone: "from-sky-400 to-indigo-500", earned: i.states >= 5, progress: `${Math.min(i.states, 5)} / 5` },
    { key: "trailblazer", name: "Trailblazer", detail: "Completed 3 circuits", icon: "crown", tone: "from-violet-500 to-fuchsia-500", earned: n >= 3, progress: `${Math.min(n, 3)} / 3` },
  ];
  const circuit: Badge[] = [
    ...i.completed.map((c) => ({ key: `circuit-${c.slug}`, name: c.badgeName, detail: `Completed ${c.title}`, icon: "trophy" as const, tone: c.tone, earned: true })),
    ...i.following
      .filter((f) => !i.completed.some((c) => c.slug === f.slug))
      .map((f) => ({ key: `circuit-${f.slug}`, name: f.badgeName, detail: `Complete ${f.title}`, icon: "circuit" as const, tone: f.tone, earned: false, progress: `${f.done} / ${f.total}` })),
  ];
  return [...circuit, ...general];
}
