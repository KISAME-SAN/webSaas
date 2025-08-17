// =========================================
// DIAGNOSTIC DÉTAILLÉ PROFIL UTILISATEUR
// =========================================
// Ce script aide à diagnostiquer les problèmes de récupération de données utilisateur

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Charger les variables d'environnement
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variables d\'environnement manquantes');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🔍 DIAGNOSTIC PROFIL UTILISATEUR');
console.log('================================\n');

// =========================================
// FONCTION 1: Lister tous les utilisateurs auth
// =========================================
async function listAuthUsers() {
  console.log('👥 ÉTAPE 1: Vérification des utilisateurs dans auth.users');
  console.log('--------------------------------------------------------');
  
  try {
    // Cette requête ne marchera que si on a les permissions admin
    // Sinon on aura une erreur, ce qui est normal
    const { data, error } = await supabase.auth.admin.listUsers();
    
    if (error) {
      console.log('⚠️ Impossible d\'accéder à la liste admin (normal avec clé anon)');
      console.log('   Erreur:', error.message);
      return false;
    }
    
    console.log('✅ Utilisateurs trouvés:', data.users.length);
    data.users.forEach((user, index) => {
      console.log(`   User ${index + 1}:`, {
        id: user.id,
        email: user.email,
        provider: user.app_metadata?.provider || 'email',
        created_at: user.created_at,
        metadata: user.user_metadata
      });
    });
    
    return true;
  } catch (error) {
    console.log('⚠️ Erreur lors de la récupération admin (normal avec clé anon)');
    return false;
  }
}

// =========================================
// FONCTION 2: Tester l'authentification courante
// =========================================
async function testCurrentAuth() {
  console.log('\n🔐 ÉTAPE 2: Test de l\'authentification courante');
  console.log('------------------------------------------------');
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.log('❌ Erreur auth.getUser():', error.message);
      return null;
    }
    
    if (!user) {
      console.log('⚠️ Aucun utilisateur connecté actuellement');
      console.log('   Conseil: Connectez-vous dans l\'interface web d\'abord');
      return null;
    }
    
    console.log('✅ Utilisateur connecté détecté:');
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Provider:', user.app_metadata?.provider || 'email');
    console.log('   Metadata:', JSON.stringify(user.user_metadata, null, 2));
    console.log('   Created:', user.created_at);
    
    return user;
  } catch (error) {
    console.log('❌ Exception lors du test auth:', error.message);
    return null;
  }
}

// =========================================
// FONCTION 3: Vérifier le profil dans user_profiles
// =========================================
async function checkUserProfile(userId) {
  console.log('\n👤 ÉTAPE 3: Vérification du profil dans user_profiles');
  console.log('----------------------------------------------------');
  
  if (!userId) {
    console.log('⚠️ Pas d\'ID utilisateur - étape ignorée');
    return null;
  }
  
  try {
    console.log('🔍 Recherche directe du profil pour ID:', userId);
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId);
    
    console.log('📊 Réponse requête:', { 
      hasData: !!data, 
      dataLength: data?.length || 0, 
      hasError: !!error,
      errorCode: error?.code,
      errorMessage: error?.message
    });
    
    if (error) {
      if (error.code === '42501') {
        console.log('🔒 PROBLÈME IDENTIFIÉ: Erreur de permissions RLS');
        console.log('   Code:', error.code);
        console.log('   Message:', error.message);
        console.log('   → Les politiques RLS bloquent l\'accès');
        return null;
      } else if (error.code === 'PGRST116') {
        console.log('📭 Aucun profil trouvé (table vide ou pas de correspondance)');
        return null;
      } else {
        console.log('❌ Erreur inattendue:', error);
        return null;
      }
    }
    
    if (!data || data.length === 0) {
      console.log('📭 Aucun profil trouvé pour cet utilisateur');
      return null;
    }
    
    const profile = data[0];
    console.log('✅ Profil trouvé:');
    console.log('   ID:', profile.id);
    console.log('   Email:', profile.email);
    console.log('   Nom:', profile.full_name);
    console.log('   École:', profile.school_name);
    console.log('   Status:', profile.status);
    console.log('   Plan:', profile.subscription_plan);
    console.log('   Créé:', profile.created_at);
    console.log('   MAJ:', profile.updated_at);
    
    return profile;
    
  } catch (error) {
    console.log('❌ Exception lors de la vérification du profil:', error.message);
    return null;
  }
}

