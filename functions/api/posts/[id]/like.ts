import { currentUser, json, type Env } from "../../../_shared/auth";

export async function onRequestPost({ request, env, params }: { request: Request; env: Env; params: { id: string } }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to like posts." }, 401);
  const postId = params.id;
  const existing = await env.DB.prepare("SELECT post_id FROM likes WHERE user_id = ? AND post_id = ?").bind(user.id, postId).first();
  if (existing) {
    await env.DB.prepare("DELETE FROM likes WHERE user_id = ? AND post_id = ?").bind(user.id, postId).run();
    return json({ liked: false });
  }
  try {
    await env.DB.prepare("INSERT INTO likes (user_id,post_id) VALUES (?,?)").bind(user.id, postId).run();
    return json({ liked: true });
  } catch {
    return json({ error: "This post could not be liked." }, 404);
  }
}
