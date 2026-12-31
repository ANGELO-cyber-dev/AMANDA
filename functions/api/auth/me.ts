import { currentUser, json, type Env } from "../../_shared/auth";

export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  try {
    const user = await currentUser(request, env);
    return json({ user: user || null });
  } catch {
    return json({ user: null, error: "Account service is temporarily unavailable." }, 503);
  }
}
