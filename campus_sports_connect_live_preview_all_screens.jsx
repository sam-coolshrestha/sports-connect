import React, { useEffect, useMemo, useRef, useState } from "react";

// Campus Sports Connect — MVP (Frontend-only)
// Storage: localStorage (swap with real backend later)
// Styling: Tailwind classes (no external deps)

// -------- utilities --------
const LS_USER_KEY = "csc_user";
const LS_POSTS_KEY = "csc_posts";
const LS_OTP_KEY = "csc_otps";

function loadOtps() {
  try {
    const raw = localStorage.getItem(LS_OTP_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}
function saveOtps(map) { localStorage.setItem(LS_OTP_KEY, JSON.stringify(map)); }
function generateOtp() { return Math.floor(100000 + Math.random() * 900000).toString(); }
function sendOtp(email) {
  const map = loadOtps();
  const code = generateOtp();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  map[email] = { code, expiresAt };
  saveOtps(map);
  return { code, expiresAt };
}
function verifyOtp(email, code) {
  const map = loadOtps();
  const rec = map[email];
  if (!rec) return { ok: false, reason: "no_otp" };
  if (Date.now() > rec.expiresAt) return { ok: false, reason: "expired" };
  if (rec.code !== code) return { ok: false, reason: "mismatch" };
  delete map[email];
  saveOtps(map);
  return { ok: true };
}

const nowISO = () => new Date().toISOString();
const genId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function loadPosts() {
  try {
    const raw = localStorage.getItem(LS_POSTS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function savePosts(posts) {
  localStorage.setItem(LS_POSTS_KEY, JSON.stringify(posts));
}

function loadUser() {
  try {
    const raw = localStorage.getItem(LS_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function saveUser(user) {
  if (!user) localStorage.removeItem(LS_USER_KEY);
  else localStorage.setItem(LS_USER_KEY, JSON.stringify(user));
}

function isCollegeEmail(email) {
  // Allow any local part as long as it ends with @mail.jiit.ac.in
  return /^[^@]+@mail\.jiit\.ac\.in$/i.test(email);
}

function classNames(...xs) {
  return xs.filter(Boolean).join(" ");
}

// -------- components --------
export default function App() {
  const [user, setUser] = useState(loadUser());
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-20 backdrop-blur bg-white/70 border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-600 text-white font-bold">SC</span>
            <h1 className="text-lg sm:text-xl font-semibold">Campus Sports Connect</h1>
          </div>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-sm">{user.name}</span>
              <button
                className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-sm"
                onClick={() => {
                  saveUser(null);
                  setUser(null);
                }}
              >Logout</button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {user ? <Dashboard user={user} /> : <Login onLogin={setUser} />}
      </main>

      <footer className="py-8 text-center text-xs text-gray-500">
        Built as an MVP. Replace localStorage with your backend later.
      </footer>
    </div>
  );
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [stage, setStage] = useState("email"); // email | otp
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [resendAt, setResendAt] = useState(0);

  function startOtpFlow() {
    setError("");
    if (!name.trim()) return setError("Please enter your name.");
    if (!email.includes("@")) return setError("Please enter a valid email.");
    if (!isCollegeEmail(email)) return setError("Please use your JIIT email (e.g., 2401030182@mail.jiit.ac.in).");

    const { code } = sendOtp(email.trim().toLowerCase());
    setDemoOtp(code); // Demo: show OTP on screen since we don't have email backend wired
    setStage("otp");
    setResendAt(Date.now() + 30 * 1000); // 30s cooldown
  }

  function handleVerify(e) {
    e.preventDefault();
    setError("");
    const v = verifyOtp(email.trim().toLowerCase(), otp.trim());
    if (!v.ok) {
      if (v.reason === "expired") return setError("OTP expired. Please resend.");
      if (v.reason === "mismatch") return setError("Incorrect OTP. Try again.");
      return setError("No OTP found. Please resend.");
    }
    const user = { id: genId(), name: name.trim(), email: email.trim().toLowerCase(), createdAt: nowISO() };
    saveUser(user);
    onLogin(user);
  }

  function resend() {
    if (Date.now() < resendAt) return;
    const { code } = sendOtp(email.trim().toLowerCase());
    setDemoOtp(code);
    setResendAt(Date.now() + 30 * 1000);
  }

  const cooldown = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));

  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl shadow p-6 mt-10">
      <h2 className="text-xl font-semibold mb-1">Welcome 👋</h2>
      <p className="text-sm text-gray-600 mb-4">{stage === "email" ? "Sign in with your college email to receive an OTP." : `Enter the OTP sent to ${email}`}</p>
      {error && <div className="mb-3 text-sm text-red-600">{error}</div>}

      {stage === "email" ? (
        <form onSubmit={(e)=>{e.preventDefault(); startOtpFlow();}} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Full name</label>
            <input value={name} onChange={(e)=>setName(e.target.value)} className="w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Samridhi Kulshrestha" />
          </div>
          <div>
            <label className="block text-sm mb-1">College email</label>
            <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="2401030182@mail.jiit.ac.in" />
            <p className="text-xs text-gray-500 mt-1">Only IDs like 2401030182@mail.jiit.ac.in are allowed.</p>
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium">Send OTP</button>
          <p className="text-[11px] text-gray-500">Demo mode: OTP will also be shown on screen.</p>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">One-Time Password</label>
            <input inputMode="numeric" maxLength={6} value={otp} onChange={(e)=>setOtp(e.target.value.replace(/[^0-9]/g, ""))} className="w-full tracking-widest text-center text-lg px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="••••••" />
            <div className="flex items-center justify-between mt-2 text-xs text-gray-600">
              <span>Didn’t get it?</span>
              <button type="button" onClick={resend} disabled={cooldown>0} className={classNames("underline", cooldown>0 && "opacity-50 cursor-not-allowed")}>{cooldown>0?`Resend in ${cooldown}s`:"Resend OTP"}</button>
            </div>
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium">Verify & Continue</button>
          <div className="text-xs text-gray-500">Demo OTP: <span className="font-mono">{demoOtp}</span></div>
          <button type="button" onClick={()=>setStage("email")} className="w-full py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800">Back</button>
        </form>
      )}
    </div>
  );
}

function Dashboard({ user }) {
  const [posts, setPosts] = useState(() => cleanupExpired(loadPosts()));
  const [sportFilter, setSportFilter] = useState("all");
  const [mineOnly, setMineOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState(null);

  // periodic cleanup for expired posts
  useEffect(() => {
    const id = setInterval(() => {
      setPosts(prev => cleanupExpired(prev));
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  // persist
  useEffect(() => {
    savePosts(posts);
  }, [posts]);

  const addPost = (p) => {
    setPosts(prev => [p, ...prev]);
    notify("Your invite is live ✨");
  };

  const joinPost = (postId) => {
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      if (p.playersJoined.includes(user.id)) return p;
      return { ...p, playersJoined: [...p.playersJoined, user.id] };
    }));
    notify("You joined this match! 🏃‍♂️");
  };

  const leavePost = (postId) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, playersJoined: p.playersJoined.filter(id => id !== user.id) } : p));
  };

  const removePost = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId));
    notify("Post removed.");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter(p => {
      if (mineOnly && p.user.id !== user.id) return false;
      if (sportFilter !== "all" && p.sport !== sportFilter) return false;
      if (q && !(`${p.location} ${p.message}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [posts, mineOnly, sportFilter, query, user.id]);

  function notify(msg) {
    setToast({ id: genId(), msg });
    setTimeout(() => setToast(null), 2500);
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-sm px-4 py-2 rounded-xl shadow-lg">{toast.msg}</div>
      )}

      <Hero user={user} />

      <section className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <PostForm currentUser={user} onCreate={addPost} />
          <div className="mt-6 p-4 rounded-2xl bg-white shadow border">
            <h3 className="font-semibold mb-3">Filters</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <select value={sportFilter} onChange={(e)=>setSportFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border">
                  <option value="all">All sports</option>
                  <option>Basketball</option>
                  <option>Football</option>
                  <option>Badminton</option>
                  <option>Volleyball</option>
                  <option>Cricket</option>
                  <option>Table Tennis</option>
              <option>Walking</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={mineOnly} onChange={(e)=>setMineOnly(e.target.checked)} />
                Show only my posts
              </label>
              <input value={query} onChange={(e)=>setQuery(e.target.value)} className="w-full px-3 py-2 rounded-xl border" placeholder="Search location/message" />
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Active Invites</h3>
            <span className="text-xs text-gray-500">Auto-expires after end time</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.length === 0 ? (
              <EmptyState />
            ) : filtered.map(p => (
              <PostCard key={p.id} post={p} currentUser={user} onJoin={joinPost} onLeave={leavePost} onRemove={removePost} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function cleanupExpired(posts) {
  const now = Date.now();
  const next = posts.filter(p => new Date(p.endsAt).getTime() > now);
  if (next.length !== posts.length) savePosts(next);
  return next.sort((a,b) => new Date(b.startsAt) - new Date(a.startsAt));
}

function Hero({ user }) {
  return (
    <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold">Hi {user.name.split(" ")[0]}, ready to play?</h2>
          <p className="text-white/90 text-sm mt-1">Post when you're free and let others join. Great for quick 3v3 basketball, 5-a-side football, and more.</p>
        </div>
        <span className="hidden sm:inline text-xs bg-white/15 px-3 py-1 rounded-full">MVP • Local only</span>
      </div>
    </div>
  );
}

function PostForm({ currentUser, onCreate }) {
  const [sport, setSport] = useState("Basketball");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [startsAt, setStartsAt] = useState(() => new Date(Date.now() + 15*60*1000).toISOString().slice(0,16));
  const [endsAt, setEndsAt] = useState(() => new Date(Date.now() + 75*60*1000).toISOString().slice(0,16));
  const [maxPlayers, setMaxPlayers] = useState(0); // 0 = unlimited
  const [err, setErr] = useState("");

  const formRef = useRef(null);

  function submit(e){
    e.preventDefault();
    setErr("");
    const s = new Date(startsAt).getTime();
    const eT = new Date(endsAt).getTime();
    if (!location.trim()) return setErr("Please provide a location/court.");
    if (isNaN(s) || isNaN(eT)) return setErr("Please provide valid start/end times.");
    if (eT <= s) return setErr("End time must be after start time.");

    const post = {
      id: genId(),
      user: { id: currentUser.id, name: currentUser.name, email: currentUser.email },
      sport,
      location: location.trim(),
      message: message.trim(),
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      maxPlayers: Number(maxPlayers) || 0,
      playersJoined: [],
      createdAt: nowISO(),
    };
    onCreate(post);
    formRef.current?.reset();
    setMessage("");
  }

  return (
    <div className="p-4 rounded-2xl bg-white shadow border">
      <h3 className="font-semibold mb-3">Create an Invite</h3>
      {err && <div className="mb-3 text-sm text-red-600">{err}</div>}
      <form ref={formRef} onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm mb-1">Sport</label>
            <select value={sport} onChange={(e)=>setSport(e.target.value)} className="w-full px-3 py-2 rounded-xl border">
              <option>Basketball</option>
              <option>Football</option>
              <option>Badminton</option>
              <option>Volleyball</option>
              <option>Cricket</option>
              <option>Table Tennis</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">Location</label>
            <input value={location} onChange={(e)=>setLocation(e.target.value)} className="w-full px-3 py-2 rounded-xl border" placeholder="Court B, Ground A" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm mb-1">Starts</label>
            <input type="datetime-local" value={startsAt} onChange={(e)=>setStartsAt(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
          </div>
          <div>
            <label className="block text-sm mb-1">Ends</label>
            <input type="datetime-local" value={endsAt} onChange={(e)=>setEndsAt(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm mb-1">Max players (optional)</label>
            <input type="number" min={0} value={maxPlayers} onChange={(e)=>setMaxPlayers(e.target.value)} className="w-full px-3 py-2 rounded-xl border" placeholder="0 = unlimited" />
          </div>
          <div>
            <label className="block text-sm mb-1">Message (optional)</label>
            <input value={message} onChange={(e)=>setMessage(e.target.value)} className="w-full px-3 py-2 rounded-xl border" placeholder="Need 3 more players" />
          </div>
        </div>

        <button type="submit" className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium">Post Invite</button>
      </form>
    </div>
  );
}

function PostCard({ post, currentUser, onJoin, onLeave, onRemove }) {
  const isOwner = post.user.id === currentUser.id;
  const hasJoined = post.playersJoined.includes(currentUser.id);
  const capacity = post.maxPlayers || Infinity;
  const full = post.playersJoined.length >= capacity && post.maxPlayers > 0;

  const starts = new Date(post.startsAt);
  const ends = new Date(post.endsAt);
  const isLive = Date.now() >= starts.getTime() && Date.now() < ends.getTime();

  return (
    <div className="rounded-2xl border bg-white shadow-sm p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <SportBadge sport={post.sport} />
          <div>
            <div className="font-medium">{post.sport}</div>
            <div className="text-xs text-gray-500">by {post.user.name}</div>
          </div>
        </div>
        {isOwner && (
          <button onClick={()=>onRemove(post.id)} className="text-xs px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700">Remove</button>
        )}
      </div>

      <div className="text-sm">
        <div className="flex items-center gap-2"><span>📍</span><span>{post.location}</span></div>
        {post.message && <div className="mt-1 text-gray-700">{post.message}</div>}
      </div>

      <div className="text-xs text-gray-600">
        <span className="inline-block mr-3">⏰ {fmtRange(starts, ends)}</span>
        {isLive && <span className="inline-block px-2 py-0.5 rounded-full bg-green-100 text-green-700">Live</span>}
      </div>

      <div className="flex items-center justify-between text-sm">
        <div>
          <span className="font-medium">{post.playersJoined.length}</span> joined
          {post.maxPlayers > 0 && <span className="text-gray-500"> / {post.maxPlayers}</span>}
        </div>
        <div className="flex items-center gap-2">
          {!isOwner && !hasJoined && (
            <button disabled={full} onClick={()=>onJoin(post.id)} className={classNames("px-3 py-1.5 rounded-xl text-white",
              full ? "bg-gray-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700")}>Join</button>
          )}
          {!isOwner && hasJoined && (
            <button onClick={()=>onLeave(post.id)} className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200">Leave</button>
          )}
          {isOwner && (
            <span className="text-xs text-gray-500">You created this</span>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState(){
  return (
    <div className="col-span-full">
      <div className="p-8 rounded-2xl border-2 border-dashed text-center text-gray-500 bg-white">
        <p className="font-medium">No invites match your filters.</p>
        <p className="text-sm">Create one on the left and get a game going!</p>
      </div>
    </div>
  );
}

function SportBadge({ sport }){
  const icon = {
    Basketball: "🏀",
    Football: "⚽",
    Badminton: "🏸",
    Volleyball: "🏐",
    Cricket: "🏏",
    "Table Tennis": "🏓",
    Walking: "🚶"
  }[sport] || "🎯";

  return (
    <span className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-indigo-50 text-lg">{icon}</span>
  );
}

function fmtRange(s, e){
  const intl = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  return `${intl.format(s)} → ${intl.format(e)}`;
}
