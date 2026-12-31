# Amanda

Amanda is a mobile-first social networking application. This repository is independent of all other projects.

## Stack
- Next.js 15, React 19 and TypeScript
- Supabase packages prepared for authentication, database, storage and realtime
- Responsive CSS and Lucide icons

## Run locally
```bash
npm install
npm run dev
```

## Backend configuration
Create a Supabase project and add to `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```
Never expose a Supabase service-role key in browser code.

## Current implementation
The app now includes Cloudflare Pages Functions for authentication, persistent posts, likes, comments, follows, text stories, and private messaging APIs. The Live experience uses Cloudflare Stream WebRTC (WHIP/WHEP) for native browser camera and microphone broadcasting, in-app playback, persistent live comments and live status. Creators do not need OBS or another encoder. Photo upload and delivery routes are prepared for an R2 bucket binding named `MEDIA`.

## Cloudflare media setup
The following account-level steps are required before media features can run:
1. Enable Cloudflare R2 in the Cloudflare Dashboard and create a bucket named `amanda-social-media`.
2. Attach that bucket to the Pages project as the `MEDIA` binding for both production and preview.
3. Enable Cloudflare Stream on the account.
4. Add a Pages environment secret named `STREAM_API_TOKEN` with Stream edit permission. Do not put this token in GitHub or browser code.
5. The `CF_ACCOUNT_ID` environment variable is configured by the deployment setup.

Live broadcasting uses Cloudflare Stream WebRTC. Each broadcast uses a private WHIP publish URL and a WHEP playback URL. WebRTC live inputs currently do not support Cloudflare recording/replay or native live viewer counts; those will need a separate recording workflow and app-side audience metrics. Video uploads use Stream direct-upload URLs. Photo uploads use the R2 `MEDIA` binding.

## Remaining production work
- Attach and test R2 and Cloudflare Stream on the account.
- Add a separate replay/recording workflow for WebRTC broadcasts, resumable large-file uploads and a reliable video processing state/webhook.
- Add realtime delivery for chat, notifications, and presence.
- Finish user profile pages, privacy controls, reporting, moderation, and account verification.
- Complete security, abuse, load, accessibility and mobile testing before public launch.

## Cloudflare deployment

The project is configured for Cloudflare Pages with GitHub automatic deployments.
- Build command: `npm run build`
- Build output directory: `out`
- Production branch: `main`

AMANDA has working Cloudflare Pages Function APIs for account sessions, persistent posts and live comments, and a WebRTC live-video experience in active development. Live video requires Cloudflare Stream to be enabled and `STREAM_API_TOKEN` configured. The project still needs full moderation, privacy, notifications, audience metrics, replay recording, security and scale testing before public production launch.
