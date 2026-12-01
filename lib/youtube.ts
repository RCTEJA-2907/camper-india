// YouTube links in stories. We keep only the 11-character video id and build URLs from it,
// so nothing a user types ends up in an iframe src.
const ID = /^[\w-]{11}$/;

export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (ID.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    let id: string | null | undefined = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]+)/)?.[1];
    }
    return id && ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export type StoryBlock = { kind: "p"; text: string } | { kind: "h"; text: string } | { kind: "video"; id: string };

/** Splits a story body into paragraphs, "## " headings and YouTube embeds (a link alone on its line). */
export function parseStory(body: string): StoryBlock[] {
  const blocks: StoryBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of body.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const vid = /^https?:\/\/\S+$/.test(line) ? youtubeId(line) : null;
    if (!line) flush();
    else if (vid) { flush(); blocks.push({ kind: "video", id: vid }); }
    else if (line.startsWith("## ")) { flush(); blocks.push({ kind: "h", text: line.slice(3).trim() }); }
    else para.push(line);
  }
  flush();
  return blocks;
}

export function readingMinutes(body: string): number {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
}
