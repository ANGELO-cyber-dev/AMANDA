import { currentUser, json, type Env } from "../../../_shared/auth";

export async function onRequestPost({ request, env, params }: { request:Request; env:Env; params:{id:string} }) {
  const user=await currentUser(request,env);
  if(!user) return json({error:"Sign in to manage your live video."},401);
  let body:any;
  try { body=await request.json(); } catch { return json({error:"Invalid live status."},400); }
  const status=String(body.status||"");
  if(status!=="live"&&status!=="ended") return json({error:"Unsupported live status."},400);
  const stream=await env.DB.prepare("SELECT id FROM live_streams WHERE id=? AND user_id=?").bind(params.id,user.id).first();
  if(!stream) return json({error:"Live broadcast not found."},404);
  if(status==="ended") {
    await env.DB.prepare("UPDATE live_streams SET status='ended',ended_at=? WHERE id=? AND user_id=?").bind(new Date().toISOString(),params.id,user.id).run();
  } else {
    await env.DB.prepare("UPDATE live_streams SET status='live' WHERE id=? AND user_id=?").bind(params.id,user.id).run();
  }
  return json({success:true,status});
}
