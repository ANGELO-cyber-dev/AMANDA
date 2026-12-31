import { currentUser, json, type Env } from "../_shared/auth";

export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  const result = await env.DB.prepare(
    "SELECT p.id,p.content,p.media_url,p.created_at,u.id AS user_id,u.username,u.display_name,(SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes,(SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) AS comments,EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=?) AS liked FROM posts p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 50"
  ).bind(user?.id || "").all();
  return json({ posts: result.results || [] });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to publish a post." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid post data." }, 400); }
  const content = String(body.content || "").trim();
  if (!content || content.length > 5000) return json({ error: "Posts must contain 1–5,000 characters." }, 400);
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO posts (id,user_id,content) VALUES (?,?,?)").bind(id, user.id, content).run();
  return json({ post: { id, user_id: user.id, username: user.username, display_name: user.display_name, content, likes: 0, comments: 0 } }, 201);
}
