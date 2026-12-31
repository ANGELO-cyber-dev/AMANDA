import { currentUser, json, sessionCookie, type Env } from "../../_shared/auth";

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.split(";").map(part => part.trim()).find(part => part.startsWith("amanda_session="))?.slice("amanda_session=".length);
  const user = await currentUser(request, env);
  if (token && user) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const hash = btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(hash).run();
  }
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
}
