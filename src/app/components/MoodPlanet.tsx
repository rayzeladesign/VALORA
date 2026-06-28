import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CosmicBackground } from "./CosmicBackground";
import { db } from "../../lib/firebase";
import { doc, setDoc, onSnapshot } from "firebase/firestore";

interface Mood {
  id: string;
  label: string;
  emoji: string;
  color: string;
  glowColor: string;
  description: string;
  angle: number;
}

const MOODS: Mood[] = [
  { id: "love",    label: "Love",    emoji: "♥", color: "#e05b8c", glowColor: "rgba(224,91,140,0.6)",  description: "Warm, full, overflowing",        angle: 0   },
  { id: "wonder",  label: "Wonder",  emoji: "◈", color: "#00c8ff", glowColor: "rgba(0,200,255,0.6)",   description: "In awe of everything",           angle: 60  },
  { id: "longing", label: "Longing", emoji: "◇", color: "#4a80d4", glowColor: "rgba(74,128,212,0.6)",  description: "Reaching across the distance",   angle: 120 },
  { id: "joy",     label: "Joy",     emoji: "✦", color: "#fcd34d", glowColor: "rgba(252,211,77,0.6)",  description: "Light and luminous",             angle: 180 },
  { id: "mystery", label: "Mystery", emoji: "◉", color: "#9b4de8", glowColor: "rgba(155,77,232,0.6)",  description: "Deep and quietly curious",       angle: 240 },
  { id: "peace",   label: "Peace",   emoji: "◌", color: "#34d399", glowColor: "rgba(52,211,153,0.6)",  description: "Still as starlight",             angle: 300 },
];

// UKURAN DIKECILKAN AGAR FIT DALAM SATU LAYAR (TANPA SCROLL)
const ORB_SIZE = 36;       // Sebelumnya 40
const ORBIT_RADIUS = 82;   // Sebelumnya 100
const CONTAINER = 240;     // Sebelumnya 300
const CENTER = CONTAINER / 2;

const PARTNER_NAMES: Record<string, { name: string; emoji: string }> = {
  "Azela": { name: "Azura", emoji: "⭐" },
  "Azura": { name: "Azela", emoji: "🌙" },
};

interface Props { userName: string; }

