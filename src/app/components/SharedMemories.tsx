import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, X, Star, Heart, MapPin, Moon, Camera } from "lucide-react";
import { CosmicBackground } from "./CosmicBackground";
import { db } from "../../lib/firebase";
import { collection, addDoc, onSnapshot, orderBy, query, deleteDoc, doc, serverTimestamp } from "firebase/firestore";

interface Memory {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  emoji: string;
  color: string;
  glowColor: string;
  tag: string;
  imageUrl?: string;
  wide?: boolean;
  createdBy: string;
}

const COLORS = [
  { color: "rgba(107,33,168,0.4)", glowColor: "rgba(124,58,237,0.3)" },
  { color: "rgba(15,30,80,0.5)", glowColor: "rgba(0,160,255,0.2)" },
  { color: "rgba(180,90,20,0.35)", glowColor: "rgba(212,160,23,0.25)" },
  { color: "rgba(80,20,120,0.4)", glowColor: "rgba(180,60,220,0.2)" },
  { color: "rgba(20,80,60,0.35)", glowColor: "rgba(52,211,153,0.2)" },
  { color: "rgba(150,60,20,0.35)", glowColor: "rgba(240,120,40,0.2)" },
];

const EMOJIS = ["🌠", "🌙", "💫", "✦", "🌅", "🗺️", "💛", "🌌", "⭐", "🌸"];

const TAG_ICONS: Record<string, React.ReactNode> = {
  Moment: <Star size={10} />,
  Feeling: <Heart size={10} />,
  Place: <MapPin size={10} />,
};

const CLOUD_NAME = "djbtrg2i6";
const UPLOAD_PRESET = "valora_uploads";

interface Props { userName: string; }

