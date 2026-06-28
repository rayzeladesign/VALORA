import type { ReactNode } from "react";
import { motion } from "motion/react";
import { MessageCircle, Image, Globe, GitFork } from "lucide-react";

type Screen = "chat" | "memories" | "mood" | "constellation";

interface Props {
  active: Screen;
  onNavigate: (screen: Screen) => void;
}

const ITEMS: { id: Screen; icon: ReactNode; label: string }[] = [
  { id: "chat", icon: <MessageCircle size={20} />, label: "Cosmos" },
  { id: "memories", icon: <Image size={20} />, label: "Moments" },
  { id: "mood", icon: <Globe size={20} />, label: "Mood" },
  { id: "constellation", icon: <GitFork size={20} />, label: "Journey" },
];

export function BottomNav({ active, onNavigate }: Props) {
  return (
    <div style={{
      flexShrink: 0,
      background: "rgba(5,8,24,0.94)",
      backdropFilter: "blur(24px)",
      borderTop: "1px solid rgba(255,255,255,0.06)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-around",
      height: 64,
      zIndex: 50,
    }}>
      {ITEMS.map(item => {
        const isActive = item.id === active;
        return (
          <motion.button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            whileTap={{ scale: 0.88 }}
            style={{
              background: "none", border: "none", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
              padding: "8px 16px", borderRadius: 16,
              position: "relative", flex: 1,
            }}
          >
            {isActive && (
              <motion.div layoutId="navGlow"
                style={{ position: "absolute", inset: 0, borderRadius: 16, background: "rgba(124,58,237,0.15)", border: "1px solid rgba(124,58,237,0.2)", boxShadow: "0 0 16px rgba(124,58,237,0.2)" }}
                transition={{ duration: 0.3 }} />
            )}
            <span style={{ color: isActive ? "#c084fc" : "rgba(148,163,184,0.4)", transition: "color 0.3s", filter: isActive ? "drop-shadow(0 0 6px rgba(192,132,252,0.7))" : "none", position: "relative" }}>
              {item.icon}
            </span>
            <span style={{ fontFamily: "Space Grotesk", fontSize: 9, letterSpacing: "0.12em", color: isActive ? "rgba(192,132,252,0.9)" : "rgba(148,163,184,0.35)", transition: "color 0.3s", position: "relative" }}>
              {item.label.toUpperCase()}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
