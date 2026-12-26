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
export type Recipe = {
  id: string;
  creatorId: string;
  sourcePostId: string;
  title: string;
  kind: "written" | "attachment";
  ingredients: string[];
  steps: string[];
  servings: string;
  notes: string;
  attachment?: { assetId: string; name: string; mimeType: string };
};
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
  recipeId?: string;
};
export type SocialState = {
  version: 1;
  me: Person;
  following: string[];
  posts: Post[];
  recipes?: Recipe[];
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
    recipes: [
      {
        id: "maya-pasta",
        creatorId: "maya",
        sourcePostId: "pasta",
        title: "Maya’s creamy tomato rigatoni",
        kind: "written",
        ingredients: [
          "250 g rigatoni",
          "1 tbsp olive oil",
          "2 cloves garlic, chopped",
          "2 tbsp tomato paste",
          "½ cup cream",
          "Salt, parmesan, and basil to taste",
        ],
        steps: [
          "Cook the rigatoni according to the packet. Save a mug of pasta water before draining.",
          "Warm the oil, gently cook the garlic, then stir in the tomato paste for a minute.",
          "Stir in cream and a splash of pasta water. Toss with the pasta until glossy.",
          "Taste, season, and finish with parmesan and basil.",
        ],
        servings: "2–3",
        notes: "A fictional sample recipe for trying the prototype.",
      },
    ],
    posts: [
      {
        id: "pasta",
        recipeId: "maya-pasta",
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
export function parseRecipeText(input: {
  title: string;
  ingredients: string;
  steps: string;
  servings: string;
  notes: string;
}) {
  const lines = (text: string) =>
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  const title = input.title.trim(),
    ingredients = lines(input.ingredients),
    steps = lines(input.steps);
  if (
    !title ||
    title.length > 100 ||
    !ingredients.length ||
    !steps.length ||
    input.ingredients.length > 6000 ||
    input.steps.length > 12000 ||
    input.notes.length > 2000 ||
    input.servings.length > 40
  )
    return null;
  return {
    title,
    ingredients,
    steps,
    servings: input.servings.trim(),
    notes: input.notes.trim(),
  };
}
// Walk older inspiredBy chains too, keeping saved v1 posts compatible.
export function recipeForPost(
  state: SocialState,
  post: Post,
): Recipe | undefined {
  let current: Post | undefined = post;
  const visited = new Set<string>();
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.recipeId) {
      const recipe = state.recipes?.find(
        (recipe) => recipe.id === current!.recipeId,
      );
      if (recipe) return recipe;
    }
    current = state.posts.find((other) => other.id === current!.inspiredBy);
  }
}
export function recipeVersions(state: SocialState, recipeId: string) {
  return state.posts
    .filter((post) => recipeForPost(state, post)?.id === recipeId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export function sourceAttribution(state: SocialState, source: Post) {
  const recipe = recipeForPost(state, source);
  return { inspiredBy: source.id, ...(recipe ? { recipeId: recipe.id } : {}) };
}
function isRecipe(value: unknown, authors: Set<string>): value is Recipe {
  if (!value || typeof value !== "object") return false;
  const r = value as Recipe;
  const lines = (v: unknown): v is string[] =>
    Array.isArray(v) &&
    v.every((line) => typeof line === "string" && line.trim().length > 0);
  const attachment = r.attachment;
  return (
    typeof r.id === "string" &&
    authors.has(r.creatorId) &&
    typeof r.sourcePostId === "string" &&
    typeof r.title === "string" &&
    r.title.trim().length > 0 &&
    ["written", "attachment"].includes(r.kind) &&
    lines(r.ingredients) &&
    lines(r.steps) &&
    typeof r.servings === "string" &&
    typeof r.notes === "string" &&
    (r.kind !== "written" ||
      (r.ingredients.length > 0 && r.steps.length > 0)) &&
    (r.kind !== "attachment" ||
      (!!attachment &&
        typeof attachment.assetId === "string" &&
        attachment.assetId.startsWith("recipe-") &&
        typeof attachment.name === "string" &&
        ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
          attachment.mimeType,
        )))
  );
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
    (s.recipes === undefined ||
      (Array.isArray(s.recipes) &&
        new Set(s.recipes.map((r) => r?.id)).size === s.recipes.length &&
        s.recipes.every((r) => isRecipe(r, ids)))) &&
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
        (p.inspiredBy === undefined || typeof p.inspiredBy === "string") &&
        (p.recipeId === undefined ||
          (typeof p.recipeId === "string" &&
            !!s.recipes?.some((r) => r.id === p.recipeId))) &&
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
