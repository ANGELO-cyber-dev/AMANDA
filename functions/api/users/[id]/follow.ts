import { currentUser, json, type Env } from "../../../_shared/auth";

export async function onRequestPost({ request, env, params }: { request: Request; env: Env; params: { id: string } }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to follow people." }, 401);
  if (user.id === params.id) return json({ error: "You cannot follow yourself." }, 400);
  const target = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(params.id).first();
  if (!target) return json({ error: "That profile could not be found." }, 404);
  const existing = await env.DB.prepare("SELECT follower_id FROM follows WHERE follower_id = ? AND following_id = ?").bind(user.id,params.id).first();
  if (existing) {
    await env.DB.prepare("DELETE FROM follows WHERE follower_id = ? AND following_id = ?").bind(user.id,params.id).run();
    return json({ following: false });
  }
  await env.DB.prepare("INSERT INTO follows (follower_id,following_id) VALUES (?,?)").bind(user.id,params.id).run();
  return json({ following: true });
}
