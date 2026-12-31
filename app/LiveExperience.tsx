"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, MessageCircle, Radio, Video, VideoOff, Mic, MicOff, X } from "lucide-react";

type LiveStream = { id:string; stream_uid:string; title:string; status:string; created_at:string; whep_url:string; username:string; display_name:string };
type Comment = { id:string; content:string; username:string; display_name:string; created_at:string };

async function waitForIce(pc:RTCPeerConnection) {
  if (pc.iceGatheringState === "complete") return;
  await new Promise<void>(resolve => {
    const timeout = setTimeout(resolve, 5000);
    const done = () => { if (pc.iceGatheringState === "complete") { clearTimeout(timeout); pc.removeEventListener("icegatheringstatechange", done); resolve(); } };
    pc.addEventListener("icegatheringstatechange", done);
  });
}

export default function LiveExperience({ user, onRequireAuth }: { user:any; onRequireAuth:()=>void }) {
  const [streams,setStreams]=useState<LiveStream[]>([]);
  const [title,setTitle]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [broadcasting,setBroadcasting]=useState(false);
  const [broadcastId,setBroadcastId]=useState<string|null>(null);
  const [comments,setComments]=useState<Comment[]>([]);
  const [comment,setComment]=useState("");
  const [watching,setWatching]=useState<LiveStream|null>(null);
  const [muted,setMuted]=useState(false);
  const [cameraOff,setCameraOff]=useState(false);
  const [likes,setLikes]=useState<Record<string,number>>({});
  const previewRef=useRef<HTMLVideoElement>(null);
  const playerRef=useRef<HTMLVideoElement>(null);
  const publishPc=useRef<RTCPeerConnection|null>(null);
  const playPc=useRef<RTCPeerConnection|null>(null);
  const localMedia=useRef<MediaStream|null>(null);
  const whipSession=useRef<string|null>(null);

  async function refresh() {
    try { const r=await fetch("/api/live"); const d=await r.json(); if(r.ok) setStreams(d.streams||[]); } catch {}
  }
  useEffect(()=>{ refresh(); const timer=setInterval(refresh,10000); return ()=>clearInterval(timer); },[]);
  useEffect(()=>{
    if(!watching){setComments([]);return;}
    let active=true;
    const load=async()=>{try{const r=await fetch(`/api/live/${watching.id}/comments`);const d=await r.json();if(active&&r.ok)setComments(d.comments||[]);}catch{}};
    load(); const timer=setInterval(load,4000);
    return ()=>{active=false;clearInterval(timer);};
  },[watching?.id]);

  async function startBroadcast() {
    if(!user){onRequireAuth();return;}
    setBusy(true);setError("");
    let media:MediaStream|null=null;
    try {
      media=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},audio:true});
      localMedia.current=media;
      if(previewRef.current) previewRef.current.srcObject=media;
      const response=await fetch("/api/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:title.trim()||"Live on AMANDA"})});
      const data=await response.json().catch(()=>({error:"Live service returned an invalid response."}));
      if(!response.ok) throw new Error(data.error||"Could not create the live broadcast.");
      const pc=new RTCPeerConnection();
      publishPc.current=pc;
      media.getTracks().forEach(track=>pc.addTransceiver(track,{direction:"sendonly"}));
      const offer=await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIce(pc);
      const publish=await fetch(data.whipUrl,{method:"POST",headers:{"Content-Type":"application/sdp"},body:pc.localDescription?.sdp});
      if(!publish.ok) throw new Error(`Could not connect to live video (WHIP ${publish.status}).`);
      const answer=await publish.text();
      await pc.setRemoteDescription({type:"answer",sdp:answer});
      const location=publish.headers.get("Location");
      whipSession.current=location?new URL(location,data.whipUrl).toString():null;
      setBroadcastId(data.stream.id);
      const statusResponse=await fetch(`/api/live/${data.stream.id}/status`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"live"})});
      if(!statusResponse.ok) throw new Error("Your camera connected, but AMANDA could not publish your live status.");
      setBroadcasting(true);
      await refresh();
    } catch(e) {
      media?.getTracks().forEach(t=>t.stop());
      localMedia.current=null;
      publishPc.current?.close();publishPc.current=null;
      setError(e instanceof Error?e.message:"Could not start your live video. Check camera and microphone permissions.");
    } finally {setBusy(false);}
  }

  async function stopBroadcast() {
    try { if(whipSession.current) await fetch(whipSession.current,{method:"DELETE"}); } catch {}
    if(broadcastId) await fetch(`/api/live/${broadcastId}/status`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"ended"})}).catch(()=>{});
    publishPc.current?.close();publishPc.current=null;
    localMedia.current?.getTracks().forEach(t=>t.stop());localMedia.current=null;
    if(previewRef.current) previewRef.current.srcObject=null;
    whipSession.current=null;setBroadcastId(null);setBroadcasting(false);setCameraOff(false);setMuted(false);await refresh();
  }

  async function watch(stream:LiveStream) {
    setError("");
    playPc.current?.close();playPc.current=null;
    if(playerRef.current) playerRef.current.srcObject=null;
    setWatching(stream);
    try {
      const pc=new RTCPeerConnection();playPc.current=pc;
      pc.addTransceiver("video",{direction:"recvonly"});
      pc.addTransceiver("audio",{direction:"recvonly"});
      const media=new MediaStream();
      if(playerRef.current) playerRef.current.srcObject=media;
      pc.ontrack=e=>{e.track&&media.addTrack(e.track);};
      const offer=await pc.createOffer();await pc.setLocalDescription(offer);await waitForIce(pc);
      const response=await fetch(stream.whep_url,{method:"POST",headers:{"Content-Type":"application/sdp"},body:pc.localDescription?.sdp});
      if(!response.ok) throw new Error(`Could not join this live video (WHEP ${response.status}).`);
      await pc.setRemoteDescription({type:"answer",sdp:await response.text()});
    } catch(e) {setError(e instanceof Error?e.message:"Could not play this live video.");}
  }

  async function sendComment(e:React.FormEvent) {
    e.preventDefault();if(!watching||!comment.trim())return;
    if(!user){onRequireAuth();return;}
    const r=await fetch(`/api/live/${watching.id}/comments`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:comment.trim()})});
    const d=await r.json().catch(()=>({error:"Could not send comment."}));
    if(!r.ok){setError(d.error||"Could not send comment.");return;}
    setComments(old=>[...old,d.comment]);setComment("");
  }

  function closePlayer(){playPc.current?.close();playPc.current=null;if(playerRef.current)playerRef.current.srcObject=null;setWatching(null);}
  function toggleMic(){const track=localMedia.current?.getAudioTracks()[0];if(track){track.enabled=!track.enabled;setMuted(!track.enabled);}}
  function toggleCamera(){const track=localMedia.current?.getVideoTracks()[0];if(track){track.enabled=!track.enabled;setCameraOff(!track.enabled);}}

  useEffect(()=>()=>{publishPc.current?.close();playPc.current?.close();localMedia.current?.getTracks().forEach(t=>t.stop());},[]);

  return <section className="amanda-live">
    <div className="amanda-live-heading"><div><p className="eyebrow">AMANDA LIVE</p><h2>Live, together.</h2><p>Go live from your camera, watch your people and join the conversation.</p></div><span className="live-pill"><i/> LIVE VIDEO</span></div>
    <div className="live-create-card">
      <div className="live-create-copy"><span className="live-camera-icon"><Video size={22}/></span><div><b>Start a live video</b><small>Use your phone or computer camera. No streaming software required.</small></div></div>
      <input aria-label="Live video title" value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder="What do you want to talk about?"/>
      {!broadcasting?<button className="go-live-button" disabled={busy} onClick={startBroadcast}><Radio size={17}/>{busy?"Connecting camera…":"Go Live"}</button>:<button className="end-live-button" onClick={stopBroadcast}>End live video</button>}
      {broadcasting&&<div className="live-preview-wrap"><video ref={previewRef} autoPlay muted playsInline/><span className="live-on-air">● YOU ARE LIVE</span><div className="live-controls"><button onClick={toggleMic}>{muted?<MicOff/>:<Mic/>}</button><button onClick={toggleCamera}>{cameraOff?<VideoOff/>:<Video/>}</button></div></div>}
    </div>
    {error&&<p className="auth-error live-error">{error}</p>}
    <div className="live-feed-heading"><h3>Live now</h3><span>{streams.length} broadcasts</span></div>
    {streams.length===0?<div className="live-empty"><Video size={28}/><b>No one is live right now</b><p>When people you follow start broadcasting, their live videos will appear here.</p></div>:<div className="live-social-grid">{streams.map(stream=><article className="live-social-card" key={stream.id}><div className="live-social-video"><div className="live-card-overlay"><span className="live-on-air">● LIVE</span><span className="live-viewers">Live video</span></div><button onClick={()=>watch(stream)}>Watch live</button></div><div className="live-social-meta"><b>{stream.title}</b><small>{stream.display_name||stream.username||"AMANDA member"} · @{stream.username}</small><div><button onClick={()=>setLikes(old=>({...old,[stream.id]:(old[stream.id]||0)+1}))}><Heart size={16}/> {likes[stream.id]||0}</button><button onClick={()=>watch(stream)}><MessageCircle size={16}/> Join chat</button></div></div></article>)}</div>}
    {watching&&<div className="live-viewer-backdrop" onClick={closePlayer}><section className="live-viewer-modal" onClick={e=>e.stopPropagation()}><header><div><span className="live-on-air">● LIVE</span><b>{watching.title}</b></div><button onClick={closePlayer}><X/></button></header><video ref={playerRef} autoPlay playsInline controls/><div className="live-viewer-body"><div className="live-comments"><b>Live comments</b>{comments.map(c=><p key={c.id}><strong>{c.display_name||c.username}</strong> {c.content}</p>)}</div><form onSubmit={sendComment}><input value={comment} onChange={e=>setComment(e.target.value)} placeholder="Write a comment…" maxLength={1000}/><button disabled={!comment.trim()}>Send</button></form></div></section></div>}
  </section>;
}
