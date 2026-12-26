# Supper — home cooking prototype

A casual, friends-first cooking diary. Working title: **Supper**. A separate project from the roommates app.

Post an ordinary dinner, see what your friends made, save something for later, or record a short cooking time-lapse. Recipes are optional. No rankings, calorie counts, or meal planning required.

## What works

- Chronological feed of sample friends, with friend filters.
- Local likes, comments, saved meals, search within saved meals, and a personal cooking diary.
- Follow/unfollow sample profiles and edit the local demo profile.
- Post a sample photo, an uploaded photo, an uploaded cooking clip, or a browser-recorded time-lapse.
- Add an original recipe with ingredients, steps, servings, and notes, or attach a recipe photo/PDF (up to 10 MB).
- “I made this too” links a new dinner to the same original recipe, including when remaking another person's version. Creator credit and a browsable list of versions appear on the recipe.
- Recipes remain separate from dinner posts: removing the original dinner does not remove its recipe or other versions. Recipe attachments stay stored until browser data is cleared; there is no recipe-delete feature yet.
- Remove your own posts, including their uploaded media.
- Browser persistence: post metadata in localStorage, uploaded media in IndexedDB.

## Time-lapse recording

Camera access is requested only when **Enable camera preview** is clicked. It uses video only, never the microphone. Press **Start cooking** after the preview is ready. The app samples a 640 × 480 JPEG every five active seconds, up to 240 frames / 20 minutes, then exports a short silent video using canvas and MediaRecorder. Recordings pause when the page is hidden and require manual resume. Leaving the recording screen stops camera tracks and discards unposted footage.

Camera access requires HTTPS or localhost. Browser support for camera and video export varies; recent Chrome/Edge are the initial targets. Uploaded photos and videos remain alternatives. The app does not record in the background and does not transcribe recipes. No music is added.

## This is a local demo

There are **no real accounts, invitations, social backend, public posts, or cross-device sharing**. Followed people and existing posts are samples. Nothing in the posting, recording, or comment flow is uploaded to a server. No analytics are included.

Uploaded dinner files must be supported images or videos under 40 MB. Recipe attachments must be PDFs, JPGs, PNGs, or WebPs under 10 MB. Browser storage can fill up or be cleared. Clearing site data removes local posts/media. Different deployment URLs and devices have separate data. Sample food photos are AI-generated original project assets; see [asset notes](docs/assets.md).

Google Fonts supplies the UI fonts, and Next.js serves/optimizes bundled sample photos. User uploads use local object URLs. Recipe links are optional external links and must use HTTP(S).

## Run

Node.js 22 or newer:

```sh
npm ci
npm run dev
```

Open http://localhost:3001. No environment variables required.

```sh
npm test
npm run typecheck
npm run build
```

## Deploy to Vercel

Import this repository with the **Next.js** preset, repository root as the root directory, and default build settings. No Supabase project or environment variables are needed for this prototype. A deployment still stores each visitor's data only in that visitor's browser.

## Next steps

1. Test whether friends actually want to share casual meals and time-lapses repeatedly.
2. Verify camera positioning, foreground recording, battery use, and export on physical iPhones and Android devices.
3. Add a dedicated Supabase project: authentication, accepted friendships, audience permissions, private media storage, and signed media URLs.
4. Add friend invitations and cross-device posting only after authorization rules and media privacy are tested.

Keep this project's database, storage, and deployment separate from Roomie.
