import { currentUser, json, type Env } from "../../_shared/auth";

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in before uploading a video." }, 401);
  if (!env.STREAM_API_TOKEN) return json({ error: "Cloudflare Stream is not configured yet. Add STREAM_API_TOKEN in Cloudflare Pages settings." }, 503);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please provide a video title." }, 400); }
  const title = String(body.title || "Untitled video").trim().slice(0,120);
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID || "20ba5bca9dfda49c2848492f2e58033a"}/stream/direct_upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.STREAM_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ maxDurationSeconds: 600, creator: user.id, requireSignedURLs: false, meta: { name: title, app: "AMANDA" } }),
  });
  const data: any = await response.json();
  if (!response.ok || !data.success || !data.result?.uploadURL || !data.result?.uid) {
    return json({ error: data.errors?.[0]?.message || "Could not create a secure video upload URL." }, 503);
  }
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO videos (id,user_id,stream_uid,title,status) VALUES (?,?,?,?, 'uploading')").bind(id,user.id,data.result.uid,title).run();
  return json({ video: { id, uid:data.result.uid, title, playbackUrl:`https://videodelivery.net/${data.result.uid}/iframe` }, uploadURL:data.result.uploadURL }, 201);
}
