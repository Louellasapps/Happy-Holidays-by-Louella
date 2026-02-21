// src/firebase.js
// ⚠️  REPLACE the values below with your own Firebase project config
// Get these from: https://console.firebase.google.com
// → Your project → Project Settings → Your apps → Firebase SDK snippet → Config

import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBrrmZOD-i2pVuxhVut_IsJM9LKJCOHUiE",
  authDomain: "louella-s-holiday-app.firebaseapp.com",
  projectId: "louella-s-holiday-app",
  storageBucket: "louella-s-holiday-app.firebasestorage.app",
  messagingSenderId: "214043881597",
  appId: "1:214043881597:web:31d25b4a0dd0f78c32c114",
  measurementId: "G-XD1ZJ59SST"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
