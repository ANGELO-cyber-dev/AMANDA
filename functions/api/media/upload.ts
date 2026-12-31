import { currentUser, json, type Env } from "../../_shared/auth";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg","image/png","image/webp","image/gif"]);

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in before uploading an image." }, 401);
  if (!env.MEDIA) return json({ error: "Photo storage is not enabled yet. Enable Cloudflare R2 and attach the MEDIA bucket binding." }, 503);
  const form = await request.formData().catch(()=>null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Choose an image file to upload." }, 400);
  if (!ALLOWED_TYPES.has(file.type)) return json({ error: "Use a JPG, PNG, WebP or GIF image." }, 415);
  if (file.size > MAX_IMAGE_BYTES) return json({ error: "Images must be 10 MB or smaller." }, 413);
  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const key = `users/${user.id}/images/${crypto.randomUUID()}.${extension}`;
  await env.MEDIA.put(key, file.stream(), {
    httpMetadata: { contentType:file.type, cacheControl:"public, max-age=31536000, immutable" },
    customMetadata: { ownerId:user.id },
  });
  return json({ mediaUrl:`/api/media/${encodeURIComponent(key)}` },201);
}
