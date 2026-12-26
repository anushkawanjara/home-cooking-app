"use client";
import { useEffect, useState } from "react";
import { acceptedRecipeFile, loadAsset } from "@/lib/media";
import {
  people,
  recipeVersions,
  type Recipe,
  type SocialState,
} from "@/lib/social";
import { Icon } from "./icon";

export function RecipeFields({
  inherited,
  initialUrl,
  file,
  onFile,
  onError,
}: {
  inherited?: Recipe;
  initialUrl: string;
  file: File | null;
  onFile: (file: File | null) => void;
  onError: (message: string) => void;
}) {
  const [mode, setMode] = useState(initialUrl ? "link" : "none");
  if (inherited)
    return (
      <section className="inherited-recipe">
        <input type="hidden" name="recipeMode" value="inherited" />
        <span className="recipe-kicker">
          <Icon name="book" size={15} />
          LINKED TO THE ORIGINAL RECIPE
        </span>
        <h3>{inherited.title}</h3>
        <p>
          Your dinner will appear with the other versions of this recipe. Add
          any substitutions or changes in your caption.
        </p>
      </section>
    );
  return (
    <fieldset className="recipe-fields">
      <legend>
        Recipe <span>(optional)</span>
      </legend>
      <input type="hidden" name="recipeMode" value={mode} />
      <div className="recipe-mode-picker" aria-label="Recipe options">
        {[
          { id: "none", label: "No recipe" },
          { id: "link", label: "Add a link" },
          { id: "written", label: "Write my own" },
          { id: "attachment", label: "Upload recipe" },
        ].map((item) => (
          <button
            type="button"
            key={item.id}
            className={mode === item.id ? "selected" : ""}
            aria-pressed={mode === item.id}
            onClick={() => {
              setMode(item.id);
              onFile(null);
              onError("");
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {mode === "link" && (
        <label>
          Recipe link
          <input
            name="recipe"
            type="url"
            placeholder="https://…"
            defaultValue={initialUrl}
            maxLength={1500}
            required
          />
        </label>
      )}
      {(mode === "written" || mode === "attachment") && (
        <>
          <label>
            Recipe name
            <input
              name="recipeTitle"
              placeholder="My weeknight tomato pasta"
              required
              maxLength={100}
            />
          </label>
          <label>
            Servings <span className="muted">(optional)</span>
            <input
              name="servings"
              placeholder="2 people, or enough for leftovers"
              maxLength={40}
            />
          </label>
        </>
      )}
      {mode === "written" && (
        <>
          <label>
            Ingredients <span className="muted">(one per line)</span>
            <textarea
              name="ingredients"
              rows={5}
              placeholder={"250 g pasta\n1 tbsp olive oil\n2 cloves garlic"}
              required
              maxLength={6000}
            />
          </label>
          <label>
            How to make it <span className="muted">(one step per line)</span>
            <textarea
              name="steps"
              rows={5}
              placeholder={
                "Cook the pasta and save a little pasta water.\nMake the sauce, then toss everything together."
              }
              required
              maxLength={12000}
            />
          </label>
        </>
      )}
      {mode === "attachment" && (
        <div className="recipe-file-upload">
          <label>
            Recipe file
            <input
              aria-label="Recipe file"
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (!selected) return;
                if (!acceptedRecipeFile(selected)) {
                  onFile(null);
                  e.target.value = "";
                  onError(
                    "Choose a recipe PDF, JPG, PNG, or WebP under 10 MB.",
                  );
                  return;
                }
                onFile(selected);
                onError("");
              }}
              required
            />
          </label>
          <p>
            {file
              ? `Selected: ${file.name}`
              : "A handwritten recipe photo or a PDF is welcome. It stays in this browser."}
          </p>
        </div>
      )}
      {(mode === "written" || mode === "attachment") && (
        <label>
          Recipe notes <span className="muted">(optional)</span>
          <textarea
            name="recipeNotes"
            rows={2}
            placeholder="Substitutions, little tricks, or how you came up with it…"
            maxLength={2000}
          />
        </label>
      )}
      {mode === "none" && (
        <p className="form-hint">
          Just sharing dinner is enough. You don’t have to include a recipe.
        </p>
      )}
    </fieldset>
  );
}

function RecipeAttachment({
  attachment,
}: {
  attachment: NonNullable<Recipe["attachment"]>;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    let localUrl = "";
    loadAsset(attachment.assetId)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setError(true);
          return;
        }
        localUrl = URL.createObjectURL(blob);
        setUrl(localUrl);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [attachment.assetId]);
  if (error)
    return (
      <p className="form-error">
        This recipe file is no longer available in this browser.
      </p>
    );
  if (!url) return <p className="muted">Loading the recipe file…</p>;
  return (
    <div className="recipe-attachment">
      {attachment.mimeType.startsWith("image/") && (
        <img src={url} alt={`Uploaded recipe: ${attachment.name}`} />
      )}
      <a className="button secondary" href={url} download={attachment.name}>
        <Icon name="upload" size={15} />
        Download{" "}
        {attachment.mimeType === "application/pdf"
          ? "recipe PDF"
          : "recipe photo"}
      </a>
      <p>{attachment.name}</p>
    </div>
  );
}

export function RecipeDetails({
  state,
  recipe,
  onMake,
  onPost,
}: {
  state: SocialState;
  recipe: Recipe;
  onMake: () => void;
  onPost: (id: string) => void;
}) {
  const creator =
    recipe.creatorId === "me"
      ? state.me
      : people.find((p) => p.id === recipe.creatorId)!;
  const versions = recipeVersions(state, recipe.id);
  const original = state.posts.find((post) => post.id === recipe.sourcePostId);
  const cooks = new Set(versions.map((post) => post.authorId)).size;
  return (
    <div className="recipe-detail">
      <div className="recipe-byline">
        <Icon name="book" size={20} />
        <div>
          <strong>Original recipe by {creator.name}</strong>
          <p>
            {recipe.servings ? `Serves ${recipe.servings} · ` : ""}
            {versions.length} {versions.length === 1 ? "dinner" : "dinners"} ·{" "}
            {cooks} {cooks === 1 ? "cook" : "cooks"}
          </p>
        </div>
      </div>
      {original ? (
        <button
          className="text-link original-dinner"
          onClick={() => onPost(original.id)}
        >
          See {creator.name === "You" ? "your" : `${creator.name}’s`} original
          dinner <Icon name="arrow" size={14} />
        </button>
      ) : (
        <p className="form-hint">
          The original dinner post was removed. The recipe and its creator
          credit are still here.
        </p>
      )}
      {recipe.kind === "written" && (
        <>
          <section className="recipe-section">
            <h3>What you’ll need</h3>
            <ul>
              {recipe.ingredients.map((ingredient, i) => (
                <li key={i}>{ingredient}</li>
              ))}
            </ul>
          </section>
          <section className="recipe-section">
            <h3>How to make it</h3>
            <ol>
              {recipe.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </section>
        </>
      )}
      {recipe.attachment && <RecipeAttachment attachment={recipe.attachment} />}
      {recipe.notes && (
        <section className="recipe-section recipe-notes">
          <h3>A little note from the cook</h3>
          <p>{recipe.notes}</p>
        </section>
      )}
      <section className="recipe-versions">
        <div className="section-heading">
          <h3>From this recipe, around the table</h3>
          <span>{versions.length}</span>
        </div>
        <p className="form-hint">
          Each dinner below links back to this original recipe.
        </p>
        {versions.map((post) => {
          const author =
            post.authorId === "me"
              ? state.me
              : people.find((p) => p.id === post.authorId)!;
          return (
            <button
              type="button"
              className="version-row"
              key={post.id}
              onClick={() => onPost(post.id)}
            >
              <span className={`avatar avatar-${author.color}`}>
                {author.name.slice(0, 1)}
              </span>
              <span className="grow">
                <strong>{post.title}</strong>
                <small>
                  {author.name} ·{" "}
                  {post.id === recipe.sourcePostId
                    ? "Original dinner"
                    : "Their version"}
                </small>
              </span>
              <Icon name="arrow" size={16} />
            </button>
          );
        })}
      </section>
      <button
        className="button primary wide"
        disabled={!versions.length}
        onClick={onMake}
      >
        <Icon name="camera" size={16} />I made this too
      </button>
    </div>
  );
}
