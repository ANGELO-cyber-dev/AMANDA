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

export default function HomePage() {
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState("");
  const [liked, setLiked] = useState<number[]>([]);
  const [active, setActive] = useState("Home");
  const [showComposer, setShowComposer] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [search, setSearch] = useState("");
  const [followed, setFollowed] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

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
    if (!hydrated) return;
    localStorage.setItem("amanda:posts", JSON.stringify(posts));
    localStorage.setItem("amanda:likes", JSON.stringify(liked));
    localStorage.setItem("amanda:follows", JSON.stringify(followed));
  }, [posts, liked, followed, hydrated]);

  function publish() {
    if (!draft.trim()) return;
    setPosts([{ id: Date.now(), name: "You", handle: "@you", time: "Just now", avatar: "Y", color: "violet", text: draft.trim(), image: "", likes: 0, comments: 0 }, ...posts]);
    setDraft(""); setShowComposer(false);
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark">a.</span><span>amanda</span></a>
      <div className="profile-mini"><div className="avatar violet">Y</div><div><b>Your space</b><small>@yourprofile</small></div><MoreHorizontal size={18}/></div>
      <nav>{[{label:"Home",icon:Home},{label:"Explore",icon:Compass},{label:"Messages",icon:MessageCircle},{label:"Communities",icon:Users},{label:"Saved",icon:Bookmark}].map(item=><button key={item.label} className={active===item.label?"nav-item selected":"nav-item"} onClick={()=>{setActive(item.label);if(item.label==="Messages")setShowMessages(true)}}><item.icon size={19}/>{item.label}{item.label==="Messages"&&<i>3</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="nav-item"><Settings size={19}/>Settings</button><div className="sidebar-note">A little more connection.<br/><b>A lot more you.</b></div></div>
    </aside>

    <section className="main-column">
      <header className="topbar"><button className="mobile-brand"><span className="brand-mark">a.</span> amanda</button><div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Amanda"/></div><div className="top-actions"><button aria-label="Notifications" className="icon-button"><Bell size={19}/><i/></button><button aria-label="Messages" className="icon-button" onClick={()=>setShowMessages(true)}><MessageCircle size={19}/></button><div className="avatar violet small">Y</div></div></header>
      <div className="feed-wrap">
        <div className="welcome"><div><p className="eyebrow">YOUR WORLD, YOUR PEOPLE</p><h1>Good to see you<span>.</span></h1><p className="subheading">Catch up with the moments that matter.</p></div><button className="create-button" onClick={()=>setShowComposer(true)}><Plus size={17}/> Create post</button></div>
        <section className="stories-section"><div className="section-heading"><h2>Stories</h2><button onClick={()=>setShowComposer(true)}>Share a moment <span>↗</span></button></div><div className="stories">{stories.map((s,i)=><button className="story" key={s.name} onClick={()=>i===0&&setShowComposer(true)}><span className={"story-ring "+(s.fresh?"fresh":"")}><span className={"avatar "+s.color}>{s.avatar}</span></span><small>{s.name}</small></button>)}</div></section>
        <div className="feed-heading"><h2>Your feed</h2><button className="sort-button">For you⌄</button></div>
        <section className="quick-compose"><div className="avatar violet">Y</div><button onClick={()=>setShowComposer(true)}>What's on your mind?</button><button className="quick-media" onClick={()=>setShowComposer(true)}><ImagePlus size={19}/></button><button className="quick-media" onClick={()=>setShowComposer(true)}><Video size={19}/></button></section>
        <div className="posts">{posts.filter(p=>!search||p.name.toLowerCase().includes(search.toLowerCase())||p.text.toLowerCase().includes(search.toLowerCase())).map(post=><article className="post-card" key={post.id}><div className="post-head"><div className={"avatar "+post.color}>{post.avatar}</div><div className="post-author"><b>{post.name}</b><small>{post.handle} · {post.time}</small></div><button className="more"><MoreHorizontal size={20}/></button></div><p className="post-text">{post.text}</p>{post.image&&<img className="post-image" src={post.image} alt="Shared moment"/>}<div className="post-stats"><span>♥ {post.likes+(liked.includes(post.id)?1:0)} likes</span><span>{post.comments} comments</span></div><div className="post-actions"><button className={liked.includes(post.id)?"liked":""} onClick={()=>setLiked(old=>old.includes(post.id)?old.filter(id=>id!==post.id):[...old,post.id])}><Heart size={19}/><span>Like</span></button><button><MessageCircle size={19}/><span>Comment</span></button><button><Send size={18}/><span>Share</span></button></div></article>)}</div>
      </div>
    </section>

    <aside className="rightbar"><div className="right-title"><h3>People to know</h3><button>See all</button></div>{[{name:"Zara Williams",handle:"@zaraw",avatar:"Z",color:"violet"},{name:"Tobi Adeyemi",handle:"@tobi.a",avatar:"T",color:"green"},{name:"Lena Fischer",handle:"@lenaf",avatar:"L",color:"rose"}].map(p=><div className="suggestion" key={p.name}><div className={"avatar "+p.color}>{p.avatar}</div><div className="suggestion-info"><b>{p.name}</b><small>{p.handle}</small></div><button className="follow" onClick={() => setFollowed(old => old.includes(p.name) ? old.filter(name => name !== p.name) : [...old, p.name])}>{followed.includes(p.name) ? "Following" : "Follow"}</button></div>)}<div className="discover-card"><div className="discover-icon"><Users size={20}/></div><h3>Find your people.</h3><p>Discover communities built around the things you love.</p><button onClick={()=>setActive("Communities")}>Explore communities ↗</button></div><footer>About · Guidelines · Privacy · Terms<br/>© 2026 Amanda Social</footer></aside>

    {showComposer&&<div className="modal-backdrop" onClick={()=>setShowComposer(false)}><div className="composer-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Create a post</h2><button onClick={()=>setShowComposer(false)}><X size={20}/></button></div><div className="composer-user"><div className="avatar violet">Y</div><b>Your profile</b></div><textarea autoFocus value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Share something with your people..."/><div className="composer-tools"><span>Add to your post</span><button><ImagePlus size={19}/> Photo</button><button><Video size={19}/> Video</button><button><Smile size={19}/> Feeling</button></div><button className="publish-button" disabled={!draft.trim()} onClick={publish}>Publish post</button></div></div>}
    {showMessages&&<div className="drawer-backdrop" onClick={()=>setShowMessages(false)}><section className="message-drawer" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Messages</h2><button onClick={()=>setShowMessages(false)}><X size={20}/></button></div><p className="drawer-sub">Your conversations will live here.</p>{["Amara Okafor","Daniel James","Zara Williams"].map((n,i)=><button className="conversation" key={n}><div className={"avatar "+["rose","blue","violet"][i]}>{n[0]}</div><div><b>{n}</b><small>{["Hey! How have you been?","That sounds great 🙌","Sent you a story"][i]}</small></div><span className="online-dot"/></button>)}<div className="message-hint">Messaging becomes live when your account and database are connected.</div></section></div>}
    <nav className="mobile-nav">{[{label:"Home",icon:Home},{label:"Explore",icon:Compass},{label:"Create",icon:Plus},{label:"Messages",icon:MessageCircle},{label:"Profile",icon:Users}].map(item=><button key={item.label} onClick={()=>item.label==="Create"?setShowComposer(true):item.label==="Messages"?setShowMessages(true):setActive(item.label)}><item.icon size={20}/><small>{item.label}</small></button>)}</nav>
  </main>;
}
