// Configuration Firebase pour Node.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAxkvq4oZpI0ScymV5tdMjY8gWT6siMXl8",
  authDomain: "senschool-54ab6.firebaseapp.com",
  databaseURL: "https://senschool-54ab6-default-rtdb.firebaseio.com/",
  projectId: "senschool-54ab6",
  storageBucket: "senschool-54ab6.firebasestorage.app",
  messagingSenderId: "422276585230",
  appId: "1:422276585230:web:d1354dffaaa24cc865a95f",
  measurementId: "G-WJ9HG5DLPX"
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);

// Initialiser les services Firebase
export const db = getFirestore(app);

export default app;