// =========================================
// FONCTION 4: Tester la fonction RPC
// =========================================
async function testRPCFunction(userId) {
  console.log('\n🔧 ÉTAPE 4: Test de la fonction RPC get_or_create_user_profile');
  console.log('------------------------------------------------------------');
  
  if (!userId) {
    console.log('⚠️ Pas d\'utilisateur connecté - test RPC avec utilisateur anonyme');
  }
  
  try {
    console.log('🔧 Appel de get_or_create_user_profile()...');
    
    const { data, error } = await supabase.rpc('get_or_create_user_profile');
    
    console.log('📊 Réponse RPC:', { 
      hasData: !!data, 
      hasError: !!error,
      errorCode: error?.code,
      errorMessage: error?.message?.substring(0, 100) + '...'
    });
    
    if (error) {
      if (error.message.includes('Utilisateur non authentifié')) {
        console.log('⚠️ RPC bloquée: Utilisateur non authentifié (normal si pas connecté)');
        console.log('   → Connectez-vous d\'abord dans l\'interface web');
      } else if (error.message.includes('does not exist')) {
        console.log('❌ PROBLÈME: Fonction RPC n\'existe pas');
        console.log('   → La migration n\'a pas été correctement appliquée');
      } else {
        console.log('❌ Erreur RPC inattendue:', error.message);
      }
      return null;
    }
    
    if (data) {
      console.log('✅ Fonction RPC fonctionne - Profil obtenu:');
      console.log('   ID:', data.id);
      console.log('   Email:', data.email);
      console.log('   Nom:', data.full_name);
      console.log('   École:', data.school_name);
      return data;
    }
    
    console.log('⚠️ RPC retourne des données vides');
    return null;
    
  } catch (error) {
    console.log('❌ Exception lors du test RPC:', error.message);
    return null;
  }
}

