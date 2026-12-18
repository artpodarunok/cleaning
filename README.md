<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/5d7b10e2-5d89-430f-8d4b-128a8525b06b

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Vercel preview

Import the GitHub repository, keep the root at the repository root, and select Vite.
The checked-in configuration installs from `bun.lock`, builds the static client,
and publishes `dist/`. It does not start `server.ts` or expose its paid AI endpoint.
The templates, SVG editing and downloads remain available. Do not add
`GEMINI_API_KEY` to frontend variables or to this repository; live AI would need
an authenticated, rate-limited server separately approved for paid requests.

Before enabling real bookings, verify that the existing Firebase project and
Firestore rules are the approved project, add the intended host in Firebase
Authentication (Authorized domains), and verify Google sign-in and booking in a
non-production environment with test data. Firestore configuration was not changed.
Keep the preview protected with Vercel Deployment Protection if it is not ready
for the public: noindex is not access control.
