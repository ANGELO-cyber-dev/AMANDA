import { createSession, json, sessionCookie, verifyPassword, type Env } from "../../_shared/auth";

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Please send valid form data." }, 400); }

  const identity = String(body?.identity || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (!identity || !password) return json({ error: "Enter your email or username and password." }, 400);
  if (identity.length > 254 || password.length > 128)
    return json({ error: "The email, username or password is incorrect." }, 401);

  try {
    const user = await env.DB.prepare(
      "SELECT id,email,username,display_name,password_hash,password_salt FROM users WHERE email = ? OR username = ?"
    ).bind(identity, identity).first();

    if (!user || !(await verifyPassword(password, user.password_salt, user.password_hash)))
      return json({ error: "The email, username or password is incorrect. If you haven't registered yet, create an account first." }, 401);

    const session = await createSession(user.id);
    await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)")
      .bind(session.tokenHash, user.id, session.expires).run();

    return json(
      { user: { id: user.id, email: user.email, username: user.username, display_name: user.display_name } },
      200,
      { "Set-Cookie": sessionCookie(session.token) }
    );
  } catch {
    return json({ error: "Sign-in is temporarily unavailable. Please try again in a moment." }, 503);
  }
}
