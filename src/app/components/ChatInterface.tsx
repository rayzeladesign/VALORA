import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, Mic, MoreVertical, Phone, Image, Copy, Trash2, Reply, Square, Download, X, Search, CheckSquare, Trash, ChevronLeft } from "lucide-react";
import { CosmicBackground } from "./CosmicBackground";
import { db, rtdb } from "../../lib/firebase";
import { collection, addDoc, onSnapshot, orderBy, query, serverTimestamp, deleteDoc, doc, updateDoc, writeBatch } from "firebase/firestore";
import { ref, set, onValue, onDisconnect, serverTimestamp as rtServerTimestamp } from "firebase/database";
import { sendNotification } from "../../lib/notifications";
import { VoiceCallUI } from "./VoiceCallUI";
import { VoiceCall, type CallState } from "../../lib/webrtc";

interface Message {
  id: string;
  from: string;
  text?: string;
  imageUrl?: string;
  audioUrl?: string;
  replyTo?: { text?: string; from: string; imageUrl?: string; audioUrl?: string };
  time: string;
  readBy?: string[];
}

interface Props { userName: string; }

const CLOUD_NAME = "djbtrg2i6";
const UPLOAD_PRESET = "valora_uploads";

const PARTNER_NAMES: Record<string, { name: string; emoji: string }> = {
  "Azela": { name: "Azura", emoji: "⭐" },
  "Azura": { name: "Azela", emoji: "🌙" },
};

function AudioPlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 160 }}>
      <audio ref={audioRef} src={src}
        onLoadedMetadata={e => setDuration((e.target as HTMLAudioElement).duration)}
        onTimeUpdate={e => setCurrent((e.target as HTMLAudioElement).currentTime)}
        onEnded={() => { setPlaying(false); setCurrent(0); }} />
      <button onClick={toggle} style={{ width: 32, height: 32, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(192,132,252,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#e2e8f0", flexShrink: 0, fontSize: 14 }}>
        {playing ? "⏸" : "▶"}
      </button>
      <div style={{ flex: 1 }}>
        <div style={{ height: 3, background: "rgba(255,255,255,0.1)", borderRadius: 2, marginBottom: 4 }}>
          <div style={{ height: "100%", width: `${duration ? (current / duration) * 100 : 0}%`, background: "rgba(192,132,252,0.7)", borderRadius: 2, transition: "width 0.1s" }} />
        </div>
        <div style={{ fontFamily: "Space Grotesk", fontSize: 10, color: "rgba(148,163,184,0.6)" }}>{fmt(current)} / {fmt(duration)}</div>
      </div>
    </div>
  );
}

export function ChatInterface({ userName }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [contextMenu, setContextMenu] = useState<{ msg: Message; x: number; y: number } | null>(null);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [swipingId, setSwipingId] = useState<string | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);

  // NEW STATE
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const [showDeleteSelectedConfirm, setShowDeleteSelectedConfirm] = useState(false);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const swipeXRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const partner = PARTNER_NAMES[userName] ?? { name: "Partner", emoji: "🌙" };
  const [callState, setCallState] = useState<CallState>("idle");
  const [incomingCaller, setIncomingCaller] = useState<string>("");
  const voiceCallRef = useRef<VoiceCall | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const isTouchDevice = useRef(
  typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0)
);
  
  // Filter messages for search
  const displayMessages = searchMode && searchQuery.trim()
    ? messages.filter(m =>
        m.text?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : messages;

  useEffect(() => {
    const presenceRef = ref(rtdb, `presence/${userName}`);
    const connectedRef = ref(rtdb, '.info/connected');
    onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        set(presenceRef, { online: true, lastSeen: rtServerTimestamp() });
        onDisconnect(presenceRef).set({ online: false, lastSeen: rtServerTimestamp() });
      }
    });
    return () => { set(presenceRef, { online: false, lastSeen: rtServerTimestamp() }); };
  }, [userName]);

  useEffect(() => {
    const partnerRef = ref(rtdb, `presence/${partner.name}`);
    return onValue(partnerRef, (snap) => {
      setPartnerOnline(snap.val()?.online === true);
    });
  }, [partner.name]);

  useEffect(() => {
    const typingRef = ref(rtdb, `typing/${partner.name}`);
    return onValue(typingRef, snap => {
      setPartnerTyping(snap.val() === true);
    });
  }, [partner.name]);

