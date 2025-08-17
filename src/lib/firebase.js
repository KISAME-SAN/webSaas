// Configuration Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getAnalytics } from 'firebase/analytics';

// Configuration Firebase avec les variables d'environnement
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);

// Initialiser les services Firebase
export const auth = getAuth(app);
export const db = getFirestore(app); // Firestore pour les données complexes
export const realtimeDb = getDatabase(app); // Realtime Database pour les données rapides
export const googleProvider = new GoogleAuthProvider();

// Configuration pour le développement
if (import.meta.env.DEV) {
  // Activer la persistance hors ligne pour le développement
  import('firebase/firestore').then(({ enableNetwork, disableNetwork }) => {
    console.log('🔥 Firebase configuré pour le développement');
  }).catch(err => {
    console.warn('⚠️ Configuration Firebase dev échouée:', err);
  });
}

// Analytics (optionnel, seulement en production)
let analytics = null;
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  try {
    analytics = getAnalytics(app);
  } catch (error) {
    console.warn('Analytics not initialized:', error);
  }
}
export { analytics };

// Configuration du provider Google
googleProvider.setCustomParameters({
  prompt: 'consent'
});

export default app;
