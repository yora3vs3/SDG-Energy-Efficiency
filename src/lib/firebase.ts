import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Configuration imported from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyBmw7N4KJCFQB6Qy897Q_6AIgPlZCveR3c",
  authDomain: "gen-lang-client-0146664138.firebaseapp.com",
  projectId: "gen-lang-client-0146664138",
  storageBucket: "gen-lang-client-0146664138.firebasestorage.app",
  messagingSenderId: "622126930064",
  appId: "1:622126930064:web:1bc5749fd1147b88166015",
  databaseId: "ai-studio-householdenergye-040d9292-af03-4d8d-bc33-1f44d1f5237c"
};

const app = initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

// Initialize Firestore with the custom database ID provided
export const db = getFirestore(app, firebaseConfig.databaseId);

export default app;
