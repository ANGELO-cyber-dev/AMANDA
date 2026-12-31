import { currentUser, json, type Env } from "../_shared/auth";

const accountId = (env: Env) => env.CF_ACCOUNT_ID || "20ba5bca9dfda49c2848492f2e58033a";

async function streamRequest(env: Env, path: string, init: RequestInit = {}) {
  if (!env.STREAM_API_TOKEN) throw new Error("Cloudflare Stream is not configured yet. Add STREAM_API_TOKEN in Cloudflare Pages settings.");
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId(env)}/stream/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.STREAM_API_TOKEN}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const data: any = await response.json();
  if (!response.ok || !data.success) throw new Error(data.errors?.[0]?.message || "Cloudflare Stream request failed.");
  return data.result;
}

export async function onRequestGet({ env }: { env: Env }) {
  const result = await env.DB.prepare(
    "SELECT l.id,l.stream_uid,l.title,l.status,l.created_at,u.username,u.display_name FROM live_streams l JOIN users u ON u.id=l.user_id WHERE l.status <> 'ended' ORDER BY l.created_at DESC LIMIT 50"
  ).all();
  return json({ streams: (result.results || []).map((s:any)=>({...s,playbackUrl:`https://videodelivery.net/${s.stream_uid}/iframe`})) });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in before starting a live broadcast." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please enter a broadcast title." }, 400); }
  const title = String(body.title || "").trim().slice(0,120);
  if (!title) return json({ error: "A broadcast title is required." }, 400);
  try {
    const live = await streamRequest(env, "live_inputs", {
      method: "POST",
      body: JSON.stringify({
        enabled: true,
        meta: { name: title, app: "AMANDA", ownerId: user.id },
        recording: { mode: "automatic", requireSignedURLs: false, timeoutSeconds: 0, hideLiveViewerCount: false },
      }),
    });
    if (!live?.uid || !live?.rtmps?.url || !live?.rtmps?.streamKey) throw new Error("Cloudflare did not return a complete live broadcast configuration.");
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO live_streams (id,user_id,stream_uid,title,status) VALUES (?,?,?,?, 'created')").bind(id,user.id,live.uid,title).run();
    return json({
      stream: { id, uid: live.uid, title, status: "created", playbackUrl: `https://videodelivery.net/${live.uid}/iframe` },
      broadcaster: { ingestUrl: live.rtmps.url, streamKey: live.rtmps.streamKey },
      instructions: "Keep the stream key private. Paste the ingest URL and stream key into OBS or another RTMPS encoder, then start streaming.",
    }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not create the live broadcast." }, 503);
  }
}
