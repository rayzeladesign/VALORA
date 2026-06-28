import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Plus } from "lucide-react";
import { CosmicBackground } from "./CosmicBackground";
import { db } from "../../lib/firebase";
import { collection, addDoc, onSnapshot, orderBy, query, deleteDoc, doc, serverTimestamp } from "firebase/firestore";

interface Milestone {
  id: string;
  x: number;
  y: number;
  date: string;
  label: string;
  detail: string;
  emoji: string;
  size: number;
  color: string;
  glowColor: string;
  createdBy: string;
}

const COLORS = [
  { color: "#c084fc", glowColor: "rgba(192,132,252,0.8)" },
  { color: "#60a5fa", glowColor: "rgba(96,165,250,0.7)" },
  { color: "#fcd34d", glowColor: "rgba(252,211,77,0.8)" },
  { color: "#34d399", glowColor: "rgba(52,211,153,0.7)" },
  { color: "#fb923c", glowColor: "rgba(251,146,60,0.7)" },
  { color: "#e05b8c", glowColor: "rgba(224,91,140,0.9)" },
  { color: "#a78bfa", glowColor: "rgba(167,139,250,0.7)" },
];

const EMOJIS = ["✦", "🌙", "◉", "💫", "◇", "🌅", "♥", "⭐", "🌠", "◈"];

interface Props { userName: string; }

