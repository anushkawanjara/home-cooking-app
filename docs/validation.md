# Prototype validation

## Automated checks

- Twelve domain tests pass, covering social interactions, saved-data validation, recipe text normalization, original attribution through remakes, legacy data and cycle handling, retained recipes after dinner deletion, and recipe attachment type/size limits.
- TypeScript check passes.
- Next.js production build passes locally.

## Manual checks in the production preview

Checked in the desktop in-app browser and at 390 × 844 CSS pixels:

- Feed, sample photographs, friend filters, and navigation render.
- Upload a project-owned sample PNG through the file chooser, add a title and caption, and publish a local dinner post.
- The uploaded image loads from browser storage after a page refresh.
- Like and save a sample dinner; both choices persist after refresh.
- Add a local comment and see it in the discussion dialog.
- Open Saved on mobile and see the bookmarked meals.
- Open the time-lapse setup screen and verify it explains camera-only access and foreground recording.
- No browser console errors were reported during these flows.

Recipe update checks:

- Publish a written recipe with ingredients, directions, and servings, then open it from its dinner post.
- Make a second dinner from that recipe. Both dinner posts open the shared recipe, which credits its original creator and lists both versions.
- Follow the recipe back to its original dinner and verify the links survive a refresh.
- Attach a project-owned PNG as a recipe file, publish it, and verify its image and download link render from browser storage.
- Inspect the recipe attachment dialog at 390 × 844 CSS pixels. The content fits the screen and scrolls within the dialog.
- No console warnings or errors appeared during the recipe checks. PDF acceptance is covered by the file-validation test; the browser upload check used a PNG.

The user's camera was not activated. Live capture, pause/resume, export, and battery use need physical-device testing. Video-upload codec support, storage-quota exhaustion, and all browser combinations have not been tested. No real social sharing or backend exists yet.

Browser test posts are local test data and are not included in the seed data committed to GitHub.
