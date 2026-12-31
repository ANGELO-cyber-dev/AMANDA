import { json, type Env } from "../../_shared/auth";

export async function onRequestGet({ env, params }: { env: Env; params: { key: string } }) {
  if (!env.MEDIA) return json({ error: "Photo storage is not configured." },503);
  const key = params.key;
  if (!key || key.includes("..") || key.startsWith("/")) return json({ error:"Image not found." },404);
  const object = await env.MEDIA.get(key);
  if (!object) return json({ error:"Image not found." },404);
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag",object.httpEtag);
  headers.set("Cache-Control","public, max-age=31536000, immutable");
  return new Response(object.body,{headers});
}
