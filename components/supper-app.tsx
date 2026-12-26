"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Icon, type IconName } from "./icon";
import CameraStudio from "./camera-studio";
import { RecipeDetails, RecipeFields } from "./recipes";
import { acceptedMedia, loadAsset, removeAsset, saveAsset } from "@/lib/media";
import {
  isSocialState,
  people,
  relativeTime,
  parseRecipeText,
  recipeForPost,
  recipeVersions,
  sourceAttribution,
  safeRecipe,
  seedState,
  STORE_KEY,
  toggleLike,
  toggleSaved,
  visiblePosts,
  type Media,
  type Person,
  type Post,
  type Recipe,
  type SocialState,
  type Tab,
} from "@/lib/social";

const tabs: { id: Tab; title: string; icon: IconName; short: string }[] = [
  { id: "feed", title: "At your table", icon: "home", short: "Home" },
  { id: "saved", title: "Saved for later", icon: "bookmark", short: "Saved" },
  { id: "diary", title: "Your cooking diary", icon: "book", short: "Diary" },
  { id: "friends", title: "Friends", icon: "users", short: "Friends" },
];
function Avatar({
  person,
  large = false,
}: {
  person: Person;
  large?: boolean;
}) {
  return (
    <span
      title={person.name}
      className={`avatar avatar-${person.color} ${large ? "large" : ""}`}
    >
      {person.name === "You"
        ? "Y"
        : person.name
            .split(" ")
            .map((s) => s[0])
            .join("")
            .slice(0, 2)}
    </span>
  );
}
function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      className={`modal ${wide ? "wide-modal" : ""}`}
      ref={ref}
      onCancel={onClose}
      aria-label={title}
    >
      <div className="modal-heading">
        <div>
          <p className="eyebrow">A LITTLE TASTE OF YOUR DAY</p>
          <h2>{title}</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function MealMedia({ media, title }: { media: Media; title: string }) {
  const [url, setUrl] = useState(media.sample ? media.assetId : "");
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setMissing(false);
    if (media.sample) {
      setUrl(media.assetId);
      return;
    }
    setUrl("");
    loadAsset(media.assetId)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setMissing(true);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setMissing(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [media.assetId, media.sample]);
  return (
    <div
      className={`meal-media ${media.kind === "video" ? "video-media" : ""}`}
    >
      {missing ? (
        <div className="missing-media">
          <Icon name="camera" size={30} />
          <p>This media isn’t available in this browser.</p>
        </div>
      ) : url ? (
        media.kind === "video" ? (
          <video
            src={url}
            controls
            muted
            playsInline
            preload="metadata"
            onError={() => setMissing(true)}
          />
        ) : media.sample ? (
          <Image
            src={url}
            alt={title}
            width={800}
            height={800}
            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 55vw, 400px"
            onError={() => setMissing(true)}
          />
        ) : (
          <img
            src={url}
            alt={title}
            loading="lazy"
            onError={() => setMissing(true)}
          />
        )
      ) : (
        <div className="missing-media">
          <span className="mini-spinner" />
        </div>
      )}
      {media.kind === "video" && (
        <span className="media-badge">
          <Icon name="video" size={13} />
          {media.seconds !== undefined
            ? `${Math.floor(media.seconds / 60)}m ${media.seconds % 60}s of cooking`
            : "Cooking clip"}
        </span>
      )}
    </div>
  );
}
function Empty({
  title,
  children,
  onClick,
  label,
}: {
  title: string;
  children: ReactNode;
  onClick?: () => void;
  label?: string;
}) {
  return (
    <div className="empty">
      <span>✳</span>
      <h3>{title}</h3>
      <p>{children}</p>
      {onClick && (
        <button className="button primary" onClick={onClick}>
          {label}
          <Icon name="arrow" size={15} />
        </button>
      )}
    </div>
  );
}

