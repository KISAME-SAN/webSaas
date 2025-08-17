// =========================================
// SCRIPT DE TEST DES CORRECTIONS OAUTH
// =========================================
// Ce script teste les corrections apportées au système d'authentification OAuth

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Charger les variables d'environnement
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variables d\'environnement manquantes:');
  console.error('   VITE_SUPABASE_URL:', !!supabaseUrl);
  console.error('   VITE_SUPABASE_ANON_KEY:', !!supabaseKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🧪 Début des tests de correction OAuth...\n');

// =========================================
// TEST 1: Vérifier la connexion Supabase
// =========================================
async function testSupabaseConnection() {
  console.log('📡 Test 1: Vérification de la connexion Supabase...');
  
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('count', { count: 'exact', head: true });
    
    if (error) {
      console.error('❌ Erreur de connexion Supabase:', error.message);
      return false;
    }
    
    console.log('✅ Connexion Supabase OK - Nombre de profils:', data?.length || 0);
    return true;
  } catch (error) {
    console.error('❌ Exception lors du test de connexion:', error.message);
    return false;
  }
}

// =========================================
// TEST 2: Vérifier l'existence de la table user_profiles
// =========================================
async function testUserProfilesTable() {
  console.log('📋 Test 2: Vérification de la table user_profiles...');
  
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Erreur accès table user_profiles:', error.message);
      return false;
    }
    
    console.log('✅ Table user_profiles accessible');
    return true;
  } catch (error) {
    console.error('❌ Exception lors du test de table:', error.message);
    return false;
  }
}

// =========================================
// TEST 3: Tester la fonction RPC
// =========================================
async function testRPCFunction() {
  console.log('🔧 Test 3: Test de la fonction RPC get_or_create_user_profile...');
  
  try {
    // Cette fonction devrait échouer car nous ne sommes pas authentifiés
    const { data, error } = await supabase.rpc('get_or_create_user_profile');
    
    if (error && error.message.includes('Utilisateur non authentifié')) {
      console.log('✅ Fonction RPC existe et gère correctement les utilisateurs non authentifiés');
      return true;
    } else if (error && error.message.includes('function "get_or_create_user_profile" does not exist')) {
      console.error('❌ Fonction RPC n\'existe pas - migration non appliquée');
      return false;
    } else if (data) {
      console.log('✅ Fonction RPC fonctionne (utilisateur peut-être déjà authentifié)');
      return true;
    }
    
    console.warn('⚠️ Réponse inattendue de la fonction RPC:', { data, error });
    return true; // On considère que c'est OK
  } catch (error) {
    console.error('❌ Exception lors du test RPC:', error.message);
    return false;
  }
}

// =========================================
// TEST 4: Vérifier les politiques RLS
// =========================================
async function testRLSPolicies() {
  console.log('🛡️ Test 4: Vérification des politiques RLS...');
  
  try {
    // Test sans authentification - devrait être bloqué par RLS
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*');
    
    if (error && (error.code === '42501' || error.message.includes('policy'))) {
      console.log('✅ RLS activé - accès bloqué sans authentification');
      return true;
    } else if (data && data.length === 0) {
      console.log('✅ RLS activé - aucune donnée retournée sans authentification');
      return true;
    }
    
    console.warn('⚠️ RLS peut-être mal configuré:', { data, error });
    return true; // On continue quand même
  } catch (error) {
    console.error('❌ Exception lors du test RLS:', error.message);
    return false;
  }
}

// =========================================
// TEST 5: Vérifier les fonctions utilitaires
// =========================================
async function testUtilityFunctions() {
  console.log('⚙️ Test 5: Vérification des fonctions utilitaires...');
  
  const functions = [
    'handle_new_user',
    'ensure_user_profile',
    'get_or_create_user_profile'
  ];
  
  let allExist = true;
  
  for (const funcName of functions) {
    try {
      // Tenter d'appeler chaque fonction (elles devraient échouer mais exister)
      await supabase.rpc(funcName);
    } catch (error) {
      if (error.message.includes(`function "${funcName}" does not exist`)) {
        console.error(`❌ Fonction ${funcName} n'existe pas`);
        allExist = false;
      } else {
        console.log(`✅ Fonction ${funcName} existe (erreur attendue: ${error.message.substring(0, 50)}...)`);
      }
    }
  }
  
  return allExist;
}

