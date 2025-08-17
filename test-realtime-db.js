// Test direct de Realtime Database
import { realtimeDb } from './src/lib/firebase.js';
import { ref, set, get, onValue } from 'firebase/database';

console.log('🧪 Test de Realtime Database...');

async function testRealtimeDB() {
  try {
    console.log('📝 Test d\'écriture...');
    
    const testRef = ref(realtimeDb, 'test/realtime');
    await set(testRef, {
      message: 'Hello Realtime Database!',
      timestamp: Date.now(),
      status: 'active'
    });
    
    console.log('✅ Écriture réussie!');
    
    console.log('📖 Test de lecture...');
    const snapshot = await get(testRef);
    if (snapshot.exists()) {
      console.log('✅ Lecture réussie!');
      console.log('🔍 Données:', snapshot.val());
    }
    
    console.log('👂 Test d\'écoute en temps réel...');
    const unsubscribe = onValue(testRef, (snapshot) => {
      console.log('🔄 Mise à jour temps réel:', snapshot.val());
    });
    
    // Mise à jour après 2 secondes pour tester l'écoute
    setTimeout(async () => {
      console.log('🔄 Mise à jour des données...');
      await set(testRef, {
        message: 'Message mis à jour!',
        timestamp: Date.now(),
        status: 'updated',
        counter: Math.floor(Math.random() * 100)
      });
      
      setTimeout(() => {
        unsubscribe();
        console.log('✅ Test terminé!');
        process.exit(0);
      }, 1000);
    }, 2000);
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    
    if (error.code === 'PERMISSION_DENIED') {
      console.log('');
      console.log('🔧 Pour résoudre ce problème:');
      console.log('1. Allez sur: https://console.firebase.google.com/project/senschool-54ab6/database');
      console.log('2. Cliquez sur l\'onglet "Règles"');
      console.log('3. Remplacez les règles par:');
      console.log('{');
      console.log('  "rules": {');
      console.log('    ".read": true,');
      console.log('    ".write": true');
      console.log('  }');
      console.log('}');
      console.log('4. Cliquez sur "Publier"');
    }
    
    process.exit(1);
  }
}

testRealtimeDB();
