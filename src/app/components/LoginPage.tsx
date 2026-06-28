import { useState } from "react";
import { motion } from "motion/react";
import { CosmicBackground } from "./CosmicBackground";

interface Props {
  onLogin: (name: string) => void;
}

const USERS = [
  { name: "Azela", emoji: "🌙" },
  { name: "Azura", emoji: "⭐" },
];

export function LoginPage({ onLogin }: Props) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleLogin = (name: string) => {
    setLoading(name);
    setTimeout(() => {
      setLoading(null);
      localStorage.setItem("valora_user", name);
      onLogin(name);
    }, 1200);
  };

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden px-6"
      style={{ background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)" }}
    >
      <CosmicBackground />

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div style={{
          position: "absolute", top: "-10%", left: "-30%", width: "130%", height: "70%",
          background: "radial-gradient(ellipse, rgba(107,33,168,0.2) 0%, transparent 60%)",
          filter: "blur(50px)",
        }} />
        <div style={{
          position: "absolute", bottom: "-15%", right: "-20%", width: "90%", height: "60%",
          background: "radial-gradient(ellipse, rgba(0,160,255,0.12) 0%, transparent 60%)",
          filter: "blur(60px)",
        }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex flex-col items-center mb-10"
      >
        <div className="relative flex items-center justify-center mb-6">
          <motion.div
            animate={{ boxShadow: ["0 0 20px rgba(124,58,237,0.4)", "0 0 40px rgba(124,58,237,0.7)", "0 0 20px rgba(124,58,237,0.4)"] }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{
              width: 52, height: 52, borderRadius: "50%",
              background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.2), rgba(107,33,168,0.8))",
              border: "1.5px solid rgba(192,132,252,0.5)",
              display: "flex", alignItems: "center", justifyContent: "center",
              marginRight: -12, zIndex: 1, fontSize: 20,
            }}
          >🌙</motion.div>
          <div style={{
            width: 30, height: 30, borderRadius: "50%",
            background: "linear-gradient(135deg, rgba(212,160,23,0.8), rgba(124,58,237,0.6))",
            border: "2px solid #050818",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 2, fontSize: 12,
          }}>✦</div>
          <motion.div
            animate={{ boxShadow: ["0 0 20px rgba(212,160,23,0.4)", "0 0 40px rgba(212,160,23,0.7)", "0 0 20px rgba(212,160,23,0.4)"] }}
            transition={{ duration: 3, repeat: Infinity, delay: 1.5 }}
            style={{
              width: 52, height: 52, borderRadius: "50%",
              background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.2), rgba(180,90,20,0.7))",
              border: "1.5px solid rgba(252,211,77,0.5)",
              display: "flex", alignItems: "center", justifyContent: "center",
              marginLeft: -12, fontSize: 20,
            }}
          >⭐</motion.div>
        </div>

        <h1 style={{
          fontFamily: "Cormorant Garamond, serif",
          fontStyle: "italic",
          fontSize: 32,
          color: "#ffffff",
          textAlign: "center",
          marginBottom: 6,
          filter: "drop-shadow(0 0 12px rgba(192,132,252,0.5))",
        }}>
          Valora
        </h1>
        <p style={{
          fontFamily: "Space Grotesk",
          fontSize: 12,
          letterSpacing: "0.15em",
          color: "rgba(148,163,184,0.7)",
        }}>
          WHO ARE YOU?
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        style={{ width: "100%", display: "flex", flexDirection: "column", gap: 16 }}
      >
        {USERS.map((user, i) => (
          <motion.button
            key={user.name}
            whileTap={{ scale: 0.97 }}
            onClick={() => handleLogin(user.name)}
            disabled={loading !== null}
            initial={{ opacity: 0, x: i === 0 ? -30 : 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.15 }}
            style={{
              width: "100%", padding: "20px 24px",
              borderRadius: 20,
              border: i === 0 ? "1px solid rgba(192,132,252,0.3)" : "1px solid rgba(252,211,77,0.3)",
              cursor: "pointer",
              background: i === 0 ? "rgba(107,33,168,0.2)" : "rgba(212,160,23,0.15)",
              backdropFilter: "blur(20px)",
              boxShadow: i === 0
                ? "0 0 30px rgba(124,58,237,0.2), inset 0 1px 0 rgba(255,255,255,0.06)"
                : "0 0 30px rgba(212,160,23,0.15), inset 0 1px 0 rgba(255,255,255,0.06)",
              display: "flex", alignItems: "center", gap: 16,
              transition: "all 0.3s",
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: "50%", fontSize: 24,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: i === 0 ? "rgba(107,33,168,0.4)" : "rgba(212,160,23,0.3)",
              border: i === 0 ? "1.5px solid rgba(192,132,252,0.4)" : "1.5px solid rgba(252,211,77,0.4)",
            }}>
              {loading === user.name ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  style={{ width: 20, height: 20, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%" }}
                />
              ) : user.emoji}
            </div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 22, color: "#fff", fontStyle: "italic" }}>
                {user.name}
              </div>
              <div style={{ fontFamily: "Space Grotesk", fontSize: 11, letterSpacing: "0.1em", color: "rgba(148,163,184,0.6)", marginTop: 2 }}>
                {i === 0 ? "TAP TO ENTER YOUR UNIVERSE" : "TAP TO ENTER YOUR UNIVERSE"}
              </div>
            </div>
          </motion.button>
        ))}
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        style={{
          marginTop: 24,
          fontFamily: "Cormorant Garamond, serif",
          fontStyle: "italic",
          fontSize: 13,
          color: "rgba(148,163,184,0.5)",
          textAlign: "center",
        }}
      >
        This universe belongs to only two souls
      </motion.p>
    </div>
  );
}