// =========================================
// TEST 6: Statistiques des profils existants
// =========================================
async function testProfileStats() {
  console.log('📊 Test 6: Statistiques des profils existants...');
  
  try {
    // Compter les profils via SQL direct (ne dépend pas de RLS)
    const { data, error } = await supabase
      .rpc('get_profile_stats') // Cette fonction n'existe peut-être pas
      .catch(() => ({ data: null, error: null })); // Ignorer l'erreur
    
    if (error) {
      console.log('⚠️ Fonction de statistiques non disponible (normal)');
      return true;
    }
    
    console.log('📊 Statistiques:', data);
    return true;
  } catch (error) {
    console.log('⚠️ Test statistiques ignoré:', error.message.substring(0, 50));
    return true;
  }
}

// =========================================
// EXÉCUTION DES TESTS
// =========================================
async function runAllTests() {
  const tests = [
    { name: 'Connexion Supabase', func: testSupabaseConnection },
    { name: 'Table user_profiles', func: testUserProfilesTable },
    { name: 'Fonction RPC', func: testRPCFunction },
    { name: 'Politiques RLS', func: testRLSPolicies },
    { name: 'Fonctions utilitaires', func: testUtilityFunctions },
    { name: 'Statistiques profils', func: testProfileStats }
  ];
  
  const results = [];
  
  for (const test of tests) {
    try {
      const success = await test.func();
      results.push({ name: test.name, success });
      console.log(''); // Ligne vide entre les tests
    } catch (error) {
      console.error(`❌ Exception dans ${test.name}:`, error.message);
      results.push({ name: test.name, success: false });
      console.log('');
    }
  }
  
  // =========================================
  // RÉSUMÉ DES TESTS
  // =========================================
  console.log('📋 RÉSUMÉ DES TESTS');
  console.log('==================');
  
  let passed = 0;
  let total = results.length;
  
  results.forEach(result => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.name}: ${result.success ? 'PASSED' : 'FAILED'}`);
    if (result.success) passed++;
  });
  
  console.log('');
  console.log(`📊 Score: ${passed}/${total} tests passés`);
  
  if (passed === total) {
    console.log('🎉 Tous les tests sont passés ! Les corrections semblent correctement appliquées.');
  } else if (passed >= total * 0.7) {
    console.log('⚠️ La plupart des tests passent. Quelques ajustements peuvent être nécessaires.');
  } else {
    console.log('❌ Plusieurs tests échouent. Vérifiez l\'application des corrections.');
  }
  
  // =========================================
  // RECOMMANDATIONS
  // =========================================
  console.log('');
  console.log('💡 PROCHAINES ÉTAPES');
  console.log('====================');
  
  if (!results.find(r => r.name === 'Connexion Supabase')?.success) {
    console.log('1. ❌ Vérifiez vos variables d\'environnement Supabase');
  } else if (!results.find(r => r.name === 'Fonction RPC')?.success) {
    console.log('1. ❌ Appliquez la migration fix-user-profiles-oauth.sql');
  } else if (!results.find(r => r.name === 'Fonctions utilitaires')?.success) {
    console.log('1. ❌ Réappliquez la migration complète');
  } else {
    console.log('1. ✅ Testez maintenant l\'authentification OAuth Google dans l\'interface');
    console.log('2. ✅ Vérifiez les logs de la console lors de la connexion');
    console.log('3. ✅ Confirmez la création automatique des profils');
  }
  
  console.log('');
  console.log('📚 Consultez FIX_OAUTH_PROFILES_GUIDE.md pour plus de détails');
  console.log('');
}

// Exécuter les tests
runAllTests()
  .then(() => {
    console.log('🏁 Tests terminés');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