export function MoodPlanet({ userName }: Props) {
  const [selected, setSelected] = useState<string>("wonder");
  const [partnerMood, setPartnerMood] = useState<string>("wonder");
  const [saved, setSaved] = useState(false);

  const partner = PARTNER_NAMES[userName] ?? { name: "Partner", emoji: "🌙" };
  const selectedMood = MOODS.find(m => m.id === selected)!;
  const partnerMoodData = MOODS.find(m => m.id === partnerMood)!;

  useEffect(() => {
    const myRef = doc(db, "moods", userName);
    const partnerRef = doc(db, "moods", partner.name);
    const unsubMy = onSnapshot(myRef, snap => {
      if (snap.exists()) setSelected(snap.data().mood ?? "wonder");
    });
    const unsubPartner = onSnapshot(partnerRef, snap => {
      if (snap.exists()) setPartnerMood(snap.data().mood ?? "wonder");
    });
    return () => { unsubMy(); unsubPartner(); };
  }, [userName, partner.name]);

  const shareMood = async () => {
    await setDoc(doc(db, "moods", userName), { mood: selected, updatedAt: new Date() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden"
      style={{ background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)" }}>
      <CosmicBackground />

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div style={{
          position: "absolute", top: "5%", left: "50%", transform: "translateX(-50%)",
          width: "140%", height: "50%",
          background: `radial-gradient(ellipse, ${selectedMood.glowColor.replace("0.6", "0.1")} 0%, transparent 60%)`,
          filter: "blur(50px)", transition: "background 1s ease",
        }} />
      </div>

      {/* Header */}
      <div style={{ position: "relative", zIndex: 10, padding: "14px 20px 12px", background: "rgba(5,8,24,0.5)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <span style={{ fontFamily: "Space Grotesk", fontSize: 9, letterSpacing: "0.2em", color: "rgba(168,184,208,0.5)" }}>
          YOUR COSMOS TODAY
        </span>
        <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 22, color: "#e2e8f0", marginTop: 2 }}>
          Mood Constellation
        </h2>
      </div>

      {/* Planet System — Jarak padding bawah dirapatkan */}
      <div className="flex-1 flex flex-col items-center justify-center" style={{ position: "relative", zIndex: 5, paddingBottom: 24 }}>

        {/* Container Orbit dikecilkan */}
        <div style={{
          position: "relative",
          width: CONTAINER,
          height: CONTAINER,
          flexShrink: 0,
        }}>
          {/* Orbit ring luar */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            style={{
              position: "absolute",
              width: ORBIT_RADIUS * 2 + ORB_SIZE,
              height: ORBIT_RADIUS * 2 + ORB_SIZE,
              top: CENTER - ORBIT_RADIUS - ORB_SIZE / 2,
              left: CENTER - ORBIT_RADIUS - ORB_SIZE / 2,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          />
          {/* Orbit ring dalam */}
          <div style={{
            position: "absolute",
            width: ORBIT_RADIUS * 2 - 16,
            height: ORBIT_RADIUS * 2 - 16,
            top: CENTER - ORBIT_RADIUS + 8,
            left: CENTER - ORBIT_RADIUS + 8,
            borderRadius: "50%",
            border: "1px dashed rgba(255,255,255,0.04)",
          }} />

          {/* Planet tengah — ukuran disesuaikan proposional */}
          <motion.div
            key={selected}
            initial={{ scale: 0.85 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            style={{
              position: "absolute",
              width: 72,
              height: 72,
              top: CENTER - 36,
              left: CENTER - 36,
              borderRadius: "50%",
              background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.25) 0%, ${selectedMood.color}cc 35%, ${selectedMood.color}66 70%, rgba(5,8,24,0.8) 100%)`,
              boxShadow: `0 0 35px ${selectedMood.glowColor}, 0 0 70px ${selectedMood.glowColor.replace("0.6", "0.3")}, inset -8px -8px 16px rgba(0,0,0,0.5)`,
              display: "flex", alignItems: "center", justify: "center",
            }}
          >
            <motion.span
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 3, repeat: Infinity }}
              style={{ fontSize: 24, filter: `drop-shadow(0 0 6px ${selectedMood.glowColor})` }}
            >
              {selectedMood.emoji}
            </motion.span>
          </motion.div>

          {/* Mood Orbs */}
          {MOODS.map(mood => {
            const rad = (mood.angle * Math.PI) / 180;
            const cx = CENTER + Math.cos(rad) * ORBIT_RADIUS;
            const cy = CENTER + Math.sin(rad) * ORBIT_RADIUS;
            const orbTop = cy - ORB_SIZE / 2;
            const orbLeft = cx - ORB_SIZE / 2;

            const isActive = mood.id === selected;
            const isPartner = mood.id === partnerMood;

            return (
              <motion.button
                key={mood.id}
                onClick={() => setSelected(mood.id)}
                whileTap={{ scale: 0.88 }}
                animate={{
                  boxShadow: isActive
                    ? `0 0 14px ${mood.glowColor}, 0 0 28px ${mood.glowColor.replace("0.6", "0.2")}`
                    : "none",
                }}
                transition={{ duration: 0.35 }}
                style={{
                  position: "absolute",
                  top: orbTop,
                  left: orbLeft,
                  width: ORB_SIZE,
                  height: ORB_SIZE,
                  borderRadius: "50%",
                  background: isActive
                    ? `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.3), ${mood.color}dd)`
                    : `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.08), ${mood.color}44)`,
                  border: isActive
                    ? `2px solid ${mood.color}`
                    : `1px solid ${mood.color}55`,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 14,
                  opacity: isActive ? 1 : 0.72,
                  zIndex: isActive ? 5 : 1,
                }}
              >
                {mood.emoji}
                {isPartner && (
                  <div style={{
                    position: "absolute", top: -2, right: -2,
                    width: 13, height: 13, borderRadius: "50%",
                    background: partnerMoodData.color,
                    border: "1.5px solid #050818",
                    boxShadow: `0 0 6px ${partnerMoodData.glowColor}`,
                    fontSize: 8,
                    display: "flex", alignItems: "center", justify: "center",
                    pointerEvents: "none",
                  }}>
                    {partner.emoji}
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Selected mood info — Spacing dikurangi */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            style={{ textAlign: "center", marginTop: 12 }}
          >
            <h3 style={{
              fontFamily: "Cinzel, serif", fontSize: 18,
              color: selectedMood.color,
              filter: `drop-shadow(0 0 10px ${selectedMood.glowColor})`,
              marginBottom: 2, letterSpacing: "0.1em",
            }}>
              {selectedMood.label}
            </h3>
            <p style={{
              fontFamily: "Cormorant Garamond, serif", fontStyle: "italic",
              fontSize: 14, color: "rgba(203,213,225,0.6)",
            }}>
              {selectedMood.description}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Partner mood — Lebih rapat */}
        {/* Partner mood — Lebih rapat */}
        <div style={{
          marginTop: 14, padding: "10px 16px", borderRadius: 14,
          background: "rgba(255,255,255,0.04)", backdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.07)",
          display: "flex", alignItems: "center", gap: 8,
          boxShadow: `0 0 15px ${partnerMoodData.glowColor.replace("0.6", "0.1")}`,
        }}>
          {/* LINGKARAN IKON PARTNER (PERBAIKAN TOTAL POSISI TITIK TENGAH MATI) */}
          <div style={{
            width: 24,
            height: 24,
            borderRadius: "50%",
            flexShrink: 0,
            background: `radial-gradient(circle, ${partnerMoodData.color}88, rgba(5,8,24,0.8))`,
            border: `1px solid ${partnerMoodData.color}66`,
            
            // Menggunakan Grid layout untuk mengunci posisi di tengah absolut
            display: "grid",
            placeItems: "center",
            
            fontSize: 12,
            lineHeight: 1,
            textAlign: "center"
          }}>
            {/* Dibungkus span dengan block level agar tidak terpengaruh inline baseline */}
            <span style={{ display: "block", transform: "translateY(0.5px)" }}>
              {partner.emoji}
            </span>
          </div>
          
          <div>
            <div style={{ fontFamily: "Space Grotesk", fontSize: 9, color: "rgba(148,163,184,0.5)", letterSpacing: "0.1em", lineHeight: 1 }}>
              {partner.name.toUpperCase()} FEELS
            </div>
            <div style={{
              fontFamily: "Cormorant Garamond, serif", fontStyle: "italic",
              fontSize: 13, color: partnerMoodData.color,
              filter: `drop-shadow(0 0 5px ${partnerMoodData.glowColor})`,
              marginTop: 1
            }}>
              {partnerMoodData.label} — {partnerMoodData.description}
            </div>
          </div>
        </div>

        {/* Share button — Ukuran padding disesuaikan */}
        <motion.button
          whileTap={{ scale: 0.94 }}
          onClick={shareMood}
          style={{
            marginTop: 14, padding: "10px 24px", borderRadius: 30,
            border: `1px solid ${selectedMood.color}66`,
            background: saved ? `${selectedMood.color}44` : `${selectedMood.color}22`,
            cursor: "pointer", fontFamily: "Cinzel, serif", fontSize: 11,
            letterSpacing: "0.15em", color: selectedMood.color,
            boxShadow: `0 0 15px ${selectedMood.glowColor.replace("0.6", "0.15")}`,
            transition: "all 0.3s",
          }}
        >
          {saved ? "SHARED ✓" : `SHARE WITH ${partner.name.toUpperCase()}`}
        </motion.button>

        {/* Mood labels — Tepat di bawah button share dengan space pas */}
        <div style={{
          marginTop: 16,
          display: "flex", justifyContent: "center", gap: 8,
          flexWrap: "wrap", padding: "0 16px", width: "100%",
        }}>
          {MOODS.map(m => (
            <button
              key={m.id}
              onClick={() => setSelected(m.id)}
              style={{
                background: "none", border: "none", cursor: "pointer",
                fontFamily: "Space Grotesk", fontSize: 9, letterSpacing: "0.08em",
                color: m.id === selected ? m.color : "rgba(148,163,184,0.35)",
                transition: "color 0.3s",
                padding: "2px 4px"
              }}
            >
              {m.label.toUpperCase()}
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}