useEffect(() => {
  const room = [userName, partner.name].sort().join("_");
  const callRef = ref(rtdb, `calls/${room}`);
  return onValue(callRef, snap => {
    const data = snap.val();
    if (!data) return;
    if (data.receiverId === userName && data.status === "calling" && callState === "idle") {
      setIncomingCaller(data.callerId);
      setCallState("incoming");
    }
  });
}, [userName, partner.name, callState]);
  
  useEffect(() => {
    const q = query(collection(db, "messages"), orderBy("createdAt", "asc"));
    return onSnapshot(q, snap => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Message));
      setMessages(msgs);
      msgs.forEach(async (msg) => {
        if (msg.from !== userName && (!msg.readBy || !msg.readBy.includes(userName))) {
          await updateDoc(doc(db, "messages", msg.id), { readBy: [...(msg.readBy ?? []), userName] });
        }
      });
    });
  }, [userName]);

  useEffect(() => {
    if (!searchMode) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, searchMode]);

  useEffect(() => {
    if (searchMode) setTimeout(() => searchInputRef.current?.focus(), 100);
  }, [searchMode]);

  useEffect(() => {
    const close = () => { setContextMenu(null); setShowMoreMenu(false); };
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const uploadToCloudinary = async (blob: Blob, type: "image" | "video" | "raw"): Promise<string> => {
    const fd = new FormData();
    fd.append("file", blob);
    fd.append("upload_preset", UPLOAD_PRESET);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${type === "raw" ? "raw" : type}/upload`, { method: "POST", body: fd });
    return (await res.json()).secure_url;
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");
    const data: any = {
      from: userName, text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      createdAt: serverTimestamp(), readBy: [userName],
    };
    if (replyTo) data.replyTo = { from: replyTo.from, text: replyTo.text ?? null, imageUrl: replyTo.imageUrl ?? null, audioUrl: replyTo.audioUrl ?? null };
    setReplyTo(null);
    set(ref(rtdb, `typing/${userName}`), false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    await addDoc(collection(db, "messages"), data);
    await sendNotification(userName, text, partner.name);
  };

  const sendImage = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file, file.type.startsWith("video/") ? "video" : "image");
      await addDoc(collection(db, "messages"), {
        from: userName, imageUrl: url,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        createdAt: serverTimestamp(), readBy: [userName],
      });
      await sendNotification(userName, "📷 Sent a photo", partner.name);
    } finally { setUploading(false); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = e => audioChunksRef.current.push(e.data);
      mr.onstop = async () => { stream.getTracks().forEach(t => t.stop()); };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000);
    } catch { }
  };

  const stopRecording = async (send: boolean) => {
    if (!mediaRecorderRef.current) return;
    if (send) {
      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = await uploadToCloudinary(blob, "raw");
        await addDoc(collection(db, "messages"), {
          from: userName, audioUrl: url,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          createdAt: serverTimestamp(), readBy: [userName],
        });
        await sendNotification(userName, "🎵 Sent a voice note", partner.name);
      };
    } else {
      mediaRecorderRef.current.onstop = () => { audioChunksRef.current = []; };
    }
    mediaRecorderRef.current.stop();
    setRecording(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setRecSeconds(0);
  };

  const deleteMessage = async (id: string) => {
    await deleteDoc(doc(db, "messages", id));
    setContextMenu(null);
  };

  const copyMessage = (text?: string) => {
    if (text) navigator.clipboard.writeText(text);
    setContextMenu(null);
  };

  const downloadMedia = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl; a.download = filename; a.click();
      URL.revokeObjectURL(blobUrl);
    } catch { window.open(url, "_blank"); }
  };

const handleStartCall = async () => {
  const vc = new VoiceCall();
  voiceCallRef.current = vc;
  vc.onStateChange = state => setCallState(state);
  vc.onRemoteStream = stream => {
  if (remoteAudioRef.current) {
    remoteAudioRef.current.srcObject = stream;
    remoteAudioRef.current.play().catch(console.error);
  }
};
  await vc.startCall(userName, partner.name);
};

const handleAnswerCall = async () => {
  const vc = new VoiceCall();
  voiceCallRef.current = vc;
  vc.onStateChange = state => setCallState(state);
  vc.onRemoteStream = stream => {
  if (remoteAudioRef.current) {
    remoteAudioRef.current.srcObject = stream;
    remoteAudioRef.current.play().catch(console.error);
  }
};
  await vc.answerCall(incomingCaller, userName);
};

const handleRejectCall = async () => {
  await new VoiceCall().rejectCall(incomingCaller, userName);
  setCallState("idle");
};

const handleHangup = async () => {
  await voiceCallRef.current?.hangup(userName, partner.name);
  voiceCallRef.current = null;
  setCallState("idle");
};

const handleToggleMute = () => {
  return voiceCallRef.current?.toggleMute() ?? false;
};
  
  // NEW: Delete selected messages
  const deleteSelected = async () => {
    const batch = writeBatch(db);
    selectedIds.forEach(id => batch.delete(doc(db, "messages", id)));
    await batch.commit();
    setSelectedIds(new Set());
    setSelectMode(false);
    setShowDeleteSelectedConfirm(false);
  };

  // NEW: Delete all messages
  const deleteAll = async () => {
    const batch = writeBatch(db);
    messages.forEach(m => batch.delete(doc(db, "messages", m.id)));
    await batch.commit();
    setShowDeleteAllConfirm(false);
  };

  const toggleSelectMessage = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleTouchStart = (msg: Message, e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    setSwipingId(msg.id);
    swipeXRef.current = 0;
    setSwipeX(0);
    longPressRef.current = setTimeout(() => {
      if (!selectMode) setContextMenu({ msg, x: e.touches[0].clientX, y: e.touches[0].clientY });
    }, 500);
  };

  const handleTouchMove = (e: React.TouchEvent, isSelf: boolean) => {
    const dx = e.touches[0].clientX - touchStartXRef.current;
    const dy = e.touches[0].clientY - (touchStartYRef.current ?? 0);
    if (Math.abs(dy) > Math.abs(dx)) { swipeXRef.current = 0; setSwipeX(0); return; }
    if (longPressRef.current) { clearTimeout(longPressRef.current); longPressRef.current = null; }
    if (isSelf && dx < 0 && dx > -80) { swipeXRef.current = dx; setSwipeX(dx); }
    else if (!isSelf && dx > 0 && dx < 80) { swipeXRef.current = dx; setSwipeX(dx); }
    else { swipeXRef.current = 0; setSwipeX(0); }
  };

  const handleTouchEnd = (msg: Message, isSelf: boolean) => {
    if (longPressRef.current) { clearTimeout(longPressRef.current); longPressRef.current = null; }
    const currentSwipe = swipeXRef.current;
    if (!selectMode) {
      if (isSelf && currentSwipe < -50) setReplyTo(msg);
      else if (!isSelf && currentSwipe > 50) setReplyTo(msg);
    }
    swipeXRef.current = 0;
    setSwipeX(0);
    setSwipingId(null);
  };

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const ReadReceipt = ({ msg }: { msg: Message }) => {
    if (msg.from !== userName) return null;
    const isRead = msg.readBy?.includes(partner.name);
    return <span style={{ marginLeft: 4, fontSize: 11, color: isRead ? "rgba(255,255,255,0.9)" : "rgba(148,163,184,0.4)" }}>{isRead ? "✓✓" : "✓"}</span>;
  };

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", position: "relative", background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)" }}>
      <CosmicBackground />

      {/* ── TOP BAR ── */}
      <div style={{ flexShrink: 0, position: "relative", zIndex: 10, background: "rgba(5,8,24,0.7)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 20px 14px", display: "flex", alignItems: "center", gap: 12 }}>

        {/* Select mode: back button + count */}
        {selectMode ? (
          <>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => { setSelectMode(false); setSelectedIds(new Set()); }}
              style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(192,132,252,0.8)", display: "flex", alignItems: "center" }}>
              <ChevronLeft size={22} />
            </motion.button>
            <div style={{ flex: 1, fontFamily: "Space Grotesk", fontSize: 13, color: "rgba(226,232,240,0.9)", letterSpacing: "0.05em" }}>
              {selectedIds.size} selected
            </div>
            {selectedIds.size > 0 && (
              <motion.button whileTap={{ scale: 0.9 }} onClick={(e) => { e.stopPropagation(); setShowDeleteSelectedConfirm(true); }}
                style={{ background: "rgba(248,113,113,0.15)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 20, padding: "6px 14px", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(248,113,113,0.9)", display: "flex", alignItems: "center", gap: 6 }}>
                <Trash2 size={13} /> Delete
              </motion.button>
            )}
          </>
        ) : searchMode ? (
          <>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => { setSearchMode(false); setSearchQuery(""); }}
              style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(192,132,252,0.8)", display: "flex", alignItems: "center" }}>
              <ChevronLeft size={22} />
            </motion.button>
            <div style={{ flex: 1, background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "8px 14px", display: "flex", alignItems: "center", gap: 8, border: "1px solid rgba(255,255,255,0.08)" }}>
              <Search size={14} style={{ color: "rgba(192,132,252,0.5)", flexShrink: 0 }} />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search messages…"
                style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontFamily: "Space Grotesk", fontSize: 13, color: "#e2e8f0" }}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(148,163,184,0.5)", display: "flex", padding: 0 }}>
                  <X size={14} />
                </button>
              )}
            </div>
            <div style={{ fontFamily: "Space Grotesk", fontSize: 10, color: "rgba(148,163,184,0.4)", whiteSpace: "nowrap" }}>
              {searchQuery ? `${displayMessages.length} found` : ""}
            </div>
          </>
        ) : (
          <>
            {/* Normal top bar */}
            <div style={{ position: "relative" }}>
              <motion.div animate={{ boxShadow: ["0 0 12px rgba(192,132,252,0.4)", "0 0 24px rgba(192,132,252,0.7)", "0 0 12px rgba(192,132,252,0.4)"] }} transition={{ duration: 3, repeat: Infinity }}
                style={{ width: 44, height: 44, borderRadius: "50%", background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.2), rgba(107,33,168,0.8))", border: "1.5px solid rgba(192,132,252,0.5)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                {partner.emoji}
              </motion.div>
              <div style={{ position: "absolute", bottom: 1, right: 1, width: 11, height: 11, borderRadius: "50%", background: partnerOnline ? "#34d399" : "#64748b", border: "2px solid #050818", boxShadow: partnerOnline ? "0 0 6px rgba(52,211,153,0.8)" : "none", transition: "all 0.3s" }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 17, color: "#e2e8f0", fontStyle: "italic" }}>{partner.name}</div>
              <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.12em", color: partnerOnline ? "rgba(52,211,153,0.8)" : "rgba(148,163,184,0.4)", transition: "color 0.3s" }}>
                {partnerOnline ? "IN YOUR GALAXY" : "AWAY FROM GALAXY"}
              </div>
            </div>
            <motion.button whileTap={{ scale: 0.9 }} onClick={handleStartCall}
  style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(192,132,252,0.6)" }}>
  <Phone size={18} />
</motion.button>

            {/* More menu button */}
            <div style={{ position: "relative" }}>
              <motion.button whileTap={{ scale: 0.9 }} onClick={e => { e.stopPropagation(); setShowMoreMenu(v => !v); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(192,132,252,0.6)" }}>
                <MoreVertical size={18} />
              </motion.button>

              <AnimatePresence>
                {showMoreMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -8 }}
                    transition={{ duration: 0.15 }}
                    onClick={e => e.stopPropagation()}
                    style={{ position: "absolute", top: 32, right: 0, zIndex: 200, background: "rgba(10,12,40,0.97)", backdropFilter: "blur(24px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.6)", minWidth: 180 }}
                  >
                    {/* Search */}
                    <button onClick={() => { setSearchMode(true); setShowMoreMenu(false); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "13px 18px", background: "none", border: "none", cursor: "pointer", color: "rgba(226,232,240,0.9)", fontFamily: "Space Grotesk", fontSize: 13, borderBottom: "1px solid rgba(255,255,255,0.05)", textAlign: "left" }}>
                      <Search size={15} style={{ color: "rgba(192,132,252,0.7)" }} /> Search Message
                    </button>
                    {/* Select */}
                    <button onClick={() => { setSelectMode(true); setShowMoreMenu(false); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "13px 18px", background: "none", border: "none", cursor: "pointer", color: "rgba(226,232,240,0.9)", fontFamily: "Space Grotesk", fontSize: 13, borderBottom: "1px solid rgba(255,255,255,0.05)", textAlign: "left" }}>
                      <CheckSquare size={15} style={{ color: "rgba(96,165,250,0.7)" }} /> Select Message
                    </button>
                    {/* Delete All */}
                    <button onClick={() => { setShowDeleteAllConfirm(true); setShowMoreMenu(false); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "13px 18px", background: "none", border: "none", cursor: "pointer", color: "rgba(248,113,113,0.9)", fontFamily: "Space Grotesk", fontSize: 13, textAlign: "left" }}>
                      <Trash size={15} style={{ color: "rgba(248,113,113,0.7)" }} /> Delete All Chat
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>

      {/* ── MESSAGES ── */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "16px 16px 8px", scrollbarWidth: "none", position: "relative", zIndex: 5 }}>

        {/* Search empty state */}
        {searchMode && searchQuery && displayMessages.length === 0 && (
          <div style={{ textAlign: "center", marginTop: 60, color: "rgba(148,163,184,0.4)", fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 16 }}>
            No messages found ✦
          </div>
        )}

        {!searchMode && messages.length === 0 && (
          <div style={{ textAlign: "center", marginTop: 60, color: "rgba(148,163,184,0.4)", fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 16 }}>Your story begins here ✨</div>
        )}

      {displayMessages.map((msg) => {
  const isSelf = msg.from === userName;
  const isSelected = selectedIds.has(msg.id);

  const renderText = (text?: string) => {
    if (!searchMode || !searchQuery.trim() || !text)
      return <p style={{ fontFamily: "Space Grotesk", fontSize: 14, color: "#e2e8f0", lineHeight: 1.5, margin: 0 }}>{text}</p>;
    const parts = text.split(new RegExp(`(${searchQuery})`, "gi"));
    return (
      <p style={{ fontFamily: "Space Grotesk", fontSize: 14, color: "#e2e8f0", lineHeight: 1.5, margin: 0 }}>
        {parts.map((part, i) =>
          part.toLowerCase() === searchQuery.toLowerCase()
            ? <mark key={i} style={{ background: "rgba(252,211,77,0.35)", color: "#fcd34d", borderRadius: 3, padding: "0 2px" }}>{part}</mark>
            : part
        )}
      </p>
    );
  };

  return (
    <motion.div key={msg.id}
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4 }}
      style={{
        display: "flex",
        justifyContent: isSelf ? "flex-end" : "flex-start",
        marginBottom: 10,
        alignItems: "flex-end",
        gap: 6,
        transform: swipingId === msg.id ? `translateX(${swipeX}px)` : "translateX(0)",
        transition: swipeX === 0 ? "transform 0.3s" : "none",
        touchAction: swipingId === msg.id ? "none" : "pan-y",
        position: "relative",
      }}
      onClick={() => { if (selectMode) toggleSelectMessage(msg.id); }}
      onTouchStart={e => !selectMode && handleTouchStart(msg, e)}
      onTouchMove={e => !selectMode && handleTouchMove(e, isSelf)}
      onTouchEnd={() => !selectMode && handleTouchEnd(msg, isSelf)}
    >
      {/* Checkbox kiri (partner) */}
      {selectMode && !isSelf && (
        <div style={{ flexShrink: 0, width: 22, height: 22, borderRadius: "50%", border: `2px solid ${isSelected ? "#c084fc" : "rgba(148,163,184,0.3)"}`, background: isSelected ? "rgba(192,132,252,0.25)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s", marginBottom: 4 }}>
          {isSelected && <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#c084fc" }} />}
        </div>
      )}

      {!isSelf && (
        <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.2), rgba(107,33,168,0.8))", border: "1px solid rgba(192,132,252,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>{partner.emoji}</div>
      )}

      {/* Bubble wrapper */}
      <div
        className="msg-bubble-wrapper"
        style={{ maxWidth: "72%", minWidth: 80, position: "relative" }}
        onMouseEnter={e => {
          if (selectMode || isTouchDevice.current) return;
          const el = e.currentTarget.querySelector<HTMLElement>(".bubble-actions");
          if (el) el.style.opacity = "1";
        }}
        onMouseLeave={e => {
          if (isTouchDevice.current) return;
          const el = e.currentTarget.querySelector<HTMLElement>(".bubble-actions");
          if (el) el.style.opacity = "0";
        }}
      >
        {/* Desktop hover buttons — HANYA satu blok ini, tidak ada duplikat */}
        {!selectMode && !isTouchDevice.current && (
          <div
            className="bubble-actions"
            style={{
              position: "absolute",
              top: "50%",
              transform: "translateY(-50%)",
              ...(isSelf
                ? { left: -108, flexDirection: "row" as const }
                : { right: -108, flexDirection: "row-reverse" as const }),
              display: "flex",
              gap: 6,
              opacity: 0,
              transition: "opacity 0.2s",
              zIndex: 20,
              pointerEvents: "auto",
            }}
          >
            <motion.button
              whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.9 }}
              onClick={e => { e.stopPropagation(); setReplyTo(msg); }}
              title="Reply"
              style={{ width: 30, height: 30, borderRadius: "50%", border: "1px solid rgba(192,132,252,0.3)", background: "rgba(10,12,40,0.9)", backdropFilter: "blur(10px)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(192,132,252,0.8)" }}
            >
              <Reply size={13} />
            </motion.button>

            {msg.text && (
              <motion.button
                whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.9 }}
                onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(msg.text!); }}
                title="Copy"
                style={{ width: 30, height: 30, borderRadius: "50%", border: "1px solid rgba(148,163,184,0.2)", background: "rgba(10,12,40,0.9)", backdropFilter: "blur(10px)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(148,163,184,0.7)" }}
              >
                <Copy size={13} />
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.9 }}
              onClick={e => { e.stopPropagation(); deleteMessage(msg.id); }}
              title="Delete"
              style={{ width: 30, height: 30, borderRadius: "50%", border: "1px solid rgba(248,113,113,0.3)", background: "rgba(10,12,40,0.9)", backdropFilter: "blur(10px)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(248,113,113,0.8)" }}
            >
              <Trash2 size={13} />
            </motion.button>
          </div>
        )}

        {msg.replyTo && (
          <div style={{ marginBottom: 2, padding: "6px 10px", borderRadius: "10px 10px 0 0", background: isSelf ? "rgba(107,33,168,0.25)" : "rgba(255,255,255,0.04)", borderLeft: "2px solid rgba(192,132,252,0.6)" }}>
            <div style={{ fontFamily: "Space Grotesk", fontSize: 10, color: "rgba(212,160,23,0.9)", marginBottom: 2, fontWeight: 500 }}>{msg.replyTo.from}</div>
            <div style={{ fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(192,132,252,0.8)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 }}>
              {msg.replyTo.audioUrl ? "🎵 Voice note" : msg.replyTo.imageUrl ? "📷 Photo" : msg.replyTo.text}
            </div>
          </div>
        )}

        <div
          style={{
            padding: msg.imageUrl ? "6px" : msg.audioUrl ? "10px 14px" : "12px 16px",
            borderRadius: msg.replyTo ? (isSelf ? "0 20px 6px 20px" : "20px 0 20px 6px") : (isSelf ? "20px 20px 6px 20px" : "20px 20px 20px 6px"),
            background: isSelected ? (isSelf ? "rgba(192,132,252,0.35)" : "rgba(192,132,252,0.15)") : (isSelf ? "rgba(107,33,168,0.35)" : "rgba(255,255,255,0.06)"),
            backdropFilter: "blur(20px)",
            border: isSelected ? "1px solid rgba(192,132,252,0.5)" : (isSelf ? "1px solid rgba(192,132,252,0.2)" : "1px solid rgba(255,255,255,0.08)"),
            cursor: selectMode ? "pointer" : "default",
            transition: "background 0.2s, border 0.2s",
            opacity: selectMode && !isSelected ? 0.5 : 1,
          }}
          onContextMenu={e => { if (!selectMode) { e.preventDefault(); setContextMenu({ msg, x: e.clientX, y: e.clientY }); } }}
        >
          {msg.imageUrl ? (
            <div style={{ position: "relative", display: "inline-block" }}>
              <img src={msg.imageUrl} alt="img" style={{ maxWidth: 200, maxHeight: 200, borderRadius: 14, display: "block" }} />
              {!selectMode && (
                <button onClick={() => downloadMedia(msg.imageUrl!, "photo.jpg")}
                  style={{ position: "absolute", bottom: 6, right: 6, width: 28, height: 28, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                  <Download size={12} />
                </button>
              )}
            </div>
          ) : msg.audioUrl ? (
            <div style={{ position: "relative" }}>
              <AudioPlayer src={msg.audioUrl} />
              {!selectMode && (
                <button onClick={() => downloadMedia(msg.audioUrl!, "voice-note.webm")}
                  style={{ position: "absolute", top: 0, right: -8, width: 22, height: 22, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(148,163,184,0.6)" }}>
                  <Download size={10} />
                </button>
              )}
            </div>
          ) : renderText(msg.text)}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: isSelf ? "flex-end" : "flex-start", marginTop: 4, gap: 2 }}>
          <span style={{ fontFamily: "Space Grotesk", fontSize: 10, color: "rgba(148,163,184,0.4)" }}>{msg.time}</span>
          <ReadReceipt msg={msg} />
        </div>
      </div>

      {/* Checkbox kanan (self) */}
      {selectMode && isSelf && (
        <div style={{ flexShrink: 0, width: 22, height: 22, borderRadius: "50%", border: `2px solid ${isSelected ? "#c084fc" : "rgba(148,163,184,0.3)"}`, background: isSelected ? "rgba(192,132,252,0.25)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s", marginBottom: 4 }}>
          {isSelected && <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#c084fc" }} />}
        </div>
      )}
    </motion.div>
  );
})}
        <AnimatePresence>
          {partnerTyping && !searchMode && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
              style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.2), rgba(107,33,168,0.8))", border: "1px solid rgba(192,132,252,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>{partner.emoji}</div>
              <div style={{ padding: "10px 16px", borderRadius: "20px 20px 20px 6px", background: "rgba(255,255,255,0.06)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(192,132,252,0.6)", fontStyle: "italic" }}>{partner.name} is typing...</span>
                <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
                  {[0, 1, 2].map(i => (
                    <motion.div key={i} animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                      style={{ width: 4, height: 4, borderRadius: "50%", background: "rgba(192,132,252,0.7)" }} />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      {/* ── CONTEXT MENU ── */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            onClick={e => e.stopPropagation()}
            style={{ position: "fixed", top: Math.min(contextMenu.y, window.innerHeight - 160), left: Math.min(contextMenu.x, window.innerWidth - 160), zIndex: 100, background: "rgba(10,12,40,0.95)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
            {[
              { icon: <Reply size={15} />, label: "Reply", action: () => { setReplyTo(contextMenu.msg); setContextMenu(null); } },
              { icon: <Copy size={15} />, label: "Copy", action: () => copyMessage(contextMenu.msg.text), hide: !contextMenu.msg.text },
              { icon: <Trash2 size={15} />, label: "Delete", action: () => deleteMessage(contextMenu.msg.id), danger: true },
            ].filter(i => !i.hide).map((item) => (
              <button key={item.label} onClick={item.action}
                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 18px", background: "none", border: "none", cursor: "pointer", color: item.danger ? "rgba(248,113,113,0.9)" : "rgba(226,232,240,0.9)", fontFamily: "Space Grotesk", fontSize: 13, borderBottom: item.label !== "Delete" ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                {item.icon} {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── BOTTOM: reply bar + input ── */}
      {!selectMode && !searchMode && (
        <div style={{ flexShrink: 0, position: "relative", zIndex: 20 }}>
          <AnimatePresence>
            {replyTo && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                style={{ background: "rgba(5,8,24,0.95)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(192,132,252,0.2)", padding: "8px 16px", display: "flex", alignItems: "center", gap: 10 }}>
                <Reply size={14} style={{ color: "rgba(192,132,252,0.6)", flexShrink: 0 }} />
                <div style={{ flex: 1, borderLeft: "2px solid rgba(192,132,252,0.6)", paddingLeft: 10 }}>
                  <div style={{ fontFamily: "Space Grotesk", fontSize: 10, color: "rgba(212,160,23,0.8)", marginBottom: 2 }}>{replyTo.from}</div>
                  <div style={{ fontFamily: "Space Grotesk", fontSize: 12, color: "rgba(226,232,240,0.7)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 220 }}>
                    {replyTo.audioUrl ? "🎵 Voice note" : replyTo.imageUrl ? "📷 Photo" : replyTo.text}
                  </div>
                </div>
                <button onClick={() => setReplyTo(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(148,163,184,0.6)", fontSize: 20, lineHeight: 1 }}>×</button>
              </motion.div>
            )}
          </AnimatePresence>

          <div style={{ background: "rgba(5,8,24,0.85)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(255,255,255,0.06)", padding: "10px 16px 12px", display: "flex", alignItems: "center", gap: 10 }}>
            <input type="file" accept="image/*,video/*" ref={fileRef} style={{ display: "none" }} onChange={e => e.target.files?.[0] && sendImage(e.target.files[0])} />

            {recording ? (
              <>
                <motion.button whileTap={{ scale: 0.88 }} onClick={() => stopRecording(false)}
                  style={{ width: 40, height: 40, borderRadius: "50%", border: "1px solid rgba(248,113,113,0.3)", cursor: "pointer", background: "rgba(248,113,113,0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(248,113,113,0.8)", flexShrink: 0 }}>
                  <X size={16} />
                </motion.button>
                <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
                  <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }}
                    style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(239,68,68,0.9)", flexShrink: 0 }} />
                  <span style={{ fontFamily: "Space Grotesk", fontSize: 14, color: "rgba(226,232,240,0.8)" }}>{fmt(recSeconds)}</span>
                  <span style={{ fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(148,163,184,0.4)" }}>tap ✓ to send</span>
                </div>
                <motion.button whileTap={{ scale: 0.88 }} onClick={() => stopRecording(true)}
                  animate={{ boxShadow: ["0 0 0px rgba(52,211,153,0.3)", "0 0 16px rgba(52,211,153,0.6)", "0 0 0px rgba(52,211,153,0.3)"] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  style={{ width: 42, height: 42, borderRadius: "50%", border: "none", cursor: "pointer", background: "linear-gradient(135deg, rgba(52,211,153,0.8), rgba(16,185,129,0.9))", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0 }}>
                  <Send size={16} />
                </motion.button>
              </>
            ) : (
              <>
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => fileRef.current?.click()} disabled={uploading}
                  style={{ background: "none", border: "none", cursor: "pointer", color: uploading ? "rgba(212,160,23,0.3)" : "rgba(212,160,23,0.6)", flexShrink: 0 }}>
                  {uploading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      style={{ width: 20, height: 20, border: "2px solid rgba(212,160,23,0.3)", borderTopColor: "rgba(212,160,23,0.8)", borderRadius: "50%" }} />
                  ) : <Image size={20} />}
                </motion.button>
                <div style={{ flex: 1, background: "rgba(255,255,255,0.05)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, overflow: "hidden", boxShadow: input ? "0 0 16px rgba(124,58,237,0.2)" : "none", transition: "box-shadow 0.3s" }}>
                  <input value={input}
                    onChange={e => {
                      setInput(e.target.value);
                      set(ref(rtdb, `typing/${userName}`), true);
                      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                      typingTimeoutRef.current = setTimeout(() => { set(ref(rtdb, `typing/${userName}`), false); }, 2000);
                    }}
                    onKeyDown={e => e.key === "Enter" && sendMessage()}
                    placeholder="Whisper to the cosmos…"
                    style={{ width: "100%", border: "none", background: "transparent", padding: "10px 16px", outline: "none", fontFamily: "Space Grotesk", fontSize: 14, color: "#e2e8f0" }}
                  />
                </div>
                {input.trim() ? (
                  <motion.button whileTap={{ scale: 0.88 }} initial={{ scale: 0 }} animate={{ scale: 1 }} onClick={sendMessage}
                    style={{ width: 42, height: 42, borderRadius: "50%", border: "none", cursor: "pointer", background: "linear-gradient(135deg, #7b2ff7, #4a1f8a)", boxShadow: "0 0 20px rgba(123,47,247,0.5)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0 }}>
                    <Send size={16} />
                  </motion.button>
                ) : (
                  <motion.button whileTap={{ scale: 0.88 }} onClick={startRecording}
                    style={{ width: 42, height: 42, borderRadius: "50%", border: "1px solid rgba(212,160,23,0.3)", cursor: "pointer", background: "rgba(212,160,23,0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(212,160,23,0.8)", flexShrink: 0 }}>
                    <Mic size={16} />
                  </motion.button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ── CONFIRM: Delete Selected ── */}
      <AnimatePresence>
        {showDeleteSelectedConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(5,8,24,0.85)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <motion.div initial={{ scale: 0.88, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.88, opacity: 0 }}
              style={{ width: "100%", maxWidth: 320, borderRadius: 24, background: "rgba(10,12,40,0.98)", border: "1px solid rgba(248,113,113,0.2)", boxShadow: "0 20px 60px rgba(0,0,0,0.6)", padding: 28 }}>
              <div style={{ fontSize: 32, marginBottom: 12, textAlign: "center" }}>🗑️</div>
              <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 20, color: "#e2e8f0", textAlign: "center", marginBottom: 8 }}>Delete Messages</h3>
              <p style={{ fontFamily: "Space Grotesk", fontSize: 12, color: "rgba(148,163,184,0.6)", textAlign: "center", marginBottom: 24, lineHeight: 1.6 }}>
                Delete {selectedIds.size} selected message{selectedIds.size > 1 ? "s" : ""}? This cannot be undone.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setShowDeleteSelectedConfirm(false)}
                  style={{ flex: 1, padding: "12px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 12, color: "rgba(148,163,184,0.7)", letterSpacing: "0.1em" }}>
                  CANCEL
                </button>
                <button onClick={deleteSelected}
                  style={{ flex: 1, padding: "12px", borderRadius: 14, border: "none", background: "linear-gradient(135deg, rgba(220,38,38,0.8), rgba(248,113,113,0.7))", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 12, color: "#fff", letterSpacing: "0.1em", boxShadow: "0 0 20px rgba(220,38,38,0.3)" }}>
                  DELETE
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CONFIRM: Delete All ── */}
      <AnimatePresence>
        {showDeleteAllConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(5,8,24,0.85)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <motion.div initial={{ scale: 0.88, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.88, opacity: 0 }}
              style={{ width: "100%", maxWidth: 320, borderRadius: 24, background: "rgba(10,12,40,0.98)", border: "1px solid rgba(248,113,113,0.25)", boxShadow: "0 20px 60px rgba(0,0,0,0.6)", padding: 28 }}>
              <div style={{ fontSize: 32, marginBottom: 12, textAlign: "center" }}>⚠️</div>
              <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 20, color: "#e2e8f0", textAlign: "center", marginBottom: 8 }}>Delete All Chat</h3>
              <p style={{ fontFamily: "Space Grotesk", fontSize: 12, color: "rgba(148,163,184,0.6)", textAlign: "center", marginBottom: 24, lineHeight: 1.6 }}>
                This will permanently erase your entire conversation. Both sides will be cleared. This cannot be undone.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setShowDeleteAllConfirm(false)}
                  style={{ flex: 1, padding: "12px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 12, color: "rgba(148,163,184,0.7)", letterSpacing: "0.1em" }}>
                  CANCEL
                </button>
                <button onClick={deleteAll}
                  style={{ flex: 1, padding: "12px", borderRadius: 14, border: "none", background: "linear-gradient(135deg, rgba(185,28,28,0.9), rgba(220,38,38,0.8))", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 12, color: "#fff", letterSpacing: "0.1em", boxShadow: "0 0 20px rgba(185,28,28,0.4)" }}>
                  DELETE ALL
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      
      <AnimatePresence>
  {callState !== "idle" && (
    <VoiceCallUI
      state={callState}
      partnerName={partner.name}
      partnerEmoji={partner.emoji}
      onAnswer={handleAnswerCall}
      onReject={handleRejectCall}
      onHangup={handleHangup}
      onToggleMute={handleToggleMute}
    />
  )}
</AnimatePresence>
    </div>
  );
}
