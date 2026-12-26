import test from "node:test";
import assert from "node:assert/strict";
import {
  isSocialState,
  parseRecipeText,
  recipeForPost,
  recipeVersions,
  seedState,
  sourceAttribution,
} from "../lib/social";
import { acceptedRecipeFile, MAX_RECIPE_BYTES } from "../lib/media";
test("homemade recipes normalize lines and require ingredients and directions", () => {
  assert.deepEqual(
    parseRecipeText({
      title: "  My pasta  ",
      ingredients: "  Pasta\r\n\r\n Olive oil  ",
      steps: " Boil pasta\n Toss in oil ",
      servings: " 2 ",
      notes: " Try basil. ",
    }),
    {
      title: "My pasta",
      ingredients: ["Pasta", "Olive oil"],
      steps: ["Boil pasta", "Toss in oil"],
      servings: "2",
      notes: "Try basil.",
    },
  );
  assert.equal(
    parseRecipeText({
      title: "Pasta",
      ingredients: "\n ",
      steps: "Cook it",
      servings: "",
      notes: "",
    }),
    null,
  );
  assert.equal(
    parseRecipeText({
      title: "Pasta",
      ingredients: "Pasta",
      steps: " ",
      servings: "",
      notes: "",
    }),
    null,
  );
});
test("remaking a remake retains the original recipe and creator", () => {
  const state = seedState(),
    original = state.posts[0];
  const first = {
    ...original,
    id: "first-version",
    authorId: "sarah",
    ...sourceAttribution(state, original),
  };
  state.posts.push(first);
  const second = {
    ...original,
    id: "second-version",
    authorId: "me",
    ...sourceAttribution(state, first),
  };
  state.posts.push(second);
  assert.equal(second.inspiredBy, first.id);
  assert.equal(second.recipeId, original.recipeId);
  assert.equal(recipeForPost(state, second)?.creatorId, "maya");
  assert.equal(recipeVersions(state, "maya-pasta").length, 3);
});
test("old inspiredBy chains resolve safely, including cycles", () => {
  const state = seedState(),
    original = state.posts[0];
  const legacy = {
    ...original,
    id: "legacy",
    recipeId: undefined,
    inspiredBy: original.id,
  };
  state.posts.push(legacy);
  assert.equal(recipeForPost(state, legacy)?.id, "maya-pasta");
  const cycle = {
    ...original,
    id: "cycle",
    recipeId: undefined,
    inspiredBy: "cycle",
  };
  state.posts.push(cycle);
  assert.equal(recipeForPost(state, cycle), undefined);
});
test("remakes keep their recipe and credit after the original dinner is deleted", () => {
  const state = seedState(),
    original = state.posts[0];
  const remake = {
    ...original,
    id: "remake",
    authorId: "me",
    ...sourceAttribution(state, original),
  };
  state.posts = [remake];
  assert.equal(recipeForPost(state, remake)?.creatorId, "maya");
  assert.equal(recipeVersions(state, "maya-pasta").length, 1);
  assert.ok(isSocialState(state));
});
test("existing browser data without recipes remains compatible", () => {
  const state = seedState();
  delete state.recipes;
  state.posts.forEach((post) => delete post.recipeId);
  assert.ok(isSocialState(state));
  assert.equal(recipeForPost(state, state.posts[0]), undefined);
});
test("recipe attachments accept only small PDFs and supported photos", () => {
  assert.ok(acceptedRecipeFile({ type: "application/pdf", size: 100 }));
  assert.ok(acceptedRecipeFile({ type: "image/jpeg", size: 100 }));
  assert.equal(acceptedRecipeFile({ type: "text/html", size: 100 }), false);
  assert.equal(
    acceptedRecipeFile({ type: "application/pdf", size: MAX_RECIPE_BYTES + 1 }),
    false,
  );
  const state = seedState();
  state.recipes![0].kind = "attachment";
  state.recipes![0].attachment = {
    assetId: "recipe-test",
    name: "bad.html",
    mimeType: "text/html",
  };
  assert.equal(isSocialState(state), false);
});
