// Test de récupération des classes depuis Firestore
import { classesService } from './firestore-node.js';

const userId = 'srIsQKuvTzT7uDfD84ntRhPuXf62'; // Votre user ID

console.log('🧪 Test de récupération des classes Firestore...');
console.log('👤 User ID:', userId);

async function testClassRetrieval() {
  try {
    console.log('\n📋 Récupération des classes...');
    
    const result = await classesService.getByUserId(userId);
    
    console.log('\n📊 Résultats:');
    console.log('  - Succès:', result.error === null);
    console.log('  - Erreur:', result.error);
    console.log('  - Nombre de classes:', result.data?.length || 0);
    
    if (result.data && result.data.length > 0) {
      console.log('\n🏫 Classes trouvées:');
      result.data.forEach((classe, index) => {
        console.log(`  ${index + 1}. ${classe.name} (${classe.level})`);
        console.log(`     ID: ${classe.id}`);
        console.log(`     Année: ${classe.school_year}`);
        console.log(`     Max étudiants: ${classe.max_students}`);
        console.log(`     Créé: ${classe.createdAt ? new Date(classe.createdAt.seconds * 1000).toLocaleString() : 'N/A'}`);
        console.log('');
      });
    } else {
      console.log('\n🔍 Aucune classe trouvée ou erreur:');
      if (result.error) {
        console.log('  Erreur:', result.error);
      } else {
        console.log('  Aucune classe dans la base de données pour cet utilisateur.');
      }
    }
    
    // Test de création d'une classe de test
    console.log('\n🏗️ Test de création d\'une classe...');
    const testClass = {
      name: 'Classe Test JS',
      level: 'Test',
      school_year: '2024-2025',
      max_students: 25,
      description: 'Classe créée par le script de test',
      user_id: userId
    };
    
    const createResult = await classesService.create(testClass);
    
    if (createResult.error) {
      console.log('❌ Erreur lors de la création:', createResult.error);
    } else {
      console.log('✅ Classe créée avec succès!');
      console.log('   ID:', createResult.data.id);
      console.log('   Nom:', createResult.data.name);
      
      // Re-test de récupération
      console.log('\n🔄 Nouvelle récupération après création...');
      const newResult = await classesService.getByUserId(userId);
      console.log('   Nombre total de classes maintenant:', newResult.data?.length || 0);
    }
    
  } catch (error) {
    console.error('❌ Erreur générale:', error);
  }
}

testClassRetrieval();
