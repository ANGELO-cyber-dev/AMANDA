import { currentUser, json, type Env } from "../_shared/auth";

export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to view messages." }, 401);
  const result = await env.DB.prepare(
    "SELECT c.id,c.created_at,other.id AS other_user_id,other.username AS other_username,other.display_name AS other_display_name,(SELECT content FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,(SELECT created_at FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message_at FROM conversation_members mine JOIN conversations c ON c.id=mine.conversation_id JOIN conversation_members theirs ON theirs.conversation_id=c.id AND theirs.user_id<>? JOIN users other ON other.id=theirs.user_id WHERE mine.user_id=? ORDER BY last_message_at DESC LIMIT 50"
  ).bind(user.id,user.id).all();
  return json({ conversations: result.results || [] });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to send messages." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid message data." }, 400); }
  const recipient = String(body.recipient || "").trim().toLowerCase();
  const content = String(body.content || "").trim();
  if (!recipient || !content || content.length > 4000) return json({ error: "Choose a recipient and enter a message of up to 4,000 characters." }, 400);
  const target = await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(recipient.replace(/^@/,"")).first();
  if (!target) return json({ error: "No user was found with that username." }, 404);
  if (target.id === user.id) return json({ error: "You cannot message yourself." }, 400);
  let conversation = await env.DB.prepare("SELECT mine.conversation_id AS id FROM conversation_members mine JOIN conversation_members theirs ON theirs.conversation_id=mine.conversation_id WHERE mine.user_id=? AND theirs.user_id=?").bind(user.id,target.id).first();
  if (!conversation) {
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO conversations (id) VALUES (?)").bind(id).run();
    await env.DB.prepare("INSERT INTO conversation_members (conversation_id,user_id) VALUES (?,?),(?,?)").bind(id,user.id,id,target.id).run();
    conversation = { id };
  }
  const messageId = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO messages (id,conversation_id,sender_id,content) VALUES (?,?,?,?)").bind(messageId,conversation.id,user.id,content).run();
  return json({ conversation_id:conversation.id, message:{ id:messageId,content,sender_id:user.id,created_at:new Date().toISOString() } },201);
}
