import { currentUser, json, type Env } from "../_shared/auth";

export async function onRequestGet({ env }: { env: Env }) {
  const result = await env.DB.prepare("SELECT s.id,s.content,s.created_at,s.expires_at,u.id AS user_id,u.username,u.display_name FROM stories s JOIN users u ON u.id=s.user_id WHERE s.expires_at > ? ORDER BY s.created_at DESC LIMIT 100")
    .bind(new Date().toISOString()).all();
  return json({ stories: result.results || [] });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to share a story." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid story data." }, 400); }
  const content = String(body.content || "").trim();
  if (!content || content.length > 500) return json({ error: "Stories must contain 1–500 characters." }, 400);
  const id = crypto.randomUUID();
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO stories (id,user_id,content,expires_at) VALUES (?,?,?,?)").bind(id,user.id,content,expires).run();
  return json({ story: { id, content, username:user.username, display_name:user.display_name, expires_at:expires } }, 201);
}
