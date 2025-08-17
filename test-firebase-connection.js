// Test simple de connexion Firebase
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, get } from 'firebase/database';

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

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

async function testConnection() {
  console.log('🔥 Test de connexion Firebase...');
  
  try {
    // Tester l'écriture
    console.log('📝 Test d\'écriture...');
    const testRef = ref(database, 'test/connection');
    await set(testRef, {
      message: 'Hello Firebase!',
      timestamp: Date.now(),
      status: 'connected'
    });
    console.log('✅ Écriture réussie!');
    
    // Tester la lecture
    console.log('📖 Test de lecture...');
    const snapshot = await get(testRef);
    if (snapshot.exists()) {
      console.log('✅ Lecture réussie!');
      console.log('Données:', snapshot.val());
    } else {
      console.log('❌ Aucune donnée trouvée');
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

testConnection();
