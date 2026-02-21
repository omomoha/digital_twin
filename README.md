# Digital Twin

Build an AI that speaks as you. Define your profile, knowledge base, and voice; chat with your twin or **share it as a URL** so others can talk to it (e.g. as a mentor). Only you (the admin) can edit the profile and knowledge base; shared users can only chat.

## Run locally

```bash
npm install
npm run dev
```

- App: http://localhost:5173  
- API (twin + LinkedIn/article fetch): http://localhost:3001 (proxied via Vite)

On the **Profile** tab, edit your twin and use **Share as URL** → **Publish to get share URL**. Your share link is `http://localhost:5173/chat/<twin-id>`. Anyone opening that URL sees chat-only (no profile or knowledge base editing).

## Deploy (share your twin as a live URL)

### 1. Deploy to Vercel

1. Push the repo to GitHub and import the project in [Vercel](https://vercel.com).
2. Vercel will use `vercel.json`: build `npm run build`, output `dist`, and serve the API from `/api`.

### 2. Storage for shared twins (required for share URL)

The share-URL feature stores twin data in **Vercel KV** (or compatible Redis). Without it, Publish will fail in production.

1. In the Vercel project: **Storage** → create a **KV** store (or add **Upstash Redis** from the marketplace).
2. Connect it to the project so the env vars `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set.

### 3. Environment variables

- **OpenAI (for chat):** In the Vercel project, add `VITE_OPENAI_API_KEY` so the frontend can call the API. (Only the app that runs the chat needs this; visitors to your share URL use the same app, so they use your key unless you change architecture.)
- **KV:** Filled automatically when you connect the KV store.

After deployment, your live share URL is `https://<your-project>.vercel.app/chat/<twin-id>`.

### 4. Admin-only updates

- Only the browser that **published** the twin (or that has the same profile and publishes again) has the **Update twin** and **Unpublish** actions. The admin secret is stored in that browser’s localStorage.
- Visitors to the share URL only see the **Chat** page; they cannot edit the profile or knowledge base.

## Project structure

- `src/` – React app (Profile + Chat, routing).
- `src/pages/AdminPage.tsx` – Full app at `/` (profile + chat).
- `src/pages/ShareChatPage.tsx` – Read-only chat at `/chat/:twinId`.
- `api/twin/` – Vercel serverless: create twin (POST), get (GET), update (PUT, admin-only).
- `server/index.js` – Express server for local dev (twin + LinkedIn/article APIs).
