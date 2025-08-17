// Script de test pour vérifier la connexion à Supabase
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Charger les variables d'environnement
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('🔧 Test de connexion Supabase...');
console.log(`URL: ${supabaseUrl}`);
console.log(`Clé: ${supabaseKey ? supabaseKey.substring(0, 20) + '...' : 'Non définie'}`);

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  console.log('\n📡 Test de connexion à Supabase...');
  
  // Test 1: Connexion de base avec la table contacts
  console.log('\n📊 Test de la table contacts...');
  const { data: contactsData, error: contactsError } = await supabase
    .from('contacts')
    .select('*')
    .limit(1);
  
  const hasContacts = !contactsError || contactsError.code !== '42P01';
  console.log(`Table contacts: ${hasContacts ? '✅ Accessible' : '❌ Inexistante'}`);
  
  if (contactsError && contactsError.code === '42P01') {
    console.log('   📝 Créez la table avec: supabase/create_contacts_table.sql');
  }
  
  // Test 2: Table user_profiles
  console.log('\n👥 Test de la table user_profiles...');
  const { data: profilesData, error: profilesError } = await supabase
    .from('user_profiles')
    .select('*')
    .limit(1);
  
  const hasUserProfiles = !profilesError || profilesError.code !== '42P01';
  console.log(`Table user_profiles: ${hasUserProfiles ? '✅ Accessible' : '❌ Inexistante'}`);
  
  if (profilesError && profilesError.code === '42P01') {
    console.log('   📝 Créez la table avec: supabase/create_user_tables.sql');
  }
  
  // Test 3: Connexion générale
  if (!contactsError || !profilesError) {
    console.log('\n✅ Connexion Supabase réussie !');
    return true;
  } else {
    console.log('\n⚠️  Connexion établie mais tables manquantes');
    return true; // Connexion OK mais tables à créer
  }
}

// Test d'insertion (simulation)
async function testContactInsert() {
  try {
    console.log('\n📧 Test d\'insertion de contact...');
    
    const testContact = {
      name: 'Test User',
      email: 'test@example.com',
      school: 'École Test',
      phone: '+221 77 123 45 67',
      message: 'Ceci est un test de connexion.',
      status: 'new'
    };

    const { data, error } = await supabase
      .from('contacts')
      .insert([testContact])
      .select();

    if (error) {
      console.log('⚠️  Insertion test échouée:', error.message);
      if (error.code === '42P01') {
        console.log('💡 La table "contacts" n\'existe pas encore.');
      }
    } else {
      console.log('✅ Insertion test réussie !');
      console.log('📊 Contact créé:', data[0]);
      
      // Nettoyer le test
      await supabase
        .from('contacts')
        .delete()
        .eq('email', 'test@example.com');
      console.log('🧹 Données de test nettoyées');
    }
  } catch (error) {
    console.log('⚠️  Erreur lors du test d\'insertion:', error.message);
  }
}

// Exécuter les tests
async function runTests() {
  const connected = await testConnection();
  
  if (connected) {
    await testContactInsert();
  }
  
  console.log('\n🎯 Tests terminés !');
  console.log('\n📖 Pour continuer:');
  console.log('   1. Si les tables n\'existent pas, créez-les via le Dashboard Supabase');
  console.log('   2. Lancez votre application: npm run dev');
  console.log('   3. Testez le formulaire de contact sur http://localhost:5174');
}

runTests();
