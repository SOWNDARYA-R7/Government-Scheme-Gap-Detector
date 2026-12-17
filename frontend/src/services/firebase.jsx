
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyAgsTLk-BPIp-cmghINY_mb_ysKjlKmfUI",
  authDomain: "government-gap-detector.firebaseapp.com",
  projectId: "government-gap-detector",
  storageBucket: "government-gap-detector.firebasestorage.app",
  messagingSenderId: "148804273521",
  appId: "1:148804273521:web:4c8f1d5674af5b0c4ba2d0",
  measurementId: "G-GQ13H86V5S"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);