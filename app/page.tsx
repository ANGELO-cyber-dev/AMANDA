"use client";

import { useEffect, useState } from "react";
import { Bell, Bookmark, Compass, Home, ImagePlus, MessageCircle, MoreHorizontal, Play, Search, Send, Settings, Smile, Users, Video, X, Heart, Plus, Menu } from "lucide-react";

const initialPosts = [
  { id: 1, name: "Amara Okafor", handle: "@amara.creates", time: "18 min ago", avatar: "A", color: "rose", text: "A little reminder to enjoy the small moments. The world is full of beautiful things when we slow down enough to notice. ✨", image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1100&q=85", likes: 248, comments: 32 },
  { id: 2, name: "Daniel James", handle: "@danielj", time: "1 hr ago", avatar: "D", color: "blue", text: "Weekend adventures with good people. Where is everyone exploring this weekend?", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1100&q=85", likes: 96, comments: 14 },
];

const stories = [
  { name: "Your story", avatar: "＋", color: "self", fresh: true },
  { name: "Amara", avatar: "A", color: "rose", fresh: true },
  { name: "Daniel", avatar: "D", color: "blue", fresh: true },
  { name: "Zara", avatar: "Z", color: "violet", fresh: true },
  { name: "Michael", avatar: "M", color: "green", fresh: false },
];

type FeedPost = { id: string | number; name: string; handle: string; time: string; avatar: string; color: string; text: string; image: string; likes: number; comments: number };

export default function HomePage() {
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [draft, setDraft] = useState("");
  const [postImage, setPostImage] = useState<File | null>(null);
  const [publishBusy, setPublishBusy] = useState(false);
  const [liked, setLiked] = useState<(string | number)[]>([]);
  const [active, setActive] = useState("Home");
  const [showComposer, setShowComposer] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [search, setSearch] = useState("");
  const [followed, setFollowed] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<{id:string; username:string; display_name:string; email:string} | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authForm, setAuthForm] = useState({ identity:"", email:"", username:"", displayName:"", password:"" });
  const [storiesFeed, setStoriesFeed] = useState<any[]>([]);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState("");
  const [messageThreads, setMessageThreads] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any>(null);
  const [threadMessages, setThreadMessages] = useState<any[]>([]);
  const [messageDraft, setMessageDraft] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [messageError, setMessageError] = useState("");
  const [commentPost, setCommentPost] = useState<any>(null);
  const [postComments, setPostComments] = useState<any[]>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [liveStreams, setLiveStreams] = useState<any[]>([]);
  const [liveTitle, setLiveTitle] = useState("");
  const [liveConfig, setLiveConfig] = useState<any>(null);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveError, setLiveError] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoResult, setVideoResult] = useState<any>(null);

  useEffect(() => {
    try {
      const savedPosts = localStorage.getItem("amanda:posts");
      const savedLikes = localStorage.getItem("amanda:likes");
      const savedFollows = localStorage.getItem("amanda:follows");
      if (savedPosts) setPosts(JSON.parse(savedPosts));
      if (savedLikes) setLiked(JSON.parse(savedLikes));
      if (savedFollows) setFollowed(JSON.parse(savedFollows));
    } catch {
      localStorage.removeItem("amanda:posts");
      localStorage.removeItem("amanda:likes");
      localStorage.removeItem("amanda:follows");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(data => setUser(data.user || null)).catch(() => {});
    fetch("/api/stories").then(r=>r.json()).then(data=>setStoriesFeed(Array.isArray(data.stories)?data.stories:[])).catch(()=>{});
    fetch("/api/live").then(r=>r.json()).then(data=>setLiveStreams(Array.isArray(data.streams)?data.streams:[])).catch(()=>{});
    fetch("/api/posts").then(r => r.json()).then(data => {
      if (Array.isArray(data.posts) && data.posts.length) {
        setPosts(data.posts.map((p:any) => ({
          id:p.id, name:p.display_name, handle:"@"+p.username,
          time:new Date(p.created_at).toLocaleString(), avatar:(p.display_name || "A").slice(0,1).toUpperCase(),
          color:"violet", text:p.content, image:p.media_url || "", likes:Number(p.likes || 0),
          comments:Number(p.comments || 0)
        })));
      }
    }).catch(() => {});
  }, []);

  async function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload = authMode === "register"
        ? { email:authForm.email, username:authForm.username, displayName:authForm.displayName, password:authForm.password }
        : { identity:authForm.identity, password:authForm.password };
      const response = await fetch(endpoint, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload) });
      const data = await response.json().catch(() => ({ error: "The account service returned an invalid response. Please try again shortly." }));
      if (!response.ok) throw new Error(data.error || "Unable to sign in right now.");
      setUser(data.user);
      setAuthOpen(false);
      setAuthForm({ identity:"", email:"", username:"", displayName:"", password:"" });
      const feed = await fetch("/api/posts").then(r=>r.json());
      if (Array.isArray(feed.posts) && feed.posts.length) {
        setPosts(feed.posts.map((p:any) => ({
          id:p.id, name:p.display_name, handle:"@"+p.username,
          time:new Date(p.created_at).toLocaleString(), avatar:(p.display_name || "A").slice(0,1).toUpperCase(),
          color:"violet", text:p.content, image:p.media_url || "", likes:Number(p.likes || 0),
          comments:Number(p.comments || 0)
        })));
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Something went wrong.");
    } finally { setAuthBusy(false); }
  }

  async function startLiveBroadcast(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLiveError(""); setLiveConfig(null);
    if (!user) { setAuthOpen(true); return; }
    setLiveBusy(true);
    try {
      const response=await fetch("/api/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:liveTitle})});
      const data=await response.json();
      if (!response.ok) throw new Error(data.error||"Could not start your broadcast.");
      setLiveConfig(data); setLiveStreams(old=>[data.stream,...old]); setLiveTitle("");
    } catch(error) { setLiveError(error instanceof Error?error.message:"Could not start your broadcast."); }
    finally { setLiveBusy(false); }
  }

  async function uploadVideo(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const fileInput=form.elements.namedItem("videoFile") as HTMLInputElement;
    const file=fileInput.files?.[0];
    if (!file) { setLiveError("Choose a video file first."); return; }
    if (!user) { setAuthOpen(true); return; }
    if (file.size > 200*1024*1024) { setLiveError("For this first upload flow, choose a video under 200 MB."); return; }
    setVideoBusy(true); setLiveError(""); setVideoResult(null);
    try {
      const ticketResponse=await fetch("/api/videos/upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:videoTitle||file.name})});
      const ticket=await ticketResponse.json();
      if (!ticketResponse.ok) throw new Error(ticket.error||"Could not prepare video upload.");
      const data=new FormData(); data.append("file",file);
      const uploaded=await fetch(ticket.uploadURL,{method:"POST",body:data});
      if (!uploaded.ok) throw new Error("The video upload failed. Please try again.");
      setVideoResult(ticket.video); setVideoTitle(""); form.reset();
    } catch(error) { setLiveError(error instanceof Error?error.message:"Video upload failed."); }
    finally { setVideoBusy(false); }
  }

  async function togglePostLike(post:any) {
    if (!user || typeof post.id !== "string") {
      setLiked(old=>old.includes(post.id)?old.filter(id=>id!==post.id):[...old,post.id]);
      return;
    }
    const response=await fetch("/api/posts/"+post.id+"/like",{method:"POST"});
    const data=await response.json();
    if (!response.ok) { setAuthError(data.error||"Sign in to like posts."); setAuthOpen(true); return; }
    setLiked(old=>data.liked?[...old,post.id]:old.filter(id=>id!==post.id));
    setPosts(old=>old.map(p=>p.id===post.id?{...p,likes:Math.max(0,p.likes+(data.liked?1:-1))}:p));
  }

  async function openComments(post:any) {
    setCommentPost(post);
    if (typeof post.id === "string") {
      const response=await fetch("/api/posts/"+post.id+"/comments");
      const data=await response.json();
      setPostComments(data.comments||[]);
    } else setPostComments([]);
  }

  async function submitComment(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentPost || !commentDraft.trim()) return;
    if (!user || typeof commentPost.id!=="string") { setAuthOpen(true); setAuthError("Sign in to comment on published posts."); return; }
    const response=await fetch("/api/posts/"+commentPost.id+"/comments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:commentDraft.trim()})});
    const data=await response.json();
    if (!response.ok) { setAuthError(data.error||"Comment could not be sent."); return; }
    setPostComments(old=>[...old,data.comment]);
    setPosts(old=>old.map(p=>p.id===commentPost.id?{...p,comments:p.comments+1}:p));
    setCommentDraft("");
  }

  async function publishStory() {
    if (!storyDraft.trim()) return;
    const response = await fetch("/api/stories", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:storyDraft.trim()})});
    const data = await response.json();
    if (!response.ok) { setAuthError(data.error || "Could not share story."); setAuthOpen(true); return; }
    setStoriesFeed(old=>[data.story,...old]);
    setStoryDraft(""); setStoryOpen(false);
  }

  async function loadThreads() {
    const response = await fetch("/api/messages");
    const data = await response.json();
    if (response.ok) setMessageThreads(data.conversations || []);
    else setMessageError(data.error || "Sign in to use messages.");
  }

  async function openThread(thread:any) {
    setActiveConversation(thread);
    const response = await fetch("/api/messages/"+thread.id);
    const data = await response.json();
    if (response.ok) setThreadMessages(data.messages || []);
    else setMessageError(data.error || "Unable to load this conversation.");
  }

  async function sendDirectMessage(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessageError("");
    if (!messageDraft.trim()) return;
    const url = activeConversation ? "/api/messages/"+activeConversation.id : "/api/messages";
    const payload = activeConversation ? {content:messageDraft.trim()} : {recipient:recipientName.trim(),content:messageDraft.trim()};
    const response = await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data = await response.json();
    if (!response.ok) { setMessageError(data.error || "Message could not be sent."); return; }
    setMessageDraft("");
    if (!activeConversation) {
      await loadThreads();
      const thread = {id:data.conversation_id,other_username:recipientName.replace(/^@/,""),other_display_name:recipientName};
      await openThread(thread);
      setRecipientName("");
    } else {
      setThreadMessages(old=>[...old,{...data.message,username:user?.username,display_name:user?.display_name}]);
      await loadThreads();
    }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method:"POST" }).catch(()=>{});
    setUser(null);
    setAuthOpen(false);
  }

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("amanda:posts", JSON.stringify(posts));
    localStorage.setItem("amanda:likes", JSON.stringify(liked));
    localStorage.setItem("amanda:follows", JSON.stringify(followed));
  }, [posts, liked, followed, hydrated]);

  async function publish() {
    if (!draft.trim() && !postImage) return;
    setPublishBusy(true);
    if (user) {
      try {
        let mediaUrl: string | null = null;
        if (postImage) {
          const form = new FormData(); form.append("file",postImage);
          const uploaded = await fetch("/api/media/upload",{method:"POST",body:form});
          const uploadData = await uploaded.json();
          if (!uploaded.ok) throw new Error(uploadData.error || "Image upload failed.");
          mediaUrl = uploadData.mediaUrl;
        }
        const response = await fetch("/api/posts", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({content:draft.trim()||"Shared a photo.",mediaUrl}) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Your post could not be published.");
        const p = data.post;
        setPosts(old => [{ id:p.id, name:p.display_name, handle:"@"+p.username, time:"Just now", avatar:(p.display_name || "Y").slice(0,1).toUpperCase(), color:"violet", text:p.content, image:p.media_url || "", likes:0, comments:0 }, ...old]);
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "Your post could not be published.");
        setAuthOpen(true);
        setPublishBusy(false);
        return;
      }
    } else {
      if(postImage){setAuthError("Sign in to upload and share photos.");setAuthOpen(true);setPublishBusy(false);return;}
      setPosts([{ id: Date.now(), name: "You", handle: "@you", time: "Just now · only on this device", avatar: "Y", color: "violet", text: draft.trim(), image: "", likes: 0, comments: 0 }, ...posts]);
    }
    setDraft(""); setPostImage(null); setShowComposer(false); setPublishBusy(false);
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark">a.</span><span>amanda</span></a>
      <div className="profile-mini"><div className="avatar violet">Y</div><div><b>Your space</b><small>@yourprofile</small></div><MoreHorizontal size={18}/></div>
      <nav>{[{label:"Home",icon:Home},{label:"Explore",icon:Compass},{label:"Live",icon:Video},{label:"Messages",icon:MessageCircle},{label:"Communities",icon:Users},{label:"Saved",icon:Bookmark}].map(item=><button key={item.label} className={active===item.label?"nav-item selected":"nav-item"} onClick={()=>{setActive(item.label);if(item.label==="Messages")setShowMessages(true)}}><item.icon size={19}/>{item.label}{item.label==="Messages"&&<i>3</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="nav-item"><Settings size={19}/>Settings</button><div className="sidebar-note">A little more connection.<br/><b>A lot more you.</b></div></div>
    </aside>

    <section className="main-column">
      <header className="topbar"><button className="mobile-brand"><span className="brand-mark">a.</span> amanda</button><div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Amanda"/></div><div className="top-actions"><button className="auth-button" onClick={()=>setAuthOpen(true)}>{user ? "@"+user.username : "Sign in"}</button><button aria-label="Notifications" className="icon-button"><Bell size={19}/><i/></button><button aria-label="Messages" className="icon-button" onClick={()=>{setShowMessages(true);setActiveConversation(null);setMessageError("");loadThreads();}}><MessageCircle size={19}/></button><div className="avatar violet small">Y</div></div></header>
      <div className="feed-wrap">
        <div className="welcome"><div><p className="eyebrow">YOUR WORLD, YOUR PEOPLE</p><h1>Good to see you<span>.</span></h1><p className="subheading">Catch up with the moments that matter.</p></div><button className="create-button" onClick={()=>setShowComposer(true)}><Plus size={17}/> Create post</button></div>
        {active==="Live" ? <section className="live-studio">
          <div className="live-hero"><div><p className="eyebrow">AMANDA LIVE</p><h2>Go live. Bring everyone together.</h2><p>Broadcast to your community and keep a replay when your stream ends.</p></div><span className="live-pill">LIVE VIDEO</span></div>
          <div className="live-grid">
            <div className="live-panel"><h3>Start a live broadcast</h3><p>Use a supported encoder such as OBS to send an RTMPS feed to Amanda. Your stream key is private—never share it with viewers.</p><form onSubmit={startLiveBroadcast}><label>Broadcast title<input required maxLength={120} value={liveTitle} onChange={e=>setLiveTitle(e.target.value)} placeholder="What are you going live about?"/></label><button className="publish-button" disabled={liveBusy}>{liveBusy?"Preparing broadcast…":"Create live broadcast"}</button></form>{liveConfig&&<div className="stream-credentials"><b>Your broadcast is ready</b><label>Server / RTMPS URL<code>{liveConfig.broadcaster.ingestUrl}</code><button type="button" onClick={()=>navigator.clipboard?.writeText(liveConfig.broadcaster.ingestUrl)}>Copy URL</button></label><label>Private stream key<code>{liveConfig.broadcaster.streamKey}</code><button type="button" onClick={()=>navigator.clipboard?.writeText(liveConfig.broadcaster.streamKey)}>Copy key</button></label><p>Paste both values into OBS → Settings → Stream, then start streaming. Do not publish your key.</p></div>}</div>
            <div className="live-panel"><h3>Upload a video</h3><p>Upload a recorded video to your Amanda profile. Cloudflare Stream handles encoding and playback.</p><form onSubmit={uploadVideo}><label>Video title<input value={videoTitle} onChange={e=>setVideoTitle(e.target.value)} maxLength={120} placeholder="Give your video a title"/></label><label className="file-picker">Choose video file<input required type="file" name="videoFile" accept="video/*"/></label><button className="publish-button" disabled={videoBusy}>{videoBusy?"Uploading video…":"Upload video"}</button><small>Initial browser upload limit: 200 MB. Larger resumable uploads will be added next.</small></form>{videoResult&&<div className="uploaded-video"><b>Upload complete</b><iframe src={videoResult.playbackUrl} title={videoResult.title} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowFullScreen/></div>}</div>
          </div>
          {liveError&&<p className="auth-error live-error">{liveError}</p>}
          <div className="live-panel live-list"><h3>Live broadcasts</h3>{liveStreams.length===0?<p>No broadcasts have been created yet. Start the first one above.</p>:liveStreams.map((stream:any)=><div className="live-stream-card" key={stream.id}><div><b>{stream.title}</b><small>@{stream.username||user?.username||"Amanda creator"} · {stream.status==="created"?"Waiting for broadcaster":"Broadcast"}</small></div><iframe src={stream.playbackUrl||`https://videodelivery.net/${stream.stream_uid||stream.uid}/iframe`} title={stream.title} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowFullScreen/></div>)}</div>
        </section> : <><section className="stories-section"><div className="section-heading"><h2>Stories</h2><button onClick={()=>user?setStoryOpen(true):setAuthOpen(true)}>Share a moment <span>↗</span></button></div><div className="stories"><button className="story" onClick={()=>user?setStoryOpen(true):setAuthOpen(true)}><span className="story-ring fresh"><span className="avatar self">＋</span></span><small>Your story</small></button>{storiesFeed.map((s:any)=><button className="story" key={s.id} title={s.content} onClick={()=>window.alert(s.display_name+": "+s.content)}><span className="story-ring fresh"><span className="avatar violet">{(s.display_name||s.username||"A").slice(0,1).toUpperCase()}</span></span><small>{s.display_name||s.username}</small></button>)}</div></section>
        <div className="feed-heading"><h2>Your feed</h2><button className="sort-button">For you⌄</button></div>
        <section className="quick-compose"><div className="avatar violet">Y</div><button onClick={()=>setShowComposer(true)}>What's on your mind?</button><button className="quick-media" onClick={()=>setShowComposer(true)}><ImagePlus size={19}/></button><button className="quick-media" onClick={()=>setShowComposer(true)}><Video size={19}/></button></section>
        <div className="posts">{posts.filter(p=>!search||p.name.toLowerCase().includes(search.toLowerCase())||p.text.toLowerCase().includes(search.toLowerCase())).map(post=><article className="post-card" key={post.id}><div className="post-head"><div className={"avatar "+post.color}>{post.avatar}</div><div className="post-author"><b>{post.name}</b><small>{post.handle} · {post.time}</small></div><button className="more"><MoreHorizontal size={20}/></button></div><p className="post-text">{post.text}</p>{post.image&&<img className="post-image" src={post.image} alt="Shared moment"/>}<div className="post-stats"><span>♥ {post.likes+(liked.includes(post.id)?1:0)} likes</span><span>{post.comments} comments</span></div><div className="post-actions"><button className={liked.includes(post.id)?"liked":""} onClick={()=>togglePostLike(post)}><Heart size={19}/><span>Like</span></button><button onClick={()=>openComments(post)}><MessageCircle size={19}/><span>Comment</span></button><button><Send size={18}/><span>Share</span></button></div></article>)}</div>
        </>}
      </div>
    </section>

    <aside className="rightbar"><div className="right-title"><h3>People to know</h3><button>See all</button></div>{[{name:"Zara Williams",handle:"@zaraw",avatar:"Z",color:"violet"},{name:"Tobi Adeyemi",handle:"@tobi.a",avatar:"T",color:"green"},{name:"Lena Fischer",handle:"@lenaf",avatar:"L",color:"rose"}].map(p=><div className="suggestion" key={p.name}><div className={"avatar "+p.color}>{p.avatar}</div><div className="suggestion-info"><b>{p.name}</b><small>{p.handle}</small></div><button className="follow" onClick={() => setFollowed(old => old.includes(p.name) ? old.filter(name => name !== p.name) : [...old, p.name])}>{followed.includes(p.name) ? "Following" : "Follow"}</button></div>)}<div className="discover-card"><div className="discover-icon"><Users size={20}/></div><h3>Find your people.</h3><p>Discover communities built around the things you love.</p><button onClick={()=>setActive("Communities")}>Explore communities ↗</button></div><footer>About · Guidelines · Privacy · Terms<br/>© 2026 Amanda Social</footer></aside>

    {commentPost&&<div className="modal-backdrop" onClick={()=>setCommentPost(null)}><div className="composer-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Comments</h2><button onClick={()=>setCommentPost(null)}><X size={20}/></button></div><div className="comment-list">{postComments.map((comment:any)=><div className="comment-item" key={comment.id}><b>{comment.display_name||comment.username}</b><p>{comment.content}</p></div>)}</div><form className="message-compose" onSubmit={submitComment}><input value={commentDraft} onChange={e=>setCommentDraft(e.target.value)} placeholder="Write a comment…" maxLength={2000}/><button disabled={!commentDraft.trim()}><Send size={17}/></button></form></div></div>}
    {storyOpen&&<div className="modal-backdrop" onClick={()=>setStoryOpen(false)}><div className="composer-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Share a story</h2><button onClick={()=>setStoryOpen(false)}><X size={20}/></button></div><textarea value={storyDraft} onChange={e=>setStoryDraft(e.target.value)} maxLength={500} placeholder="Share a moment with your people…"/><p className="auth-footnote">Text stories expire automatically after 24 hours.</p><button className="publish-button" disabled={!storyDraft.trim()} onClick={publishStory}>Share story</button></div></div>}
    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="composer-modal auth-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>{user ? "Your account" : authMode==="login" ? "Welcome back" : "Join Amanda"}</h2><button onClick={()=>setAuthOpen(false)}><X size={20}/></button></div>{user ? <><p className="auth-welcome">Signed in as <b>@{user.username}</b></p><button className="publish-button" onClick={signOut}>Sign out</button></> : <form onSubmit={submitAuth} className="auth-form">{authMode==="register" ? <><label>Display name<input required minLength={2} maxLength={60} value={authForm.displayName} onChange={e=>setAuthForm({...authForm,displayName:e.target.value})} placeholder="Your name"/></label><label>Username<input required minLength={3} maxLength={20} pattern="[a-zA-Z0-9_]+" value={authForm.username} onChange={e=>setAuthForm({...authForm,username:e.target.value})} placeholder="Choose a username"/></label><label>Email<input required type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com"/></label></> : <label>Email or username<input required value={authForm.identity} onChange={e=>setAuthForm({...authForm,identity:e.target.value})} placeholder="Email or username"/></label>}<label>Password<input required type="password" minLength={10} maxLength={128} value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="At least 10 characters"/></label>{authError&&<p className="auth-error">{authError}</p>}<button className="publish-button" disabled={authBusy}>{authBusy ? "Please wait…" : authMode==="login" ? "Sign in" : "Create account"}</button><p className="auth-switch">{authMode==="login" ? "New to Amanda?" : "Already have an account?"} <button type="button" onClick={()=>{setAuthMode(authMode==="login"?"register":"login");setAuthError("");}}> {authMode==="login" ? "Create an account" : "Sign in"}</button></p><p className="auth-footnote">Use a unique password. Email verification will be added before public launch.</p></form>}</div></div>}
    {showComposer&&<div className="modal-backdrop" onClick={()=>setShowComposer(false)}><div className="composer-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Create a post</h2><button onClick={()=>setShowComposer(false)}><X size={20}/></button></div><div className="composer-user"><div className="avatar violet">Y</div><b>Your profile</b></div><textarea autoFocus value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Share something with your people..."/><div className="composer-tools"><span>Add to your post</span><label className="composer-upload"><ImagePlus size={19}/> Photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>setPostImage(e.target.files?.[0]||null)}/></label><button type="button" onClick={()=>{setShowComposer(false);setActive("Live");}}><Video size={19}/> Video</button><button><Smile size={19}/> Feeling</button></div><p className="auth-footnote">{postImage ? "Selected: "+postImage.name : "Photos are uploaded securely to your Amanda media storage."}</p><button className="publish-button" disabled={publishBusy||(!draft.trim()&&!postImage)} onClick={publish}>{publishBusy?"Publishing…":"Publish post"}</button></div></div>}
    {showMessages&&<div className="drawer-backdrop" onClick={()=>{setShowMessages(false);setActiveConversation(null);}}><section className="message-drawer" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>{activeConversation ? activeConversation.other_display_name||activeConversation.other_username : "Messages"}</h2><div className="message-head-actions">{activeConversation&&<button onClick={()=>setActiveConversation(null)}>Back</button>}<button onClick={()=>setShowMessages(false)}><X size={20}/></button></div></div>{!user?<div className="message-hint">Sign in to send private messages.</div>:activeConversation?<><div className="thread-list">{threadMessages.map((m:any)=><div key={m.id} className={"thread-message "+(m.sender_id===user.id?"mine":"")}>{m.content}<small>{m.display_name||m.username||"Member"}</small></div>)}</div><form className="message-compose" onSubmit={sendDirectMessage}><input value={messageDraft} onChange={e=>setMessageDraft(e.target.value)} placeholder="Write a message…" maxLength={4000}/><button disabled={!messageDraft.trim()}><Send size={17}/></button></form></>:<><form className="new-message-form" onSubmit={sendDirectMessage}><input value={recipientName} onChange={e=>setRecipientName(e.target.value)} placeholder="Username (e.g. @amara)" required/><input value={messageDraft} onChange={e=>setMessageDraft(e.target.value)} placeholder="Write your first message…" required maxLength={4000}/><button className="publish-button">Send message</button></form><div className="drawer-sub">Recent conversations</div>{messageThreads.map((thread:any)=><button className="conversation" key={thread.id} onClick={()=>openThread(thread)}><div className="avatar violet">{(thread.other_display_name||thread.other_username||"A").slice(0,1).toUpperCase()}</div><div><b>{thread.other_display_name||thread.other_username}</b><small>{thread.last_message||"Start a conversation"}</small></div></button>)}</>}{messageError&&<p className="auth-error">{messageError}</p>}</section></div>}
    <nav className="mobile-nav">{[{label:"Home",icon:Home},{label:"Explore",icon:Compass},{label:"Create",icon:Plus},{label:"Messages",icon:MessageCircle},{label:"Profile",icon:Users}].map(item=><button key={item.label} onClick={()=>item.label==="Create"?setShowComposer(true):item.label==="Messages"?setShowMessages(true):setActive(item.label)}><item.icon size={20}/><small>{item.label}</small></button>)}</nav>
  </main>;
}
