// =========================================
// DIAGNOSTIC À EXÉCUTER DANS LA CONSOLE DU NAVIGATEUR (F12)
// =========================================
// Copiez-collez ce code dans la console de votre navigateur sur votre site

console.log('🔍 DIAGNOSTIC UTILISATEUR CONNECTÉ - NAVIGATEUR');
console.log('================================================');

// Fonction de diagnostic complète
async function debugUserProfile() {
  try {
    // Vérification 1: Supabase client disponible
    if (typeof supabase === 'undefined') {
      console.error('❌ Variable "supabase" non trouvée');
      console.log('💡 Assurez-vous d\'être sur la page de votre application');
      return;
    }
    
    console.log('✅ Client Supabase détecté');
    
    // Vérification 2: Utilisateur actuellement connecté
    console.log('\n🔐 ÉTAPE 1: Vérification utilisateur connecté');
    console.log('---------------------------------------------');
    
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.error('❌ Erreur lors de getUser():', userError);
      return;
    }
    
    if (!user) {
      console.warn('⚠️ Aucun utilisateur connecté détecté');
      console.log('💡 Connectez-vous d\'abord avec Google OAuth');
      return;
    }
    
    console.log('✅ Utilisateur connecté:');
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Provider:', user.app_metadata?.provider || 'email');
    console.log('   Métadonnées complètes:', user.user_metadata);
    console.log('   Créé le:', user.created_at);
    
    // Vérification 3: Tentative de récupération directe du profil
    console.log('\n👤 ÉTAPE 2: Récupération directe du profil');
    console.log('------------------------------------------');
    
    const { data: directProfile, error: directError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id);
    
    console.log('📊 Réponse requête directe:');
    console.log('   Données:', directProfile);
    console.log('   Erreur:', directError);
    
    if (directError) {
      if (directError.code === '42501') {
        console.error('🔒 PROBLÈME: Permissions RLS insuffisantes');
        console.log('   Code erreur:', directError.code);
        console.log('   Message:', directError.message);
        console.log('   → Les politiques RLS bloquent l\'accès');
      } else {
        console.error('❌ Erreur inattendue:', directError);
      }
    } else if (directProfile && directProfile.length > 0) {
      console.log('✅ Profil trouvé par requête directe:');
      console.log('   Nom:', directProfile[0].full_name);
      console.log('   École:', directProfile[0].school_name);
      console.log('   Status:', directProfile[0].status);
    } else {
      console.warn('⚠️ Aucun profil trouvé par requête directe');
    }
    
    // Vérification 4: Test de la fonction RPC
    console.log('\n🔧 ÉTAPE 3: Test fonction RPC');
    console.log('-----------------------------');
    
    const { data: rpcProfile, error: rpcError } = await supabase
      .rpc('get_or_create_user_profile');
    
    console.log('📊 Réponse RPC:');
    console.log('   Données:', rpcProfile);
    console.log('   Erreur:', rpcError);
    
    if (rpcError) {
      if (rpcError.message.includes('does not exist')) {
        console.error('❌ PROBLÈME: Fonction RPC n\'existe pas');
        console.log('   → Migration non appliquée correctement');
      } else {
        console.error('❌ Erreur RPC:', rpcError);
      }
    } else if (rpcProfile) {
      console.log('✅ Profil obtenu via RPC:');
      console.log('   ID:', rpcProfile.id);
      console.log('   Nom:', rpcProfile.full_name);
      console.log('   École:', rpcProfile.school_name);
      console.log('   Créé:', rpcProfile.created_at);
    }
    
    // Vérification 5: Test de création manuelle
    if ((!directProfile || directProfile.length === 0) && (!rpcProfile)) {
      console.log('\n🏗️ ÉTAPE 4: Tentative de création manuelle');
      console.log('-------------------------------------------');
      
      const profileData = {
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.user_metadata?.name || 'Utilisateur',
        school_name: 'École (à configurer)',
        status: 'directeur',
        subscription_plan: 'test',
        subscription_status: 'trial',
        trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      const { data: createdProfile, error: createError } = await supabase
        .from('user_profiles')
        .insert([profileData])
        .select()
        .single();
      
      console.log('📊 Résultat création manuelle:');
      console.log('   Données:', createdProfile);
      console.log('   Erreur:', createError);
      
      if (createError) {
        if (createError.code === '23505') {
          console.warn('⚠️ Profil existe déjà (conflit unique)');
        } else if (createError.code === '42501') {
          console.error('🔒 PROBLÈME: Permissions insuffisantes pour INSERT');
        } else {
          console.error('❌ Erreur de création:', createError);
        }
      } else if (createdProfile) {
        console.log('✅ Profil créé manuellement avec succès !');
      }
    }
    
    // Vérification 6: Test du contexte d'authentification de l'app
    console.log('\n🎯 ÉTAPE 5: Vérification contexte application');
    console.log('--------------------------------------------');
    
    // Vérifier si le contexte React est accessible
    if (typeof window !== 'undefined' && window.React) {
      console.log('⚠️ Contexte React détecté - variables peuvent être dans le state');
    }
    
    // Essayer d'accéder aux variables globales de debug de l'app
    if (typeof window !== 'undefined') {
      const authState = window.localStorage.getItem('supabase.auth.token');
      if (authState) {
        console.log('✅ Token d\'authentification trouvé dans localStorage');
        try {
          const parsed = JSON.parse(authState);
          console.log('   Token expire à:', new Date(parsed.expires_at * 1000));
        } catch (e) {
          console.log('   Token format non parseable');
        }
      } else {
        console.warn('⚠️ Aucun token trouvé dans localStorage');
      }
      
      // Vérifier sessionStorage
      const keys = Object.keys(sessionStorage).filter(k => k.includes('supabase') || k.includes('auth'));
      if (keys.length > 0) {
        console.log('📦 Clés d\'authentification dans sessionStorage:', keys);
      }
    }
    
    // Résumé final
    console.log('\n📋 RÉSUMÉ DU DIAGNOSTIC');
    console.log('======================');
    
    const hasDirectProfile = directProfile && directProfile.length > 0;
    const hasRpcProfile = !!rpcProfile;
    const hasDirectError = !!directError;
    const hasRpcError = !!rpcError;
    
    if (!hasDirectProfile && !hasRpcProfile) {
      console.error('🔴 PROBLÈME: Aucun profil récupérable');
      console.log('');
      console.log('🔧 SOLUTIONS POSSIBLES:');
      if (hasDirectError && directError.code === '42501') {
        console.log('1. ❌ Problème de politiques RLS - réappliquer la migration');
      }
      if (hasRpcError && rpcError.message.includes('does not exist')) {
        console.log('2. ❌ Fonction RPC manquante - réappliquer la migration');
      }
      console.log('3. 🔄 Essayer de se déconnecter/reconnecter');
      console.log('4. 🗃️ Vérifier manuellement la table user_profiles dans Supabase Dashboard');
      
    } else if (hasDirectProfile || hasRpcProfile) {
      console.log('✅ Profil utilisateur accessible');
      console.log('');
      console.log('🔍 Si l\'interface affiche encore des problèmes:');
      console.log('1. Vérifiez que AuthContext.jsx utilise les bonnes fonctions');
      console.log('2. Regardez les logs dans l\'onglet Console pendant la connexion');
      console.log('3. Redémarrez l\'application (npm run dev)');
    }
    
    console.log('');
    console.log('🎉 Diagnostic terminé - copiez ces résultats si vous avez besoin d\'aide');
    
  } catch (error) {
    console.error('💥 Erreur during diagnostic:', error);
  }
}

// Exécuter automatiquement
debugUserProfile();
