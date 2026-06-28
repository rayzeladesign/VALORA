import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCFlabOpLm4B3UQrSORgZ41nAD_ZK1x1GE",
  authDomain: "valora-83151.firebaseapp.com",
  projectId: "valora-83151",
  storageBucket: "valora-83151.firebasestorage.app",
  messagingSenderId: "712465220638",
  appId: "1:712465220638:web:d732b6de30c4198afcda0f",
  databaseURL: "https://valora-83151-default-rtdb.asia-southeast1.firebasedatabase.app",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
