import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { youtubeWatch } from "@/lib/youtube";
import { StoryForm } from "../../StoryForm";
import { storyById, storyFormChoices } from "../../form-data";

export default async function EditStory({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const story = Number.isInteger(id) && id > 0 ? await storyById(id) : null;
  if (!story) notFound();
  if (story.authorId !== user.id) redirect(`/stories/${id}`);
  const { circuits, vans } = await storyFormChoices(user.id);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Edit story</h1>
      <StoryForm
        error={(await searchParams).error}
        circuits={circuits}
        vans={vans}
        initial={{
          storyId: story.id, title: story.title, body: story.body, videos: story.videoIds.map(youtubeWatch).join("\n"),
          circuitId: story.circuitId, vanId: story.vanId, tripDays: story.tripDays, tripMonth: story.tripMonth, coverUrl: story.coverUrl,
        }}
      />
    </div>
  );
}
