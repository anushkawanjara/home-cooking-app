import test from "node:test";
import assert from "node:assert/strict";
import {
  isSocialState,
  safeRecipe,
  seedState,
  toggleLike,
  toggleSaved,
  visiblePosts,
} from "../lib/social";
import { acceptedMedia, MAX_FILE_BYTES } from "../lib/media";
test("likes toggle without mutating the original or double counting", () => {
  const s = seedState();
  const liked = toggleLike(s, "pasta");
  assert.equal(s.posts[0].likes, 12);
  assert.equal(liked.posts[0].likes, 13);
  assert.equal(toggleLike(liked, "pasta").posts[0].likes, 12);
});
test("friends feed excludes unfollowed people but retains your own posts", () => {
  const s = seedState();
  s.following = [];
  assert.deepEqual(
    visiblePosts(s, "feed").map((p) => p.id),
    ["my-toast"],
  );
});
test("saved meals remain available after unfollowing", () => {
  const s = toggleSaved(seedState(), "pasta");
  s.following = [];
  assert.equal(visiblePosts(s, "saved").length, 2);
  assert.equal(visiblePosts(s, "diary").length, 1);
});
test("unsafe recipe protocols are rejected", () => {
  for (const url of [
    "javascript:alert(1)",
    "data:text/html,test",
    "not a link",
  ])
    assert.equal(safeRecipe(url), null);
  assert.equal(safeRecipe(""), "");
  assert.equal(
    safeRecipe("https://example.com/recipe"),
    "https://example.com/recipe",
  );
});
test("unsupported and oversized uploads are rejected", () => {
  assert.equal(acceptedMedia({ type: "image/png", size: 100 }), "image");
  assert.equal(acceptedMedia({ type: "video/mp4", size: 100 }), "video");
  assert.equal(acceptedMedia({ type: "image/svg+xml", size: 100 }), null);
  assert.equal(
    acceptedMedia({ type: "image/png", size: MAX_FILE_BYTES + 1 }),
    null,
  );
});
test("saved data rejects unknown authors and duplicate post ids", () => {
  const s = seedState();
  assert.ok(isSocialState(s));
  const invalid = structuredClone(s);
  invalid.posts[0].authorId = "unknown";
  assert.equal(isSocialState(invalid), false);
  const duplicate = structuredClone(s);
  duplicate.posts.push(duplicate.posts[0]);
  assert.equal(isSocialState(duplicate), false);
});
