import { currentUser, json, type Env } from "../../_shared/auth";

export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  return json({ user: user || null });
}
