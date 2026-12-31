import { currentUser, json, type Env } from "../../../_shared/auth";

export async function onRequestGet({ env, params }: { env: Env; params: { id: string } }) {
  const result = await env.DB.prepare(
    "SELECT c.id,c.content,c.created_at,u.username,u.display_name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? ORDER BY c.created_at ASC LIMIT 100"
  ).bind(params.id).all();
  return json({ comments: result.results || [] });
}

export async function onRequestPost({ request, env, params }: { request: Request; env: Env; params: { id: string } }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to comment." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid comment data." }, 400); }
  const content = String(body.content || "").trim();
  if (!content || content.length > 2000) return json({ error: "Comments must contain 1–2,000 characters." }, 400);
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO comments (id,user_id,post_id,content) VALUES (?,?,?,?)").bind(id,user.id,params.id,content).run();
  } catch {
    return json({ error: "That post could not be found." }, 404);
  }
  return json({ comment: { id, content, username:user.username, display_name:user.display_name } }, 201);
}
