export const STORE_KEY = "supper.demo.v1";
export type Person = {
  id: string;
  name: string;
  handle: string;
  color: number;
};
export type Media = {
  kind: "image" | "video";
  assetId: string;
  sample: boolean;
  seconds?: number;
};
export type Comment = { id: string; text: string; createdAt: string };
export type Post = {
  id: string;
  authorId: string;
  title: string;
  caption: string;
  createdAt: string;
  media: Media;
  recipeUrl: string;
  liked: boolean;
  likes: number;
  saved: boolean;
  comments: Comment[];
  inspiredBy?: string;
};
export type SocialState = {
  version: 1;
  me: Person;
  following: string[];
  posts: Post[];
};
export type Tab = "feed" | "saved" | "diary" | "friends";
export const people: Person[] = [
  { id: "maya", name: "Maya Chen", handle: "mayacooks", color: 0 },
  { id: "joey", name: "Joey", handle: "joeymakes", color: 1 },
  { id: "sarah", name: "Sarah", handle: "sarahcooks", color: 2 },
  { id: "leo", name: "Leo", handle: "leoskitchen", color: 3 },
  { id: "nina", name: "Nina", handle: "ninamakes", color: 0 },
];
export function seedState(now = new Date()): SocialState {
  const ago = (hours: number) =>
    new Date(now.getTime() - hours * 3600000).toISOString();
  return {
    version: 1,
    me: { id: "me", name: "You", handle: "yourkitchen", color: 3 },
    following: ["maya", "joey", "sarah"],
    posts: [
      {
        id: "pasta",
        authorId: "maya",
        title: "Accidentally made enough for six",
        caption:
          "Just me, a whole box of rigatoni, and absolutely no portion control. 🍝",
        createdAt: ago(1),
        media: { kind: "image", assetId: "/meals/pasta.png", sample: true },
        recipeUrl: "",
        liked: false,
        likes: 12,
        saved: false,
        comments: [
          {
            id: "c1",
            text: "Okay, saving this for my next pasta night!",
            createdAt: ago(0.5),
          },
        ],
      },
      {
        id: "curry",
        authorId: "sarah",
        title: "The fridge-cleanout curry",
        caption:
          "Chickpeas + whatever vegetables were left. Somehow my favorite dinner this week.",
        createdAt: ago(3),
        media: { kind: "image", assetId: "/meals/curry.png", sample: true },
        recipeUrl: "",
        liked: false,
        likes: 8,
        saved: true,
        comments: [],
      },
      {
        id: "toast",
        authorId: "joey",
        title: "Breakfast, but make it dinner",
        caption:
          "Eggs on toast count as cooking. I will not be taking questions.",
        createdAt: ago(6),
        media: { kind: "image", assetId: "/meals/toast.png", sample: true },
        recipeUrl: "",
        liked: false,
        likes: 16,
        saved: false,
        comments: [],
      },
      {
        id: "my-toast",
        authorId: "me",
        title: "My little Tuesday dinner",
        caption: "Nothing fancy. Just something good.",
        createdAt: ago(25),
        media: { kind: "image", assetId: "/meals/toast.png", sample: true },
        recipeUrl: "",
        liked: false,
        likes: 3,
        saved: false,
        comments: [],
      },
    ],
  };
}
export function toggleLike(state: SocialState, id: string): SocialState {
  return {
    ...state,
    posts: state.posts.map((p) =>
      p.id === id
        ? {
            ...p,
            liked: !p.liked,
            likes: Math.max(0, p.likes + (p.liked ? -1 : 1)),
          }
        : p,
    ),
  };
}
export function toggleSaved(state: SocialState, id: string): SocialState {
  return {
    ...state,
    posts: state.posts.map((p) =>
      p.id === id ? { ...p, saved: !p.saved } : p,
    ),
  };
}
export function visiblePosts(state: SocialState, tab: Tab, search = "") {
  const query = search.trim().toLowerCase();
  return state.posts
    .filter(
      (p) =>
        (tab === "saved"
          ? p.saved
          : tab === "diary"
            ? p.authorId === state.me.id
            : p.authorId === state.me.id ||
              state.following.includes(p.authorId)) &&
        (!query || `${p.title} ${p.caption}`.toLowerCase().includes(query)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function safeRecipe(value: string): string | null {
  if (!value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
export function relativeTime(iso: string, now = Date.now()) {
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(iso).getTime()) / 60000),
  );
  return minutes < 1
    ? "Just now"
    : minutes < 60
      ? `${minutes}m ago`
      : minutes < 1440
        ? `${Math.floor(minutes / 60)}h ago`
        : `${Math.floor(minutes / 1440)}d ago`;
}
export function isSocialState(value: unknown): value is SocialState {
  if (!value || typeof value !== "object") return false;
  const s = value as SocialState;
  const ids = new Set(["me", ...people.map((p) => p.id)]);
  return (
    s.version === 1 &&
    !!s.me &&
    s.me.id === "me" &&
    typeof s.me.name === "string" &&
    typeof s.me.handle === "string" &&
    Number.isInteger(s.me.color) &&
    s.me.color >= 0 &&
    s.me.color <= 3 &&
    Array.isArray(s.following) &&
    s.following.every((id) => people.some((p) => p.id === id)) &&
    Array.isArray(s.posts) &&
    new Set(s.posts.map((p) => p?.id)).size === s.posts.length &&
    s.posts.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        ids.has(p.authorId) &&
        typeof p.title === "string" &&
        typeof p.caption === "string" &&
        !Number.isNaN(Date.parse(p.createdAt)) &&
        !!p.media &&
        ["image", "video"].includes(p.media.kind) &&
        typeof p.media.assetId === "string" &&
        (p.media.sample
          ? p.media.assetId.startsWith("/meals/")
          : p.media.assetId.startsWith("upload-")) &&
        typeof p.media.sample === "boolean" &&
        typeof p.liked === "boolean" &&
        Number.isInteger(p.likes) &&
        p.likes >= 0 &&
        typeof p.saved === "boolean" &&
        typeof p.recipeUrl === "string" &&
        safeRecipe(p.recipeUrl) !== null &&
        Array.isArray(p.comments) &&
        p.comments.every(
          (c) =>
            c &&
            typeof c.id === "string" &&
            typeof c.text === "string" &&
            typeof c.createdAt === "string",
        ),
    )
  );
}
