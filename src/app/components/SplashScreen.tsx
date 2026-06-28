import { useEffect } from "react";
import { motion } from "motion/react";
import { CosmicBackground } from "./CosmicBackground";

interface Props {
  onComplete: () => void;
}

const LETTERS = "VALORA".split("");

export function SplashScreen({ onComplete }: Props) {
  useEffect(() => {
    const t = setTimeout(onComplete, 3800);
    return () => clearTimeout(t);
  }, [onComplete]);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "linear-gradient(160deg, #050818 0%, #0a0f2e 40%, #1a0a3d 70%, #050818 100%)" }}
    >
      <CosmicBackground />

      {/* Aurora overlay */}
      <div className="absolute inset-0 pointer-events-none">
        <div style={{
          position: "absolute", top: "-30%", left: "-20%",
          width: "140%", height: "80%",
          background: "radial-gradient(ellipse, rgba(107,33,168,0.25) 0%, rgba(0,200,255,0.08) 50%, transparent 70%)",
          filter: "blur(60px)",
        }} />
        <div style={{
          position: "absolute", bottom: "-20%", right: "-20%",
          width: "100%", height: "70%",
          background: "radial-gradient(ellipse, rgba(212,160,23,0.1) 0%, rgba(180,60,220,0.15) 50%, transparent 70%)",
          filter: "blur(60px)",
        }} />
      </div>

      {/* Central logo ring system */}
      <div className="relative flex items-center justify-center mb-8">
        {/* Outer ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, rotate: 360 }}
          transition={{ duration: 2.5, ease: "easeOut", rotate: { duration: 20, repeat: Infinity, ease: "linear" } }}
          className="absolute"
          style={{
            width: 200, height: 200, borderRadius: "50%",
            border: "1px solid rgba(212,160,23,0.3)",
            boxShadow: "0 0 30px rgba(212,160,23,0.15), inset 0 0 30px rgba(212,160,23,0.05)",
          }}
        />
        {/* Mid ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, rotate: -360 }}
          transition={{ duration: 2.2, ease: "easeOut", rotate: { duration: 15, repeat: Infinity, ease: "linear" } }}
          className="absolute"
          style={{
            width: 150, height: 150, borderRadius: "50%",
            border: "1px solid rgba(124,58,237,0.5)",
            boxShadow: "0 0 20px rgba(124,58,237,0.2)",
          }}
        />
        {/* Inner ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
          className="absolute"
          style={{
            width: 100, height: 100, borderRadius: "50%",
            border: "1px solid rgba(200,220,255,0.3)",
          }}
        />

        {/* Orbit dot - gold */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          style={{ position: "absolute", width: 200, height: 200 }}
        >
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translate(-50%, -50%)",
            width: 8, height: 8, borderRadius: "50%",
            background: "#fcd34d",
            boxShadow: "0 0 12px rgba(252,211,77,0.9), 0 0 25px rgba(252,211,77,0.5)",
          }} />
        </motion.div>

        {/* Orbit dot - purple */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          style={{ position: "absolute", width: 150, height: 150 }}
        >
          <div style={{
            position: "absolute", bottom: 0, left: "50%", transform: "translate(-50%, 50%)",
            width: 6, height: 6, borderRadius: "50%",
            background: "#c084fc",
            boxShadow: "0 0 10px rgba(192,132,252,0.9), 0 0 20px rgba(192,132,252,0.5)",
          }} />
        </motion.div>

        {/* Core emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.8, ease: "easeOut" }}
          style={{
            width: 70, height: 70, borderRadius: "50%",
            background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.15) 0%, rgba(107,33,168,0.6) 50%, rgba(5,8,24,0.9) 100%)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(212,160,23,0.5)",
            boxShadow: "0 0 30px rgba(107,33,168,0.6), 0 0 60px rgba(107,33,168,0.3), inset 0 0 20px rgba(212,160,23,0.1)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <span style={{
            fontSize: 24,
            background: "linear-gradient(135deg, #fcd34d 0%, #f0a020 50%, #ffffff 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontFamily: "Cinzel, serif",
          }}>✦</span>
        </motion.div>
      </div>

      {/* App name */}
      <div className="flex gap-1 mb-3">
        {LETTERS.map((l, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: 1.2 + i * 0.08, ease: "easeOut" }}
            style={{
              fontFamily: "Cinzel, serif",
              fontSize: 32,
              letterSpacing: "0.3em",
              background: "linear-gradient(135deg, #fcd34d 0%, #e2c97e 40%, #ffffff 70%, #c084fc 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: "drop-shadow(0 0 12px rgba(212,160,23,0.6))",
            }}
          >
            {l}
          </motion.span>
        ))}
      </div>

      {/* Tagline */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 2.0 }}
        style={{
          fontFamily: "Cormorant Garamond, serif",
          fontStyle: "italic",
          fontSize: 15,
          color: "rgba(200, 180, 255, 0.8)",
          letterSpacing: "0.15em",
        }}
      >
        welcome to our universe
      </motion.p>

      {/* Loading bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4 }}
        className="absolute bottom-16 flex flex-col items-center gap-3"
      >
        <div style={{ width: 120, height: 1, background: "rgba(255,255,255,0.1)", borderRadius: 4 }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: 120 }}
            transition={{ duration: 1.2, delay: 2.4, ease: "easeInOut" }}
            style={{ height: "100%", background: "linear-gradient(90deg, #7b2ff7, #fcd34d)", borderRadius: 4 }}
          />
        </div>
        <span style={{ fontFamily: "Space Grotesk", fontSize: 10, letterSpacing: "0.3em", color: "rgba(148,163,184,0.6)" }}>
          INITIALIZING
        </span>
      </motion.div>
    </div>
  );
}
