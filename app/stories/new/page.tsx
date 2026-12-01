import { requireUser } from "@/lib/auth";
import { StoryForm } from "../StoryForm";
import { storyFormChoices } from "../form-data";

export const metadata = { title: "Write a story · Camper India" };

export default async function NewStory({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const { circuits, vans } = await storyFormChoices(user.id);
  const circuitId = circuits.find((c) => c.id === Number(sp.circuit))?.id ?? null;
  const vanId = vans.find((v) => v.id === Number(sp.van))?.id ?? null;
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Share your trip</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Write a story</h1>
        <p className="mt-2 max-w-2xl text-stone-600">Your route, your tips and your videos help someone else take their first campervan trip.</p>
      </div>
      <StoryForm
        error={sp.error}
        circuits={circuits}
        vans={vans}
        initial={{ title: "", body: "", videos: "", circuitId, vanId, tripDays: null, tripMonth: null, coverUrl: null }}
      />
    </div>
  );
}
