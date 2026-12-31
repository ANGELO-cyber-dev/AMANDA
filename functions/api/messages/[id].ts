import { currentUser, json, type Env } from "../../_shared/auth";

export async function onRequestGet({ request, env, params }: { request: Request; env: Env; params: { id: string } }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to view messages." }, 401);
  const member = await env.DB.prepare("SELECT user_id FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(params.id,user.id).first();
  if (!member) return json({ error: "Conversation not found." }, 404);
  const result = await env.DB.prepare("SELECT m.id,m.content,m.created_at,m.sender_id,u.username,u.display_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? ORDER BY m.created_at ASC LIMIT 200").bind(params.id).all();
  return json({ messages: result.results || [] });
}

export async function onRequestPost({ request, env, params }: { request: Request; env: Env; params: { id: string } }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to send messages." }, 401);
  const member = await env.DB.prepare("SELECT user_id FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(params.id,user.id).first();
  if (!member) return json({ error: "Conversation not found." }, 404);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid message data." }, 400); }
  const content = String(body.content || "").trim();
  if (!content || content.length > 4000) return json({ error: "Messages must contain 1–4,000 characters." }, 400);
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO messages (id,conversation_id,sender_id,content) VALUES (?,?,?,?)").bind(id,params.id,user.id,content).run();
  return json({ message:{ id,content,sender_id:user.id,created_at:new Date().toISOString() } },201);
}
