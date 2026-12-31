import { hashSessionToken, json, readSessionToken, sessionCookie, type Env } from "../../_shared/auth";

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  try {
    const token = readSessionToken(request);
    if (token) {
      const tokenHash = await hashSessionToken(token);
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    }
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
  } catch {
    return json({ error: "Could not sign out cleanly. Please try again." }, 503, { "Set-Cookie": sessionCookie("", 0) });
  }
}