export default function SupperApp() {
  const [savedState, setState] = useState<SocialState | null>(null);
  const [tab, setTab] = useState<Tab>("feed");
  const [search, setSearch] = useState("");
  const [author, setAuthor] = useState("");
  const [composer, setComposer] = useState(false);
  const [startCamera, setStartCamera] = useState(false);
  const [inspiredBy, setInspiredBy] = useState<Post | null>(null);
  const [discussion, setDiscussion] = useState<string | null>(null);
  const [recipeView, setRecipeView] = useState<string | null>(null);
  const [postView, setPostView] = useState<string | null>(null);
  const [profile, setProfile] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        if (isSocialState(value)) {
          setState(value);
          return;
        }
        localStorage.setItem(`${STORE_KEY}.recovery`, raw);
        setNotice(
          "Saved demo data could not be read. A recovery copy was kept.",
        );
      }
    } catch {
      setStorageError(
        "Browser storage could not be read. Changes may not survive a refresh.",
      );
    }
    setState(seedState());
  }, []);
  useEffect(() => {
    if (savedState) {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(savedState));
      } catch {
        setStorageError(
          "Your changes could not be saved. Storage may be full or disabled in this browser.",
        );
      }
    }
  }, [savedState]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  if (!savedState)
    return (
      <main className="loading">
        <span className="wordmark">
          supper<span>✳</span>
        </span>
        <p>Pull up a chair.</p>
      </main>
    );
  const state: SocialState = savedState;
  const person = (id: string) =>
    id === "me" ? state.me : people.find((p) => p.id === id)!;
  const ownPosts = visiblePosts(state, "diary");
  const posts = visiblePosts(state, tab, search).filter(
    (p) => !author || tab !== "feed" || p.authorId === author,
  );
  const activePost = state.posts.find((p) => p.id === discussion);
  const activeRecipe = state.recipes?.find(
    (recipe) => recipe.id === recipeView,
  );
  const viewedPost = state.posts.find((post) => post.id === postView);
  function openRecipe(id: string) {
    setPostView(null);
    setDiscussion(null);
    setRecipeView(id);
  }
  function openDinner(id: string) {
    setRecipeView(null);
    setDiscussion(null);
    setPostView(id);
  }
  function openDiscussion(id: string) {
    setPostView(null);
    setRecipeView(null);
    setDiscussion(id);
  }
  function navigate(next: Tab) {
    setTab(next);
    setSearch("");
    setAuthor("");
  }
  function newPost(camera = false, source: Post | null = null) {
    setRecipeView(null);
    setPostView(null);
    setDiscussion(null);
    setStartCamera(camera);
    setInspiredBy(source);
    setComposer(true);
  }
  function follow(id: string) {
    setState({
      ...state,
      following: state.following.includes(id)
        ? state.following.filter((x) => x !== id)
        : [...state.following, id],
    });
  }
  function saved(id: string) {
    const exists = state.posts.find((p) => p.id === id);
    setState(toggleSaved(state, id));
    setNotice(
      exists?.saved
        ? "Removed from your saved meals."
        : "Saved for the next ‘what’s for dinner?’ moment.",
    );
  }
  async function deletePost(id: string) {
    const p = state.posts.find((p) => p.id === id);
    if (!p || p.authorId !== "me") return;
    setState({ ...state, posts: state.posts.filter((p) => p.id !== id) });
    setRemove(null);
    if (!p.media.sample) {
      try {
        await removeAsset(p.media.assetId);
      } catch {
        setNotice(
          "Post removed. Some unused media may remain in browser storage.",
        );
        return;
      }
    }
    setNotice("Post removed from this demo.");
  }
  function card(post: Post) {
    const p = person(post.authorId);
    const source = state.posts.find((p) => p.id === post.inspiredBy);
    const recipe = recipeForPost(state, post);
    const versions = recipe ? recipeVersions(state, recipe.id) : [];
    return (
      <article className="post-card" key={post.id}>
        <header className="post-header">
          <Avatar person={p} />
          <div className="grow">
            <strong>{p.name}</strong>
            <p>
              {relativeTime(post.createdAt)}
              {post.media.sample ? " · Sample post" : ""}
            </p>
          </div>
          {post.authorId === "me" ? (
            <button
              className="icon-button"
              aria-label={`Delete ${post.title}`}
              onClick={() => {
                setPostView(null);
                setRemove(post.id);
              }}
            >
              <Icon name="trash" size={17} />
            </button>
          ) : (
            <span className="homecooked-label">home-cooked</span>
          )}
        </header>
        <MealMedia media={post.media} title={post.title} />
        <div className="post-body">
          <div className="post-actions">
            <button
              className={`reaction ${post.liked ? "liked" : ""}`}
              aria-label={`Like ${post.title}`}
              aria-pressed={post.liked}
              onClick={() => setState(toggleLike(state, post.id))}
            >
              <Icon name="heart" filled={post.liked} size={21} />
              <span>{post.likes}</span>
            </button>
            <button
              className="reaction"
              aria-label={`Comment on ${post.title}`}
              onClick={() => openDiscussion(post.id)}
            >
              <Icon name="comment" size={20} />
              <span>{post.comments.length || "Say something"}</span>
            </button>
            <button
              className={`icon-button save-button ${post.saved ? "saved" : ""}`}
              aria-label={`Save ${post.title}`}
              aria-pressed={post.saved}
              onClick={() => saved(post.id)}
            >
              <Icon name="bookmark" filled={post.saved} size={20} />
            </button>
          </div>
          <h3>{post.title}</h3>
          <p className="caption">{post.caption}</p>
          {recipe && post.id !== recipe.sourcePostId ? (
            <button
              className="inspired-label recipe-attribution"
              onClick={() => openRecipe(recipe.id)}
            >
              <Icon name="spark" size={12} />
              From{" "}
              {person(recipe.creatorId).name === "You"
                ? "your"
                : `${person(recipe.creatorId).name}’s`}{" "}
              original recipe · {recipe.title}
              <Icon name="arrow" size={12} />
            </button>
          ) : (
            source && (
              <p className="inspired-label">
                <Icon name="spark" size={12} />
                Inspired by{" "}
                <button
                  className="text-link"
                  onClick={() => openDinner(source.id)}
                >
                  {person(source.authorId).name}’s dinner
                </button>
              </p>
            )
          )}
          <div className="post-bottom">
            {recipe ? (
              <button
                className="text-link"
                onClick={() => openRecipe(recipe.id)}
              >
                <Icon name="book" size={13} />
                Recipe & {versions.length}{" "}
                {versions.length === 1 ? "version" : "versions"}
              </button>
            ) : post.recipeUrl ? (
              <a
                className="text-link"
                href={post.recipeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="link" size={13} />
                Recipe link
              </a>
            ) : (
              <button
                className="text-link"
                onClick={() => openDiscussion(post.id)}
              >
                Ask about this dinner <Icon name="arrow" size={13} />
              </button>
            )}
            {(post.authorId !== "me" || recipe) && (
              <button className="made-it" onClick={() => newPost(false, post)}>
                {post.authorId === "me" ? "Make it again" : "I made this too"}{" "}
                <Icon name="plus" size={13} />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <a
          href="#"
          className="wordmark"
          onClick={(e) => {
            e.preventDefault();
            navigate("feed");
          }}
        >
          supper<span>✳</span>
        </a>
        <p className="brand-caption">GOOD FOOD. YOUR PEOPLE.</p>
        <nav aria-label="Main navigation">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={`nav-item ${tab === t.id ? "active" : ""}`}
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => navigate(t.id)}
            >
              <Icon name={t.icon} size={20} />
              {t.title}
              {t.id === "saved" && (
                <small>{state.posts.filter((p) => p.saved).length}</small>
              )}
            </button>
          ))}
        </nav>
        <button
          className="button primary sidebar-post"
          onClick={() => newPost()}
        >
          <Icon name="plus" size={18} />
          Post a dinner
        </button>
        <div className="sidebar-bottom">
          <span className="handwritten">
            Nothing fancy.
            <br />
            Just something you made.
          </span>
          <span className="little-spark">✳</span>
          <button className="profile-button" onClick={() => navigate("diary")}>
            <Avatar person={state.me} />
            <span className="grow">
              <strong>{state.me.name}</strong>
              <small>@{state.me.handle}</small>
            </span>
            <Icon name="arrow" size={16} />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span className="topbar-kicker">A little taste of your day.</span>
          <a
            href="#"
            className="wordmark mobile-brand"
            onClick={(e) => {
              e.preventDefault();
              navigate("feed");
            }}
          >
            supper<span>✳</span>
          </a>
          <div className="topbar-right">
            <span className="demo-label">
              <i />
              Browser demo
            </span>
            <button
              className="icon-button"
              aria-label="Open your cooking diary"
              onClick={() => navigate("diary")}
            >
              <Avatar person={state.me} />
            </button>
          </div>
        </header>
        <main id="main" className="main-content">
          <div className="demo-banner">
            <span>
              <strong>A first taste.</strong> Sample friends, local posts. Your
              photos and clips stay in this browser.
            </span>
            <span>No real sharing yet</span>
          </div>
          {storageError && (
            <p className="form-error" role="alert">
              {storageError}
            </p>
          )}
          {tab === "feed" && (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">PULL UP A CHAIR</p>
                  <h1>
                    What’s cooking<span>?</span>
                  </h1>
                  <p>
                    Everyday dinners. Little kitchen victories. Your people.
                  </p>
                </div>
                <button className="button primary" onClick={() => newPost()}>
                  <Icon name="plus" size={17} />
                  Share what you made
                </button>
              </section>
              <div className="content-columns">
                <div className="feed-column">
                  <section
                    className="friend-strip"
                    aria-label="Filter by friend"
                  >
                    <button
                      className={`friend-chip ${!author ? "selected" : ""}`}
                      onClick={() => setAuthor("")}
                      aria-pressed={!author}
                    >
                      <span className="all-friends">
                        <Icon name="users" size={21} />
                      </span>
                      <span>Everyone</span>
                    </button>
                    {people
                      .filter((p) => state.following.includes(p.id))
                      .map((p) => (
                        <button
                          className={`friend-chip ${author === p.id ? "selected" : ""}`}
                          key={p.id}
                          onClick={() => setAuthor(author === p.id ? "" : p.id)}
                          aria-pressed={author === p.id}
                        >
                          <Avatar person={p} large />
                          <span>{p.name.split(" ")[0]}</span>
                        </button>
                      ))}
                    <button
                      className="friend-chip add-friend"
                      onClick={() => navigate("friends")}
                    >
                      <span>
                        <Icon name="plus" size={20} />
                      </span>
                      <span>Add friends</span>
                    </button>
                  </section>
                  <div className="feed-toolbar">
                    <h2>
                      {author
                        ? `${person(author).name.split(" ")[0]}’s kitchen`
                        : "Fresh from your friends"}
                    </h2>
                    <span className="chronological">
                      <i />
                      Latest first
                    </span>
                  </div>
                  <div className="posts-grid">
                    {posts.length ? (
                      posts.map(card)
                    ) : (
                      <Empty
                        title="A quiet kitchen, for now"
                        onClick={() => newPost()}
                        label="Post your dinner"
                      >
                        Your next dinner could get the conversation started.
                      </Empty>
                    )}
                  </div>
                </div>
                <aside className="right-rail">
                  <section className="capture-card">
                    <span className="capture-eyebrow">
                      <Icon name="video" size={15} />A LITTLE KITCHEN MOVIE
                    </span>
                    <div className="sketch-pan">
                      <span className="pan-steam">⌁ ⌁</span>
                      <span className="pan-bowl">✳</span>
                      <span className="pan-handle" />
                    </div>
                    <h2>
                      Set it down.
                      <br />
                      Cook something.
                    </h2>
                    <p>
                      Turn your time in the kitchen into a little time-lapse for
                      your friends.
                    </p>
                    <button
                      className="button light"
                      onClick={() => newPost(true)}
                    >
                      <Icon name="video" size={16} />
                      Try a time-lapse
                    </button>
                    <small>No editing. No microphone. Just you cooking.</small>
                  </section>
                  <section className="your-week">
                    <div className="section-heading">
                      <h3>Your little cooking diary</h3>
                      <Icon name="book" size={18} />
                    </div>
                    <div className="week-stats">
                      <strong>{ownPosts.length}</strong>
                      <span>
                        {ownPosts.length === 1 ? "meal" : "meals"} in your diary
                        <br />
                        <small>Every effort counts.</small>
                      </span>
                    </div>
                    <button
                      className="text-link"
                      onClick={() => navigate("diary")}
                    >
                      A look back at your kitchen{" "}
                      <Icon name="arrow" size={14} />
                    </button>
                  </section>
                  <section className="table-invitation">
                    <span>✳</span>
                    <h3>Good food travels.</h3>
                    <p>
                      See a dinner you like? Save it. Make your version. Show
                      your friend how it went.
                    </p>
                    <button
                      className="text-link"
                      onClick={() => navigate("saved")}
                    >
                      See your saved meals <Icon name="arrow" size={14} />
                    </button>
                  </section>
                  <p className="rail-footer">
                    Made for the dinners that don’t make it to Instagram.
                  </p>
                </aside>
              </div>
            </>
          )}
          {tab === "saved" && (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">FOR THE NEXT “WHAT’S FOR DINNER?”</p>
                  <h1>
                    Looks good. Saved<span>.</span>
                  </h1>
                  <p>
                    A little inspiration from the people whose taste you trust.
                  </p>
                </div>
              </section>
              <label className="search-field">
                <Icon name="search" size={17} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Find a saved dinner"
                  aria-label="Search saved meals"
                />
              </label>
              <div className="posts-grid wide-grid">
                {posts.length ? (
                  posts.map(card)
                ) : (
                  <Empty
                    title={
                      search
                        ? "No dinners match that search"
                        : "Your next dinner is out there"
                    }
                    onClick={() => navigate("feed")}
                    label="Back to your table"
                  >
                    Save a friend’s meal and it’ll be waiting here.
                  </Empty>
                )}
              </div>
            </>
          )}
          {tab === "diary" && (
            <>
              <section className="diary-heading">
                <div className="diary-identity">
                  <Avatar person={state.me} large />
                  <div>
                    <p className="eyebrow">YOUR CORNER OF THE KITCHEN</p>
                    <h1>
                      {state.me.name === "You"
                        ? "Your cooking diary"
                        : `${state.me.name}’s kitchen`}
                      <span>.</span>
                    </h1>
                    <p>
                      @{state.me.handle} · Nothing fancy. Just something you
                      made.
                    </p>
                  </div>
                </div>
                <button
                  className="button secondary"
                  onClick={() => setProfile(true)}
                >
                  Edit demo profile
                </button>
              </section>
              <section className="diary-stats">
                <div>
                  <strong>{ownPosts.length}</strong>
                  <span>meals made</span>
                </div>
                <div>
                  <strong>
                    {ownPosts.filter((p) => p.media.kind === "video").length}
                  </strong>
                  <span>kitchen clips</span>
                </div>
                <div>
                  <strong>{state.following.length}</strong>
                  <span>friends at your table</span>
                </div>
                <button className="button primary" onClick={() => newPost()}>
                  <Icon name="plus" size={16} />
                  Add to your diary
                </button>
              </section>
              <div className="feed-toolbar">
                <h2>A little history of homemade</h2>
                <span className="muted">Newest first</span>
              </div>
              <div className="posts-grid wide-grid">
                {posts.length ? (
                  posts.map(card)
                ) : (
                  <Empty
                    title="Every cook starts somewhere"
                    onClick={() => newPost()}
                    label="Post your first dinner"
                  >
                    Your meals, mishaps, and little victories belong here.
                  </Empty>
                )}
              </div>
            </>
          )}
          {tab === "friends" && (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">THERE’S ROOM AT THE TABLE</p>
                  <h1>
                    Better with friends<span>.</span>
                  </h1>
                  <p>Try following sample cooks to shape your demo feed.</p>
                </div>
              </section>
              <div className="friends-notice">
                <Icon name="users" />
                <p>
                  These are demo profiles. Following them changes this browser’s
                  feed. Real friend requests and invitations aren’t connected
                  yet.
                </p>
              </div>
              <section className="friends-grid">
                {people.map((p) => (
                  <article className="friend-card" key={p.id}>
                    <Avatar person={p} large />
                    <h3>{p.name}</h3>
                    <p>@{p.handle}</p>
                    <span>
                      {
                        state.posts.filter((post) => post.authorId === p.id)
                          .length
                      }{" "}
                      sample dinners
                    </span>
                    <button
                      className={`button ${state.following.includes(p.id) ? "secondary" : "primary"}`}
                      aria-pressed={state.following.includes(p.id)}
                      onClick={() => follow(p.id)}
                    >
                      <Icon
                        name={state.following.includes(p.id) ? "check" : "plus"}
                        size={15}
                      />
                      {state.following.includes(p.id)
                        ? "At your table"
                        : "Add to demo table"}
                    </button>
                  </article>
                ))}
              </section>
            </>
          )}
          <footer className="footer">
            <span className="wordmark">
              supper<span>✳</span>
            </span>
            <p>Everyday food. A little more connection.</p>
            <small>Prototype · Sample photos are AI-generated</small>
          </footer>
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {tabs.slice(0, 2).map((t) => (
          <button
            className={tab === t.id ? "active" : ""}
            key={t.id}
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => navigate(t.id)}
          >
            <Icon name={t.icon} size={21} />
            <span>{t.short}</span>
          </button>
        ))}
        <button
          className="mobile-create"
          onClick={() => newPost()}
          aria-label="Post a dinner"
        >
          <Icon name="plus" size={25} />
        </button>
        {tabs.slice(2).map((t) => (
          <button
            className={tab === t.id ? "active" : ""}
            key={t.id}
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => navigate(t.id)}
          >
            <Icon name={t.icon} size={21} />
            <span>{t.short}</span>
          </button>
        ))}
      </nav>
      {notice && (
        <div className="toast" role="status">
          <Icon name="check" size={17} />
          {notice}
          <button aria-label="Dismiss message" onClick={() => setNotice("")}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {composer && (
        <Composer
          me={state.me}
          startCamera={startCamera}
          source={inspiredBy}
          inheritedRecipe={
            inspiredBy ? recipeForPost(state, inspiredBy) : undefined
          }
          attribution={
            inspiredBy ? sourceAttribution(state, inspiredBy) : undefined
          }
          onClose={() => setComposer(false)}
          onPublish={(post, recipe) => {
            setState({
              ...state,
              posts: [post, ...state.posts],
              recipes: recipe
                ? [...(state.recipes || []), recipe]
                : state.recipes,
            });
            setComposer(false);
            setNotice("A little dinner update, added to your local demo.");
            setTab("feed");
            setAuthor("");
          }}
        />
      )}
      {activeRecipe && (
        <Modal
          title={activeRecipe.title}
          onClose={() => setRecipeView(null)}
          wide
        >
          <RecipeDetails
            state={state}
            recipe={activeRecipe}
            onPost={openDinner}
            onMake={() => {
              const source =
                state.posts.find(
                  (post) => post.id === activeRecipe.sourcePostId,
                ) || recipeVersions(state, activeRecipe.id)[0];
              if (source) newPost(false, source);
            }}
          />
        </Modal>
      )}
      {viewedPost && (
        <Modal
          title="A dinner at the table"
          onClose={() => setPostView(null)}
          wide
        >
          {card(viewedPost)}
        </Modal>
      )}
      {activePost && (
        <Modal title="A little table talk" onClose={() => setDiscussion(null)}>
          <div className="discussion-preview">
            <Avatar person={person(activePost.authorId)} />
            <div>
              <strong>{activePost.title}</strong>
              <p>{person(activePost.authorId).name}</p>
            </div>
          </div>
          <div className="comments-list">
            {activePost.comments.length ? (
              activePost.comments.map((c) => (
                <div className="comment-row" key={c.id}>
                  <Avatar person={state.me} />
                  <div>
                    <strong>
                      {state.me.name}
                      {c.id === "c1" ? " · sample comment" : ""}
                    </strong>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">
                Ask for the recipe, suggest a twist, or just say it looks good.
              </p>
            )}
          </div>
          <form
            className="comment-form"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const text = String(
                new FormData(form).get("comment") || "",
              ).trim();
              if (!text) return;
              setState({
                ...state,
                posts: state.posts.map((p) =>
                  p.id === activePost.id
                    ? {
                        ...p,
                        comments: [
                          ...p.comments,
                          {
                            id: crypto.randomUUID(),
                            text,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }
                    : p,
                ),
              });
              form.reset();
            }}
          >
            <label htmlFor="comment">Your comment</label>
            <textarea
              id="comment"
              name="comment"
              placeholder="Okay, I need to try this…"
              maxLength={500}
              required
              rows={3}
            />
            <button className="button primary">
              Add demo comment <Icon name="arrow" size={15} />
            </button>
          </form>
          <p className="form-hint">
            Comments stay in this browser and are not sent to anyone.
          </p>
        </Modal>
      )}
      {profile && (
        <Modal title="Make yourself at home" onClose={() => setProfile(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const name = String(d.get("name") || "").trim(),
                handle = String(d.get("handle") || "")
                  .trim()
                  .replace(/^@/, "");
              if (!name || !handle) return;
              setState({ ...state, me: { ...state.me, name, handle } });
              setProfile(false);
              setNotice("Your demo profile is updated.");
            }}
          >
            <label>
              Your name
              <input
                name="name"
                defaultValue={state.me.name}
                maxLength={40}
                required
              />
            </label>
            <label>
              Your handle
              <input
                name="handle"
                defaultValue={state.me.handle}
                maxLength={30}
                pattern="[A-Za-z0-9_]+"
                title="Letters, numbers, and underscores only"
                required
              />
            </label>
            <button className="button primary wide">Save demo profile</button>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal title="Remove this dinner?" onClose={() => setRemove(null)}>
          <p className="modal-description">
            This deletes the post and its uploaded media from this browser’s
            demo. Recipes and other linked versions stay available.
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setRemove(null)}
            >
              Keep dinner
            </button>
            <button
              className="button primary"
              onClick={() => void deletePost(remove)}
            >
              Remove post
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Composer({
  me,
  startCamera,
  source,
  inheritedRecipe,
  attribution,
  onClose,
  onPublish,
}: {
  me: Person;
  startCamera: boolean;
  source: Post | null;
  inheritedRecipe?: Recipe;
  attribution?: { inspiredBy: string; recipeId?: string };
  onClose: () => void;
  onPublish: (post: Post, recipe?: Recipe) => void;
}) {
  const [camera, setCamera] = useState(startCamera);
  const [asset, setAsset] = useState<{
    blob: Blob;
    kind: "image" | "video";
    seconds?: number;
  } | null>(null);
  const [sample, setSample] = useState("");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recipeFile, setRecipeFile] = useState<File | null>(null);
  useEffect(() => {
    if (!asset) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(asset.blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [asset]);
  const selectFile = (file?: File) => {
    if (!file) return;
    const kind = acceptedMedia(file);
    if (!kind) {
      setError("Choose a JPG, PNG, WebP, GIF, MP4, or WebM under 40 MB.");
      return;
    }
    setAsset({ blob: file, kind });
    setSample("");
    setError("");
  };
  return (
    <Modal
      title={camera ? "Your little kitchen movie" : "What did you make?"}
      onClose={() => {
        if (!busy) onClose();
      }}
      wide
    >
      {camera ? (
        <CameraStudio
          onBack={() => setCamera(false)}
          onResult={(blob, seconds) => {
            setAsset({ blob, kind: "video", seconds });
            setSample("");
            setCamera(false);
          }}
        />
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            const d = new FormData(e.currentTarget);
            const title = String(d.get("title") || "").trim(),
              caption = String(d.get("caption") || "").trim(),
              recipe = safeRecipe(String(d.get("recipe") || ""));
            const recipeMode = String(d.get("recipeMode") || "none");
            if (!title || (!asset && !sample)) {
              setError(
                "Give your dinner a name and add a photo, clip, or sample image.",
              );
              return;
            }
            if (recipe === null) {
              setError("Recipe links must start with https:// or http://.");
              return;
            }
            const postId = crypto.randomUUID();
            let ownRecipe: Recipe | undefined;
            if (!inheritedRecipe && recipeMode === "written") {
              const parsed = parseRecipeText({
                title: String(d.get("recipeTitle") || ""),
                ingredients: String(d.get("ingredients") || ""),
                steps: String(d.get("steps") || ""),
                servings: String(d.get("servings") || ""),
                notes: String(d.get("recipeNotes") || ""),
              });
              if (!parsed) {
                setError(
                  "Add a recipe name, ingredients, and steps. One ingredient or step per line works best.",
                );
                return;
              }
              ownRecipe = {
                ...parsed,
                id: crypto.randomUUID(),
                kind: "written",
                creatorId: me.id,
                sourcePostId: postId,
              };
            }
            if (!inheritedRecipe && recipeMode === "attachment") {
              const name = String(d.get("recipeTitle") || "").trim();
              if (!name || !recipeFile) {
                setError("Add a recipe name and choose a recipe photo or PDF.");
                return;
              }
              ownRecipe = {
                id: crypto.randomUUID(),
                creatorId: me.id,
                sourcePostId: postId,
                title: name,
                kind: "attachment",
                ingredients: [],
                steps: [],
                servings: String(d.get("servings") || "").trim(),
                notes: String(d.get("recipeNotes") || "").trim(),
                attachment: {
                  assetId: `recipe-${crypto.randomUUID()}`,
                  name: recipeFile.name,
                  mimeType: recipeFile.type,
                },
              };
            }
            setBusy(true);
            let assetId = "";
            let recipeAssetId = "";
            try {
              if (asset) {
                assetId = `upload-${crypto.randomUUID()}`;
                await saveAsset(assetId, asset.blob);
              }
              if (ownRecipe?.attachment && recipeFile) {
                recipeAssetId = ownRecipe.attachment.assetId;
                await saveAsset(recipeAssetId, recipeFile);
              }
              const post: Post = {
                id: postId,
                authorId: me.id,
                title,
                caption,
                createdAt: new Date().toISOString(),
                media: asset
                  ? {
                      kind: asset.kind,
                      assetId,
                      sample: false,
                      seconds: asset.seconds,
                    }
                  : { kind: "image", assetId: sample, sample: true },
                recipeUrl: recipe,
                liked: false,
                likes: 0,
                saved: false,
                comments: [],
                ...(attribution || {}),
                ...(ownRecipe ? { recipeId: ownRecipe.id } : {}),
              };
              onPublish(post, ownRecipe);
            } catch {
              if (recipeAssetId) {
                try {
                  await removeAsset(recipeAssetId);
                } catch {}
              }
              if (assetId) {
                try {
                  await removeAsset(assetId);
                } catch {}
              }
              setError(
                "Could not save your media. Browser storage may be full or unavailable. Try a smaller file or a sample image.",
              );
              setBusy(false);
            }
          }}
        >
          <div className="composer-person">
            <Avatar person={me} />
            <div>
              <strong>{me.name}</strong>
              <p>Local demo post · not shared with real friends</p>
            </div>
          </div>
          {source && (
            <p className="source-note">
              <Icon name="spark" size={15} />
              Your take on “{source.title}”
            </p>
          )}
          {asset || sample ? (
            <div className="upload-preview">
              {asset?.kind === "video" ? (
                <video src={preview} controls muted playsInline />
              ) : (
                <img src={preview || sample} alt="Your selected dinner" />
              )}
              <button
                type="button"
                className="remove-media"
                aria-label="Remove selected media"
                onClick={() => {
                  setAsset(null);
                  setSample("");
                }}
              >
                <Icon name="close" size={16} />
              </button>
              {asset?.seconds !== undefined && (
                <span className="preview-label">
                  Your silent cooking time-lapse
                </span>
              )}
            </div>
          ) : (
            <div className="capture-options">
              <label className="upload-area">
                <Icon name="camera" size={29} />
                <strong>Show us dinner</strong>
                <span>A photo or a cooking clip. Nothing fancy.</span>
                <span className="button secondary">
                  <Icon name="upload" size={15} />
                  Choose photo or video
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                  onChange={(e) => selectFile(e.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                className="timelapse-option"
                onClick={() => {
                  setError("");
                  setCamera(true);
                }}
              >
                <span>
                  <Icon name="video" size={22} />
                </span>
                <div>
                  <strong>Make a cooking time-lapse</strong>
                  <p>Set your phone down. We’ll speed things up.</p>
                </div>
                <Icon name="arrow" size={17} />
              </button>
              <div className="sample-picker">
                <span>Just exploring? Use a sample:</span>
                {["pasta", "curry", "toast"].map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSample(`/meals/${name}.png`)}
                    aria-label={`Use sample ${name} photo`}
                  >
                    <img src={`/meals/${name}.png`} alt={name} />
                  </button>
                ))}
              </div>
            </div>
          )}
          <label>
            What’s on the plate?
            <input
              name="title"
              placeholder="Pasta again. No regrets."
              defaultValue={source ? `My take on ${source.title}` : ""}
              required
              maxLength={100}
            />
          </label>
          <label>
            A little caption <span className="muted">(optional)</span>
            <textarea
              name="caption"
              rows={2}
              placeholder="A tiny kitchen victory, a substitution, or just a dinner update…"
              maxLength={1000}
            />
          </label>
          <RecipeFields
            inherited={inheritedRecipe}
            initialUrl={source?.recipeUrl || ""}
            file={recipeFile}
            onFile={setRecipeFile}
            onError={setError}
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <span className="privacy-note">
              <Icon name="users" size={14} />
              Saved on this device
            </span>
            <button className="button primary" disabled={busy}>
              {busy ? "Saving your dinner…" : "Post dinner"}
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
