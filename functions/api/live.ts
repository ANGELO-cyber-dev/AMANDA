import { currentUser, json, type Env } from "../_shared/auth";

const accountId = (env: Env) => env.CF_ACCOUNT_ID || "20ba5bca9dfda49c2848492f2e58033a";

export async function onRequestGet({ env }: { env: Env }) {
  const result = await env.DB.prepare(
    "SELECT l.id,l.stream_uid,l.title,l.status,l.created_at,l.whep_url,u.username,u.display_name FROM live_streams l JOIN users u ON u.id=l.user_id WHERE l.status <> 'ended' ORDER BY l.created_at DESC LIMIT 50"
  ).all();
  return json({ streams: result.results || [] });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in before going live." }, 401);
  if (!env.STREAM_API_TOKEN) return json({ error: "Live video is not enabled on this Cloudflare account yet. Enable Stream and add STREAM_API_TOKEN in Pages settings." }, 503);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please enter a live title." }, 400); }
  const title = String(body.title || "").trim().slice(0,120);
  if (!title) return json({ error: "A live title is required." }, 400);
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId(env)}/stream/live_inputs`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.STREAM_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ meta: { name:title, app:"AMANDA", ownerId:user.id }, recording: { mode:"off" } }),
    });
    const data: any = await response.json();
    if (!response.ok || !data.success) throw new Error(data.errors?.[0]?.message || "Cloudflare could not create a live input.");
    const live = data.result;
    const whipUrl = live?.webRTC?.url;
    const whepUrl = live?.webRTCPlayback?.url;
    if (!live?.uid || !whipUrl || !whepUrl) throw new Error("Cloudflare did not return WebRTC broadcast and playback URLs. Check that Stream WebRTC is enabled.");
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO live_streams (id,user_id,stream_uid,title,status,whip_url,whep_url) VALUES (?,?,?,?, 'created',?,?)")
      .bind(id,user.id,live.uid,title,whipUrl,whepUrl).run();
    return json({ stream:{id,uid:live.uid,title,status:"created",whepUrl,username:user.username,display_name:user.display_name} , whipUrl },201);
  } catch(error) {
    return json({ error:error instanceof Error?error.message:"Could not prepare your live broadcast." },503);
  }
}
