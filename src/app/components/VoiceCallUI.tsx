import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Phone, PhoneOff, Mic, MicOff } from "lucide-react";

interface Props {
  state: "calling" | "incoming" | "connected";
  partnerName: string;
  partnerEmoji: string;
  onAnswer?: () => void;
  onReject?: () => void;
  onHangup: () => void;
  onToggleMute: () => boolean;
}

export function VoiceCallUI({ state, partnerName, partnerEmoji, onAnswer, onReject, onHangup, onToggleMute }: Props) {
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Ringtone untuk incoming call
  useEffect(() => {
    if (state === "incoming") {
      // Buat ringtone sederhana pakai Web Audio API
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      let stopped = false;

      const playRing = () => {
        if (stopped) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 520;
        osc.type = "sine";
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
        if (!stopped) setTimeout(playRing, 1500);
      };
      playRing();

      return () => {
        stopped = true;
        ctx.close();
      };
    }
  }, [state]);

  // Timer saat connected
  useEffect(() => {
    if (state === "connected") {
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      setSeconds(0);
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [state]);

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const handleMute = () => {
    const isMuted = onToggleMute();
    setMuted(isMuted);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 500,
        background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0,
      }}
    >
      {/* Stars background */}
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
        {Array.from({ length: 40 }).map((_, i) => (
          <motion.div key={i}
            animate={{ opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 2 + Math.random() * 3, repeat: Infinity, delay: Math.random() * 3 }}
            style={{ position: "absolute", width: Math.random() * 2 + 1, height: Math.random() * 2 + 1, borderRadius: "50%", background: "#fff", top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%` }}
          />
        ))}
      </div>

      {/* Avatar */}
      <div style={{ position: "relative", marginBottom: 28 }}>
        {/* Pulse rings */}
        {(state === "calling" || state === "incoming") && [1, 2, 3].map(i => (
          <motion.div key={i}
            animate={{ scale: [1, 1.8 + i * 0.3], opacity: [0.4, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
            style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(192,132,252,0.5)" }}
          />
        ))}
        <motion.div
          animate={state === "connected" ? { boxShadow: ["0 0 20px rgba(52,211,153,0.4)", "0 0 40px rgba(52,211,153,0.7)", "0 0 20px rgba(52,211,153,0.4)"] } : { boxShadow: ["0 0 20px rgba(192,132,252,0.4)", "0 0 40px rgba(192,132,252,0.7)", "0 0 20px rgba(192,132,252,0.4)"] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{ width: 100, height: 100, borderRadius: "50%", background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.2), rgba(107,33,168,0.8))", border: `2px solid ${state === "connected" ? "rgba(52,211,153,0.6)" : "rgba(192,132,252,0.5)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44 }}
        >
          {partnerEmoji}
        </motion.div>
      </div>

      {/* Name */}
      <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: 30, color: "#e2e8f0", marginBottom: 8, filter: "drop-shadow(0 0 12px rgba(192,132,252,0.5))" }}>
        {partnerName}
      </h2>

      {/* Status */}
      <motion.p
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{ fontFamily: "Space Grotesk", fontSize: 12, letterSpacing: "0.2em", color: state === "connected" ? "rgba(52,211,153,0.8)" : "rgba(192,132,252,0.6)", marginBottom: 60 }}
      >
        {state === "calling" && "CALLING…"}
        {state === "incoming" && "INCOMING CALL"}
        {state === "connected" && fmt(seconds)}
      </motion.p>

      {/* Buttons */}
      <div style={{ display: "flex", gap: 28, alignItems: "center" }}>
        {/* Incoming: reject + answer */}
        {state === "incoming" && (
          <>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <motion.button whileTap={{ scale: 0.9 }} onClick={onReject}
                style={{ width: 68, height: 68, borderRadius: "50%", border: "none", cursor: "pointer", background: "linear-gradient(135deg, rgba(220,38,38,0.9), rgba(248,113,113,0.8))", boxShadow: "0 0 30px rgba(220,38,38,0.5)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                <PhoneOff size={26} />
              </motion.button>
              <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.12em", color: "rgba(248,113,113,0.7)" }}>DECLINE</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <motion.button whileTap={{ scale: 0.9 }} onClick={onAnswer}
                animate={{ boxShadow: ["0 0 20px rgba(52,211,153,0.4)", "0 0 40px rgba(52,211,153,0.7)", "0 0 20px rgba(52,211,153,0.4)"] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{ width: 68, height: 68, borderRadius: "50%", border: "none", cursor: "pointer", background: "linear-gradient(135deg, rgba(16,185,129,0.9), rgba(52,211,153,0.8))", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                <Phone size={26} />
              </motion.button>
              <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.12em", color: "rgba(52,211,153,0.7)" }}>ANSWER</span>
            </div>
          </>
        )}

        {/* Calling: mute + hangup */}
        {(state === "calling" || state === "connected") && (
          <>
            {state === "connected" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                <motion.button whileTap={{ scale: 0.9 }} onClick={handleMute}
                  style={{ width: 56, height: 56, borderRadius: "50%", border: `1px solid ${muted ? "rgba(248,113,113,0.5)" : "rgba(255,255,255,0.15)"}`, cursor: "pointer", background: muted ? "rgba(248,113,113,0.2)" : "rgba(255,255,255,0.08)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", color: muted ? "rgba(248,113,113,0.9)" : "rgba(226,232,240,0.8)" }}>
                  {muted ? <MicOff size={22} /> : <Mic size={22} />}
                </motion.button>
                <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.12em", color: "rgba(148,163,184,0.5)" }}>{muted ? "UNMUTE" : "MUTE"}</span>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <motion.button whileTap={{ scale: 0.9 }} onClick={onHangup}
                style={{ width: 68, height: 68, borderRadius: "50%", border: "none", cursor: "pointer", background: "linear-gradient(135deg, rgba(220,38,38,0.9), rgba(248,113,113,0.8))", boxShadow: "0 0 30px rgba(220,38,38,0.5)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                <PhoneOff size={26} />
              </motion.button>
              <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.12em", color: "rgba(248,113,113,0.7)" }}>
                {state === "calling" ? "CANCEL" : "END CALL"}
              </span>
            </div>
          </>
        )}
      </div>

    
    </motion.div>
  );
}
