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
The initial interface provides a responsive feed, stories rail, local post composer, like interactions, people suggestions and a messaging drawer. Sample posts and story entries are demonstration content; they are not yet persisted or visible to other users.

## Roadmap
1. Authentication and user profiles
2. Persistent posts, likes, comments and follows
3. Secure image/video uploads and 24-hour stories
4. Realtime direct and group messaging
5. Notifications, discovery, communities and moderation

## Cloudflare deployment

The project is configured for Cloudflare Pages with GitHub automatic deployments.
- Build command: `npm run build`
- Build output directory: `out`
- Production branch: `main`

The current release is a frontend demonstration. Authentication, persistent social data, uploads, and realtime messaging require a configured backend and are not represented as production-ready features.
