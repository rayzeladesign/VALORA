import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./styles/index.css";

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/firebase-messaging-sw.js');
  });
}

createRoot(document.getElementById("root")!).render(<App />);