function MemoryCard({ mem, onClick, fullWidth }: { mem: Memory; onClick: () => void; fullWidth?: boolean }) {
  const height = fullWidth ? 150 : 140;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      onClick={onClick}
      style={{
        borderRadius: 20,
        background: mem.imageUrl ? "transparent" : mem.color,
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: `0 4px 24px ${mem.glowColor}, inset 0 1px 0 rgba(255,255,255,0.06)`,
        cursor: "pointer",
        minHeight: height,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {mem.imageUrl && (
        <img src={mem.imageUrl} alt={mem.title} style={{ width: "100%", height, objectFit: "cover", borderRadius: 20, display: "block" }} />
      )}
      <div style={{
        position: mem.imageUrl ? "absolute" : "relative",
        inset: 0,
        padding: fullWidth ? 18 : 14,
        background: mem.imageUrl ? "linear-gradient(to top, rgba(5,8,24,0.9) 0%, transparent 60%)" : "transparent",
        borderRadius: 20,
        display: "flex",
        flexDirection: "column",
        justifyContent: mem.imageUrl ? "flex-end" : "flex-start",
      }}>
        {!mem.imageUrl && (
          <div style={{ fontSize: fullWidth ? 28 : 22, marginBottom: 6 }}>{mem.emoji}</div>
        )}
        <div style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: fullWidth ? 16 : 13, color: "#e2e8f0", marginBottom: 4, lineHeight: 1.3 }}>
          {mem.title}
        </div>
        {fullWidth && mem.subtitle && (
          <div style={{ fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(148,163,184,0.6)", lineHeight: 1.4, marginBottom: 8 }}>
            {mem.subtitle}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto" }}>
          <span style={{ fontFamily: "Space Grotesk", fontSize: 9, color: "rgba(148,163,184,0.5)", letterSpacing: "0.1em" }}>{mem.date}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 3, background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "2px 7px", color: "rgba(192,132,252,0.7)" }}>
            {TAG_ICONS[mem.tag]}
            {fullWidth && <span style={{ fontFamily: "Space Grotesk", fontSize: 9, letterSpacing: "0.08em" }}>{mem.tag?.toUpperCase()}</span>}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function SharedMemories({ userName }: Props) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [filter, setFilter] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [tag, setTag] = useState("Moment");
  const [emoji, setEmoji] = useState("🌠");
  const [imageUrl, setImageUrl] = useState("");
  const [colorIdx, setColorIdx] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const filters = ["All", "Moment", "Feeling", "Place"];

  useEffect(() => {
    const q = query(collection(db, "memories"), orderBy("createdAt", "desc"));
    return onSnapshot(q, snap => {
      setMemories(snap.docs.map(d => ({ id: d.id, ...d.data() } as Memory)));
    });
  }, []);

  const filtered = filter === "All" ? memories : memories.filter(m => m.tag === filter);

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", UPLOAD_PRESET);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body: fd });
      const data = await res.json();
      setImageUrl(data.secure_url);
    } finally { setUploading(false); }
  };

  const addMemory = async () => {
    if (!title.trim()) return;
    const c = COLORS[colorIdx];
    await addDoc(collection(db, "memories"), {
      title: title.trim(),
      subtitle: subtitle.trim(),
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      emoji,
      color: c.color,
      glowColor: c.glowColor,
      tag,
      imageUrl: imageUrl || null,
      wide: tag === "Moment",
      createdBy: userName,
      createdAt: serverTimestamp(),
    });
    setTitle(""); setSubtitle(""); setTag("Moment");
    setEmoji("🌠"); setImageUrl(""); setColorIdx(0);
    setShowAdd(false);
  };

  const deleteMemory = async (id: string) => {
    await deleteDoc(doc(db, "memories", id));
    setSelected(null);
  };

  const renderGrid = () => {
    const items: React.ReactNode[] = [];
    let i = 0;
    while (i < filtered.length) {
      const mem = filtered[i];
      if (mem.tag === "Moment") {
        items.push(<MemoryCard key={mem.id} mem={mem} onClick={() => setSelected(mem)} fullWidth />);
        i++;
      } else {
        const next = filtered[i + 1];
        if (next && next.tag !== "Moment") {
          items.push(
            <div key={`pair-${mem.id}`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <MemoryCard mem={mem} onClick={() => setSelected(mem)} />
              <MemoryCard mem={next} onClick={() => setSelected(next)} />
            </div>
          );
          i += 2;
        } else {
          items.push(
            <div key={`single-${mem.id}`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <MemoryCard mem={mem} onClick={() => setSelected(mem)} />
              <div />
            </div>
          );
          i++;
        }
      }
    }
    return items;
  };

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)", position: "relative" }}>
      <CosmicBackground />

      {/* Header */}
      <div style={{ flexShrink: 0, position: "relative", zIndex: 10, padding: "16px 20px 16px", background: "rgba(5,8,24,0.6)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Moon size={14} style={{ color: "rgba(192,132,252,0.7)" }} />
          <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.2em", color: "rgba(192,132,252,0.6)" }}>OUR UNIVERSE</span>
        </div>
        <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 26, color: "#e2e8f0", marginBottom: 14, filter: "drop-shadow(0 0 12px rgba(192,132,252,0.3))" }}>
          Galaxy of Moments
        </h2>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" } as React.CSSProperties}>
          {filters.map(f => (
            <motion.button key={f} onClick={() => setFilter(f)} whileTap={{ scale: 0.93 }}
              style={{ padding: "6px 14px", borderRadius: 20, border: filter === f ? "1px solid rgba(192,132,252,0.5)" : "1px solid rgba(255,255,255,0.08)", background: filter === f ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.03)", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 11, letterSpacing: "0.1em", color: filter === f ? "rgba(192,132,252,0.9)" : "rgba(148,163,184,0.5)", whiteSpace: "nowrap", flexShrink: 0 }}>
              {f.toUpperCase()}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Scroll area */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", position: "relative", zIndex: 5, padding: "16px 16px 0 16px" } as React.CSSProperties}>
        {memories.length === 0 && (
          <div style={{ textAlign: "center", marginTop: 60, color: "rgba(148,163,184,0.4)", fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 16 }}>
            Your first memory awaits ✨
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: 88 }}>
          {renderGrid()}
        </div>
      </div>

      {/* FAB — di luar scroll, di dalam flex column */}
      <div style={{ flexShrink: 0, height: 0, position: "relative", zIndex: 20 }}>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={() => setShowAdd(true)}
          style={{
            position: "absolute",
            right: 20,
            bottom: 12,
            width: 48,
            height: 48,
            borderRadius: "50%",
            border: "none",
            cursor: "pointer",
            background: "linear-gradient(135deg, rgba(212,160,23,0.9), rgba(180,100,20,0.9))",
            boxShadow: "0 0 24px rgba(212,160,23,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
          }}
        >
          <Plus size={22} />
        </motion.button>
      </div>

      {/* Add Memory Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "absolute", inset: 0, zIndex: 100, background: "rgba(5,8,24,0.9)", backdropFilter: "blur(10px)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.05)", flexShrink: 0 }}>
              <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 22, color: "#e2e8f0" }}>New Memory</h3>
              <button onClick={() => setShowAdd(false)} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", color: "rgba(148,163,184,0.8)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: 20, scrollbarWidth: "none" } as React.CSSProperties}>
              <input type="file" accept="image/*" ref={fileRef} style={{ display: "none" }} onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0])} />
              <div onClick={() => fileRef.current?.click()}
                style={{ width: "100%", height: 140, borderRadius: 16, border: "1.5px dashed rgba(192,132,252,0.3)", background: imageUrl ? "transparent" : "rgba(255,255,255,0.02)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, overflow: "hidden" }}>
                {imageUrl ? <img src={imageUrl} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 16 }} />
                  : uploading ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} style={{ width: 24, height: 24, border: "2px solid rgba(192,132,252,0.3)", borderTopColor: "rgba(192,132,252,0.8)", borderRadius: "50%" }} />
                  : <div style={{ textAlign: "center", color: "rgba(148,163,184,0.4)" }}><Camera size={28} style={{ marginBottom: 8 }} /><div style={{ fontFamily: "Space Grotesk", fontSize: 12 }}>Add a photo</div></div>}
              </div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 8 }}>EMOJI</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {EMOJIS.map(e => (
                    <button key={e} onClick={() => setEmoji(e)} style={{ fontSize: 22, background: emoji === e ? "rgba(192,132,252,0.2)" : "rgba(255,255,255,0.04)", border: emoji === e ? "1px solid rgba(192,132,252,0.4)" : "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: "6px 10px", cursor: "pointer" }}>{e}</button>
                  ))}
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 6 }}>TITLE</div>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Our moment..." style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 16px", fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 16, color: "#e2e8f0", outline: "none" }} />
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 6 }}>DESCRIPTION</div>
                <textarea value={subtitle} onChange={e => setSubtitle(e.target.value)} placeholder="What made this special..." rows={3} style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 16px", fontFamily: "Space Grotesk", fontSize: 13, color: "#e2e8f0", outline: "none", resize: "none" }} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 8 }}>CATEGORY</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {["Moment", "Feeling", "Place"].map(t => (
                    <button key={t} onClick={() => setTag(t)} style={{ flex: 1, padding: "10px", borderRadius: 12, border: tag === t ? "1px solid rgba(192,132,252,0.5)" : "1px solid rgba(255,255,255,0.06)", background: tag === t ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.03)", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 11, color: tag === t ? "rgba(192,132,252,0.9)" : "rgba(148,163,184,0.5)", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
                      {TAG_ICONS[t]} {t}
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: 8, fontFamily: "Space Grotesk", fontSize: 10, color: "rgba(148,163,184,0.35)" }}>
                  {tag === "Moment" ? "✦ Tampil memanjang penuh" : "✦ Tampil sebagai kotak kecil berpasangan"}
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 8 }}>CARD COLOR</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {COLORS.map((c, i) => (
                    <button key={i} onClick={() => setColorIdx(i)} style={{ width: 32, height: 32, borderRadius: "50%", background: c.color, border: colorIdx === i ? "2px solid rgba(255,255,255,0.6)" : "2px solid transparent", cursor: "pointer", boxShadow: colorIdx === i ? `0 0 12px ${c.glowColor}` : "none" }} />
                  ))}
                </div>
              </div>
              <motion.button whileTap={{ scale: 0.97 }} onClick={addMemory} disabled={!title.trim()}
                style={{ width: "100%", padding: "16px", borderRadius: 16, border: "none", cursor: title.trim() ? "pointer" : "not-allowed", background: title.trim() ? "linear-gradient(135deg, rgba(107,33,168,0.9), rgba(124,58,237,0.8))" : "rgba(255,255,255,0.05)", fontFamily: "Cinzel, serif", fontSize: 13, letterSpacing: "0.2em", color: title.trim() ? "#fff" : "rgba(148,163,184,0.3)", boxShadow: title.trim() ? "0 0 30px rgba(124,58,237,0.4)" : "none", transition: "all 0.3s" }}>
                SAVE MEMORY
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Memory Detail Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            style={{ position: "absolute", inset: 0, zIndex: 100, background: "rgba(5,8,24,0.85)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <motion.div initial={{ scale: 0.85, opacity: 0, y: 30 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0, y: 30 }}
              onClick={e => e.stopPropagation()}
              style={{ width: "100%", borderRadius: 28, background: selected.color, backdropFilter: "blur(30px)", border: "1px solid rgba(255,255,255,0.1)", boxShadow: `0 20px 60px ${selected.glowColor}`, padding: 28, position: "relative", overflow: "hidden" }}>
              {selected.imageUrl && <img src={selected.imageUrl} style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 16, marginBottom: 16 }} />}
              <button onClick={() => setSelected(null)} style={{ position: "absolute", top: 16, right: 16, background: "rgba(255,255,255,0.08)", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", color: "rgba(148,163,184,0.8)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
              {!selected.imageUrl && <div style={{ fontSize: 48, marginBottom: 16 }}>{selected.emoji}</div>}
              <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 22, color: "#e2e8f0", marginBottom: 8, filter: `drop-shadow(0 0 12px ${selected.glowColor})` }}>{selected.title}</h3>
              <p style={{ fontFamily: "Space Grotesk", fontSize: 13, color: "rgba(203,213,225,0.7)", lineHeight: 1.6, marginBottom: 16 }}>{selected.subtitle}</p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(148,163,184,0.5)" }}>{selected.date} · by {selected.createdBy}</span>
                {selected.createdBy === userName && (
                  <button onClick={() => deleteMemory(selected.id)} style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: 10, padding: "6px 12px", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(248,113,113,0.7)" }}>Delete</button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
