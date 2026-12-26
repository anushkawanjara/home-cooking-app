# Prototype validation

## Automated checks

- Six domain tests pass: likes toggle exactly once, friends-feed visibility, saved posts after unfollowing, recipe URL protocols, upload size/type limits, and saved-data validation.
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

The user's camera was not activated. Live capture, pause/resume, export, and battery use need physical-device testing. Video-upload codec support, storage-quota exhaustion, and all browser combinations have not been tested. No real social sharing or backend exists yet.

Browser test posts are local test data and are not included in the seed data committed to GitHub.
