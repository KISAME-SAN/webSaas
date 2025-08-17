// Script de test pour le service temps réel
import { classesRealtimeService } from './src/services/classesRealtimeService.js';
import { classesService } from './src/lib/firestore.js';
import './src/lib/firebase.js';

// Fonction de test
async function testRealtimeService() {
  console.log('🧪 [TEST] Début des tests du service temps réel');
  
  const testUserId = 'test-user-123';
  const testClassData = {
    name: 'Test Class',
    level: 'CE1',
    school_year: '2024-2025',
    max_students: 25,
    description: 'Classe de test'
  };

  try {
    // Test 1: Créer une classe directement avec le service Firestore
    console.log('\n📝 [TEST 1] Test du service Firestore direct');
    const firestoreResult = await classesService.create({
      ...testClassData,
      user_id: testUserId
    });
    console.log('🔍 [TEST 1] Résultat Firestore:', firestoreResult);
    
    // Test 2: Créer une classe avec le service temps réel
    console.log('\n⚡ [TEST 2] Test du service temps réel');
    const realtimeResult = await classesRealtimeService.createClass(testUserId, testClassData);
    console.log('🔍 [TEST 2] Résultat temps réel:', realtimeResult);
    
    if (realtimeResult.success) {
      console.log('✅ [TEST 2] Service temps réel fonctionne correctement');
    } else {
      console.error('❌ [TEST 2] Service temps réel a échoué:', realtimeResult.error);
    }
    
  } catch (error) {
    console.error('❌ [TEST] Erreur générale:', error);
  }
}

// Lancer le test
testRealtimeService();