// =========================================
// FONCTION 5: Tester l'insertion manuelle
// =========================================
async function testManualProfileCreation(user) {
  console.log('\n🏗️ ÉTAPE 5: Test de création manuelle de profil');
  console.log('-----------------------------------------------');
  
  if (!user) {
    console.log('⚠️ Pas d\'utilisateur - création manuelle impossible');
    return null;
  }
  
  try {
    const profileData = {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || 'Utilisateur Test',
      school_name: 'École (Test)',
      status: 'directeur',
      subscription_plan: 'test',
      subscription_status: 'trial',
      trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('🏗️ Tentative d\'insertion manuelle...');
    console.log('   Données:', {
      id: profileData.id,
      email: profileData.email,
      full_name: profileData.full_name,
      school_name: profileData.school_name
    });
    
    const { data, error } = await supabase
      .from('user_profiles')
      .insert([profileData])
      .select()
      .single();
    
    if (error) {
      if (error.code === '23505') {
        console.log('⚠️ Profil existe déjà (normal)');
        return 'exists';
      } else if (error.code === '42501') {
        console.log('🔒 PROBLÈME: Permissions insuffisantes pour l\'insertion');
        console.log('   → Problème avec les politiques RLS INSERT');
      } else {
        console.log('❌ Erreur d\'insertion:', error);
      }
      return null;
    }
    
    console.log('✅ Profil créé manuellement avec succès !');
    return data;
    
  } catch (error) {
    console.log('❌ Exception lors de la création manuelle:', error.message);
    return null;
  }
}

// =========================================
// FONCTION 6: Diagnostics des politiques
// =========================================
async function diagnosePolicies() {
  console.log('\n🛡️ ÉTAPE 6: Diagnostic des politiques RLS');
  console.log('------------------------------------------');
  
  try {
    console.log('🔍 Vérification des politiques sur user_profiles...');
    
    const { data, error } = await supabase
      .rpc('get_table_policies', { table_name: 'user_profiles' })
      .catch(() => ({ data: null, error: { message: 'Fonction non disponible' } }));
    
    if (error) {
      console.log('⚠️ Impossible de vérifier les politiques (fonction helper non disponible)');
    } else if (data) {
      console.log('📋 Politiques trouvées:', data);
    }
    
    // Test d'accès à la table sans filtre
    console.log('🧪 Test d\'accès sans filtre...');
    const { data: testData, error: testError } = await supabase
      .from('user_profiles')
      .select('id')
      .limit(1);
    
    if (testError) {
      console.log('🔒 Accès bloqué par RLS (normal si pas connecté)');
      console.log('   Code:', testError.code);
      console.log('   Message:', testError.message);
    } else {
      console.log('✅ Accès autorisé - RLS permet la lecture');
    }
    
  } catch (error) {
    console.log('❌ Exception lors du diagnostic des politiques:', error.message);
  }
}

// =========================================
// EXÉCUTION DU DIAGNOSTIC COMPLET
// =========================================
async function runFullDiagnosis() {
  console.log('🎯 Début du diagnostic complet...\n');
  
  // Étape 1: Utilisateurs
  await listAuthUsers();
  
  // Étape 2: Auth courante
  const currentUser = await testCurrentAuth();
  
  // Étape 3: Profil existant
  const existingProfile = await checkUserProfile(currentUser?.id);
  
  // Étape 4: Fonction RPC
  await testRPCFunction(currentUser?.id);
  
  // Étape 5: Création manuelle si pas de profil
  if (currentUser && !existingProfile) {
    await testManualProfileCreation(currentUser);
  }
  
  // Étape 6: Diagnostic des politiques
  await diagnosePolicies();
  
  // =========================================
  // RÉSUMÉ ET RECOMMANDATIONS
  // =========================================
  console.log('\n📋 RÉSUMÉ ET RECOMMANDATIONS');
  console.log('============================');
  
  if (!currentUser) {
    console.log('🔴 PROBLÈME PRINCIPAL: Aucun utilisateur connecté détecté');
    console.log('');
    console.log('📝 SOLUTION:');
    console.log('1. Démarrez l\'application: npm run dev');
    console.log('2. Allez sur http://localhost:5174');
    console.log('3. Connectez-vous avec Google OAuth');
    console.log('4. Relancez ce diagnostic');
    console.log('');
  } else if (!existingProfile) {
    console.log('🟡 PROBLÈME: Utilisateur connecté mais profil manquant');
    console.log('');
    console.log('📝 SOLUTIONS POSSIBLES:');
    console.log('1. Le profil devrait être créé automatiquement par le trigger');
    console.log('2. La fonction RPC devrait créer le profil à la demande');
    console.log('3. Vérifiez les logs de l\'application dans la console (F12)');
    console.log('');
  } else {
    console.log('🟢 Utilisateur et profil détectés correctement');
    console.log('');
    console.log('🔍 Si vous avez encore des problèmes:');
    console.log('1. Vérifiez les logs de la console navigateur (F12)');
    console.log('2. Vérifiez que AuthContext utilise bien les nouvelles fonctions');
    console.log('3. Redémarrez l\'application: npm run dev');
    console.log('');
  }
  
  console.log('📞 Pour plus d\'aide, consultez FIX_OAUTH_PROFILES_GUIDE.md');
  console.log('');
}

// Exécuter le diagnostic
runFullDiagnosis()
  .then(() => {
    console.log('🏁 Diagnostic terminé');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
