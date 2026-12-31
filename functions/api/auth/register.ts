import { createSession, hashPassword, json, sessionCookie, type Env } from "../../_shared/auth";

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid form data." }, 400); }

  const email = String(body?.email || "").trim().toLowerCase();
  const username = String(body?.username || "").trim().toLowerCase();
  const displayName = String(body?.displayName || "").trim();
  const password = String(body?.password || "");

  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || email.length > 254)
    return json({ error: "Enter a valid email address." }, 400);
  if (!/^[a-z0-9_]{3,20}$/.test(username))
    return json({ error: "Username must be 3–20 characters using letters, numbers or underscores." }, 400);
  if (displayName.length < 2 || displayName.length > 60)
    return json({ error: "Your display name must be 2–60 characters." }, 400);
  if (password.length < 10 || password.length > 128)
    return json({ error: "Use a password between 10 and 128 characters." }, 400);

  try {
    if (!env.DB) throw new Error("D1 binding DB is missing");
    const { salt, hash } = await hashPassword(password);
    const id = crypto.randomUUID();
    const session = await createSession(id);

    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id,email,username,display_name,password_hash,password_salt) VALUES (?,?,?,?,?,?)")
        .bind(id, email, username, displayName, hash, salt),
      env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)")
        .bind(session.tokenHash, id, session.expires),
    ]);

    return json(
      { user: { id, email, username, display_name: displayName } },
      201,
      { "Set-Cookie": sessionCookie(session.token) }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("AMANDA registration failure:", message);
    if (/unique constraint|users\\.email|users\\.username/i.test(message))
      return json({ error: "That email or username is already registered. Try signing in instead." }, 409);
    return json({ error: "We couldn't create your account right now. Please try again." }, 503);
  }
}