export function ConstellationTimeline({ userName }: Props) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [selected, setSelected] = useState<Milestone | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  const lastOffset = useRef({ x: 0, y: 0 });
  const touchMoved = useRef(false);
  const touchStartPos = useRef({ x: 0, y: 0 });

  const [label, setLabel] = useState("");
  const [detail, setDetail] = useState("");
  const [emoji, setEmoji] = useState("✦");
  const [colorIdx, setColorIdx] = useState(0);
  const [date, setDate] = useState("");

  const W = 700;
  const H = 900;

  useEffect(() => {
    const q = query(collection(db, "milestones"), orderBy("createdAt", "asc"));
    return onSnapshot(q, snap => {
      setMilestones(snap.docs.map((d, i) => {
        const data = d.data();
        const angle = (i / Math.max(snap.docs.length, 1)) * Math.PI * 2;
        const r = 0.2 + (i % 3) * 0.12;
        return {
          id: d.id,
          x: data.x ?? (0.5 + Math.cos(angle) * r),
          y: data.y ?? (0.5 + Math.sin(angle) * r * 0.7),
          ...data,
        } as Milestone;
      }));
    });
  }, []);

  const addMilestone = async () => {
    if (!label.trim()) return;
    const c = COLORS[colorIdx];
    const count = milestones.length;
    const angle = (count / Math.max(count + 1, 6)) * Math.PI * 2;
    const r = 0.18 + (count % 3) * 0.13;
    await addDoc(collection(db, "milestones"), {
      label: label.trim(),
      detail: detail.trim(),
      emoji,
      color: c.color,
      glowColor: c.glowColor,
      size: count === 0 ? 12 : 7 + Math.floor(Math.random() * 4),
      date: date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      x: 0.5 + Math.cos(angle) * r,
      y: 0.45 + Math.sin(angle) * r * 0.7,
      createdBy: userName,
      createdAt: serverTimestamp(),
    });
    setLabel(""); setDetail(""); setEmoji("✦");
    setColorIdx(0); setDate("");
    setShowAdd(false);
  };

  const deleteMilestone = async (id: string) => {
    await deleteDoc(doc(db, "milestones", id));
    setSelected(null);
  };

  const getPos = (m: Milestone) => ({ x: m.x * W, y: m.y * H });
  const connections: [Milestone, Milestone][] = milestones.slice(0, -1).map((m, i) => [m, milestones[i + 1]]);

  const onMouseDown = (e: React.MouseEvent) => {
    isPanning.current = true;
    panStart.current = { x: e.clientX - lastOffset.current.x, y: e.clientY - lastOffset.current.y };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!isPanning.current) return;
    const nx = e.clientX - panStart.current.x;
    const ny = e.clientY - panStart.current.y;
    lastOffset.current = { x: nx, y: ny };
    setOffset({ x: nx, y: ny });
  };
  const onMouseUp = () => { isPanning.current = false; };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchMoved.current = false;
      touchStartPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      panStart.current = {
        x: e.touches[0].clientX - lastOffset.current.x,
        y: e.touches[0].clientY - lastOffset.current.y,
      };
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const dx = Math.abs(e.touches[0].clientX - touchStartPos.current.x);
      const dy = Math.abs(e.touches[0].clientY - touchStartPos.current.y);
      if (dx > 5 || dy > 5) touchMoved.current = true;
      const nx = e.touches[0].clientX - panStart.current.x;
      const ny = e.touches[0].clientY - panStart.current.y;
      lastOffset.current = { x: nx, y: ny };
      setOffset({ x: nx, y: ny });
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden"
      style={{ background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)" }}>
      <CosmicBackground />

      {/* Header */}
      <div style={{ position: "relative", zIndex: 10, padding: "16px 20px 14px", background: "rgba(5,8,24,0.55)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.05)", flexShrink: 0 }}>
        <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.2em", color: "rgba(168,184,208,0.5)" }}>OUR STORY</span>
        <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 24, color: "#e2e8f0", marginTop: 2 }}>Constellation Journey</h2>
        <p style={{ fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(148,163,184,0.4)", marginTop: 4 }}>
          {milestones.length === 0 ? "Add your first star ✦" : "Drag to explore · Tap a star to relive"}
        </p>
      </div>

      {/* Pannable area */}
      <div
        className="flex-1 overflow-hidden"
        style={{ position: "relative", zIndex: 5, cursor: isPanning.current ? "grabbing" : "grab", touchAction: "none" }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
      >
        {milestones.length === 0 ? (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", textAlign: "center", color: "rgba(148,163,184,0.3)", fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 18, pointerEvents: "none", gap: 8 }}>
            <span>Your constellation is empty ✦</span>
            <span style={{ fontSize: 13 }}>Tap + to add your first milestone</span>
          </div>
        ) : (
          <div style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
            transition: isPanning.current ? "none" : "transform 0.15s ease-out",
            willChange: "transform",
          }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible", userSelect: "none" }}>
              <defs>
                {milestones.map(m => (
                  <radialGradient key={`grad-${m.id}`} id={`grad-${m.id}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                    <stop offset="40%" stopColor={m.color} stopOpacity="0.9" />
                    <stop offset="100%" stopColor={m.color} stopOpacity="0.3" />
                  </radialGradient>
                ))}
                <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
                <filter id="strongGlow"><feGaussianBlur stdDeviation="6" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>

              {connections.map(([a, b], i) => {
                const pa = getPos(a); const pb = getPos(b);
                const isHl = hoveredId === a.id || hoveredId === b.id;
                return (
                  <motion.line key={i} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
                    stroke={isHl ? a.color : "rgba(148,163,184,0.15)"}
                    strokeWidth={isHl ? 1.5 : 0.8}
                    strokeDasharray={isHl ? undefined : "4 6"}
                    filter={isHl ? "url(#glow)" : undefined}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    transition={{ duration: 1, delay: i * 0.15 }} />
                );
              })}

              {milestones.map((m, i) => {
                const { x, y } = getPos(m);
                const isHovered = hoveredId === m.id;
                const isSelected = selected?.id === m.id;
                return (
                  <g key={m.id}
                    onClick={() => { if (!touchMoved.current) setSelected(m); }}
                    onMouseEnter={() => setHoveredId(m.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{ cursor: "pointer" }}>
                    <motion.circle cx={x} cy={y} r={m.size * 3}
                      fill={m.glowColor?.replace("0.8", "0.15").replace("0.7", "0.12").replace("0.9", "0.18")}
                      initial={{ r: 0, opacity: 0 }}
                      animate={{ r: isHovered || isSelected ? m.size * 4 : m.size * 3, opacity: isHovered || isSelected ? 0.8 : [0.3, 0.6, 0.3] }}
                      transition={isHovered ? { duration: 0.3 } : { duration: 3, repeat: Infinity, delay: i * 0.5 }} />
                    <motion.circle cx={x} cy={y} r={m.size * (isHovered || isSelected ? 1.3 : 1)}
                      fill={`url(#grad-${m.id})`}
                      filter={isHovered || isSelected ? "url(#strongGlow)" : "url(#glow)"}
                      initial={{ r: 0, opacity: 0 }}
                      animate={{ r: m.size * (isHovered || isSelected ? 1.3 : 1), opacity: 1 }}
                      transition={{ duration: 0.8, delay: i * 0.1 + 0.3 }} />
                    <text x={x} y={y + m.size + 14} textAnchor="middle"
                      style={{ fontFamily: "Space Grotesk, sans-serif", fontSize: 9, fill: m.color, letterSpacing: "0.08em", opacity: isHovered || isSelected ? 1 : 0.45, transition: "opacity 0.3s", pointerEvents: "none" }}>
                      {m.date}
                    </text>
                    {(isHovered || isSelected) && (
                      <text x={x} y={y - m.size - 10} textAnchor="middle"
                        style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 11, fill: "rgba(226,232,240,0.9)", pointerEvents: "none" }}>
                        {m.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* FAB — tepat di atas navbar */}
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
      background: "linear-gradient(135deg, rgba(192,132,252,0.9), rgba(107,33,168,0.9))",
      boxShadow: "0 0 24px rgba(192,132,252,0.5)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#fff",
    }}
  >
    <Plus size={22} />
  </motion.button>
</div>

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            style={{ position: "absolute", bottom: 72, left: 16, right: 16, zIndex: 100, borderRadius: 24, background: "rgba(10,15,46,0.95)", backdropFilter: "blur(30px)", border: `1px solid ${selected.color}44`, boxShadow: `0 -10px 60px ${selected.glowColor?.replace("0.8", "0.2")}`, padding: 20 }}>
            <button onClick={() => setSelected(null)}
              style={{ position: "absolute", top: 14, right: 14, background: "rgba(255,255,255,0.06)", border: "none", borderRadius: "50%", width: 28, height: 28, cursor: "pointer", color: "rgba(148,163,184,0.7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <X size={14} />
            </button>
            <div className="flex items-start gap-3">
              <span style={{ fontSize: 28 }}>{selected.emoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 9, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 4 }}>{selected.date} · by {selected.createdBy}</div>
                <h3 style={{ fontFamily: "Cinzel, serif", fontSize: 16, color: selected.color, filter: `drop-shadow(0 0 8px ${selected.glowColor})`, marginBottom: 8 }}>{selected.label}</h3>
                <p style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 14, color: "rgba(203,213,225,0.7)", lineHeight: 1.6, marginBottom: 12 }}>{selected.detail}</p>
                {selected.createdBy === userName && (
                  <button onClick={() => deleteMilestone(selected.id)}
                    style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: 10, padding: "6px 12px", cursor: "pointer", fontFamily: "Space Grotesk", fontSize: 11, color: "rgba(248,113,113,0.7)" }}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Milestone Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "absolute", inset: 0, zIndex: 100, background: "rgba(5,8,24,0.95)", backdropFilter: "blur(10px)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "16px 20px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 22, color: "#e2e8f0" }}>New Star</h3>
              <button onClick={() => setShowAdd(false)} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", color: "rgba(148,163,184,0.8)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto" style={{ padding: 20, scrollbarWidth: "none" }}>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 8 }}>STAR SYMBOL</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {EMOJIS.map(e => (
                    <button key={e} onClick={() => setEmoji(e)}
                      style={{ fontSize: 20, background: emoji === e ? "rgba(192,132,252,0.2)" : "rgba(255,255,255,0.04)", border: emoji === e ? "1px solid rgba(192,132,252,0.4)" : "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: "6px 10px", cursor: "pointer" }}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 6 }}>MILESTONE NAME</div>
                <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Our first hello..."
                  style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 16px", fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 16, color: "#e2e8f0", outline: "none" }} />
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 6 }}>THE STORY</div>
                <textarea value={detail} onChange={e => setDetail(e.target.value)} placeholder="What happened, how it felt..."
                  rows={3} style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 16px", fontFamily: "Space Grotesk", fontSize: 13, color: "#e2e8f0", outline: "none", resize: "none" }} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 6 }}>DATE (optional)</div>
                <input value={date} onChange={e => setDate(e.target.value)} placeholder="e.g. Mar 14"
                  style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 16px", fontFamily: "Space Grotesk", fontSize: 13, color: "#e2e8f0", outline: "none" }} />
              </div>
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.15em", color: "rgba(148,163,184,0.5)", marginBottom: 8 }}>STAR COLOR</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {COLORS.map((c, i) => (
                    <button key={i} onClick={() => setColorIdx(i)}
                      style={{ width: 32, height: 32, borderRadius: "50%", background: c.color, border: colorIdx === i ? "2px solid rgba(255,255,255,0.6)" : "2px solid transparent", cursor: "pointer", boxShadow: colorIdx === i ? `0 0 12px ${c.glowColor}` : "none" }} />
                  ))}
                </div>
              </div>
              <motion.button whileTap={{ scale: 0.97 }} onClick={addMilestone} disabled={!label.trim()}
                style={{ width: "100%", padding: "16px", borderRadius: 16, border: "none", cursor: label.trim() ? "pointer" : "not-allowed", background: label.trim() ? "linear-gradient(135deg, rgba(192,132,252,0.9), rgba(107,33,168,0.8))" : "rgba(255,255,255,0.05)", fontFamily: "Cinzel, serif", fontSize: 13, letterSpacing: "0.2em", color: label.trim() ? "#fff" : "rgba(148,163,184,0.3)", boxShadow: label.trim() ? "0 0 30px rgba(124,58,237,0.4)" : "none", transition: "all 0.3s" }}>
                ADD TO CONSTELLATION
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
