import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SplashScreen } from "./components/SplashScreen";
import { LoginPage } from "./components/LoginPage";
import { ChatInterface } from "./components/ChatInterface";
import { SharedMemories } from "./components/SharedMemories";
import { MoodPlanet } from "./components/MoodPlanet";
import { ConstellationTimeline } from "./components/ConstellationTimeline";
import { BottomNav } from "./components/BottomNav";

type Screen = "splash" | "login" | "chat" | "memories" | "mood" | "constellation";
type MainScreen = "chat" | "memories" | "mood" | "constellation";

const MAIN_SCREENS: MainScreen[] = ["chat", "memories", "mood", "constellation"];

function MainApp({ userName }: { userName: string }) {
  const [activeScreen, setActiveScreen] = useState<MainScreen>("chat");

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            style={{ position: "absolute", inset: 0 }}
          >
            {activeScreen === "chat" && <ChatInterface userName={userName} />}
            {activeScreen === "memories" && <SharedMemories userName={userName} />}
            {activeScreen === "mood" && <MoodPlanet userName={userName} />}
            {activeScreen === "constellation" && <ConstellationTimeline userName={userName} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <BottomNav active={activeScreen} onNavigate={setActiveScreen} />
    </div>
  );
}

export default function App() {
  // Selalu mulai dari splash, regardless localStorage
  const [screen, setScreen] = useState<Screen>("splash");
  const [userName, setUserName] = useState("");

  const handleSplashComplete = () => {
    const savedUser = localStorage.getItem("valora_user");
    if (savedUser) {
      setUserName(savedUser);
      setScreen("chat");
      import("../lib/notifications").then(({ initNotifications }) => {
        initNotifications(savedUser);
      });
    } else {
      setScreen("login");
    }
  };

  const handleLogin = async (name: string) => {
    localStorage.setItem("valora_user", name);
    setUserName(name);
    setScreen("chat");
    const { initNotifications } = await import("../lib/notifications");
    initNotifications(name);
  };

  return (
    <div style={{
      width: "100%",
      height: "100%",
      background: "#000008",
      overflow: "hidden",
      position: "fixed",
      top: 0, left: 0, right: 0, bottom: 0,
    }}>
      <AnimatePresence mode="wait">
        {screen === "splash" && (
          <motion.div key="splash" style={{ position: "absolute", inset: 0 }}
            exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.6 }}>
            <SplashScreen onComplete={handleSplashComplete} />
          </motion.div>
        )}

        {screen === "login" && (
          <motion.div key="login" style={{ position: "absolute", inset: 0 }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
            <LoginPage onLogin={handleLogin} />
          </motion.div>
        )}

        {MAIN_SCREENS.includes(screen as MainScreen) && (
          <motion.div key="main" style={{ position: "absolute", inset: 0 }}
            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}>
            <MainApp userName={userName} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
