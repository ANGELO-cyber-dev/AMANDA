import { currentUser, json, type Env } from "../../../../_shared/auth";

export async function onRequestGet({ env, params }: { env: Env; params: { id: string } }) {
  const result = await env.DB.prepare(
    "SELECT c.id,c.content,c.created_at,u.username,u.display_name FROM live_comments c JOIN users u ON u.id=c.user_id WHERE c.stream_id=? ORDER BY c.created_at ASC LIMIT 100"
  ).bind(params.id).all();
  return json({ comments: result.results || [] });
}

export async function onRequestPost({ request, env, params }: { request: Request; env: Env; params: { id: string } }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error:"Sign in to comment on a live video." },401);
  let body: any;
  try { body=await request.json(); } catch { return json({error:"Send a valid comment."},400); }
  const content=String(body.content||"").trim().slice(0,1000);
  if (!content) return json({error:"Write a comment first."},400);
  const stream=await env.DB.prepare("SELECT id,status FROM live_streams WHERE id=?").bind(params.id).first();
  if (!stream) return json({error:"This live broadcast was not found."},404);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO live_comments (id,stream_id,user_id,content) VALUES (?,?,?,?)").bind(id,params.id,user.id,content).run();
  return json({comment:{id,content,username:user.username,display_name:user.display_name,created_at:new Date().toISOString()}},201);
}
