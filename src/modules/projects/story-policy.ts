export type StoryItem = { photoId: string; caption: string };
export const MAX_STORY_ITEMS = 8;
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);

export function readStoryItems(value: unknown): StoryItem[] | null {
  if (!Array.isArray(value) || value.length > MAX_STORY_ITEMS) return null;
  const items: StoryItem[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || !text(raw.photoId, 128) || !raw.photoId || !text(raw.caption, 240) || items.some(item => item.photoId === raw.photoId)) return null;
    items.push({ photoId: raw.photoId, caption: raw.caption.trim() });
  }
  return items;
}

export function parseStoryInput(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const items = readStoryItems(raw.items);
  if (typeof raw.enabled !== "boolean" || !text(raw.title, 140) || !text(raw.intro, 2000) || !items ||
      !Number.isSafeInteger(raw.version) || Number(raw.version) < 0 || Number(raw.version) > 999999999 ||
      (raw.enabled && (!raw.intro.trim() || !items.length))) return null;
  return { storyEnabled: raw.enabled, storyTitle: raw.title.trim(), storyIntro: raw.intro.trim(), items, version: Number(raw.version) };
}

export function availableStoryItems(value: unknown, photoIds: ReadonlySet<string>) {
  return (readStoryItems(value) ?? []).filter(item => photoIds.has(item.photoId));
}
