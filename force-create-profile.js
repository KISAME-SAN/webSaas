// =========================================
// SCRIPT D'URGENCE - CRÉATION FORCÉE DE PROFIL
// =========================================
// Utilisez ce script pour forcer la création d'un profil utilisateur
// si l'utilisateur est connecté mais n'a pas de profil

// À exécuter dans la console du navigateur (F12) quand vous êtes connecté
console.log('🆘 SCRIPT D\'URGENCE - CRÉATION FORCÉE DE PROFIL');
console.log('=================================================');

async function forceCreateProfile() {
  try {
    // Vérifier que Supabase est disponible
    if (typeof supabase === 'undefined') {
      console.error('❌ Supabase non disponible - assurez-vous d\'être sur votre site');
      return;
    }

    // Récupérer l'utilisateur actuel
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ Aucun utilisateur connecté:', userError);
      return;
    }

    console.log('👤 Utilisateur détecté:', user.email);

    // Essayer d'abord la fonction RPC
    console.log('\n🔧 Tentative 1: Fonction RPC get_or_create_user_profile');
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_or_create_user_profile');
      
      if (!rpcError && rpcData) {
        console.log('✅ Succès avec RPC! Profil:', rpcData);
        return rpcData;
      }
      
      console.log('⚠️ RPC échouée:', rpcError?.message);
    } catch (rpcEx) {
      console.log('⚠️ Exception RPC:', rpcEx.message);
    }

    // Tentative 2: Insertion directe
    console.log('\n🏗️ Tentative 2: Insertion directe');
    
    const profileData = {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || `Utilisateur ${user.email}`,
      school_name: 'École (à configurer)',
      status: 'directeur',
      subscription_plan: 'test',
      subscription_status: 'trial',
      trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      preferences: {}
    };

    console.log('📝 Données à insérer:', {
      id: profileData.id,
      email: profileData.email,
      full_name: profileData.full_name,
      school_name: profileData.school_name
    });

    const { data: insertData, error: insertError } = await supabase
      .from('user_profiles')
      .insert([profileData])
      .select()
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        console.log('⚠️ Profil existe déjà - essai de récupération...');
        
        // Tentative de récupération
        const { data: existingProfile, error: fetchError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (fetchError) {
          console.error('❌ Impossible de récupérer le profil existant:', fetchError);
          return null;
        }

        console.log('✅ Profil existant récupéré:', existingProfile);
        return existingProfile;
      } else {
        console.error('❌ Erreur d\'insertion:', insertError);
        return null;
      }
    }

    console.log('✅ Profil créé avec succès!', insertData);
    return insertData;

  } catch (error) {
    console.error('💥 Erreur fatale:', error);
    return null;
  }
}

// Fonction pour mettre à jour le contexte de l'application après création
async function updateAppContext(profile) {
  console.log('\n🔄 Mise à jour du contexte application...');
  
  // Essayer de déclencher un refresh du contexte
  if (typeof window !== 'undefined') {
    // Si vous avez une fonction globale de refresh
    if (window.refreshUserProfile) {
      window.refreshUserProfile();
      console.log('✅ Fonction de refresh appelée');
    } else {
      console.log('⚠️ Pas de fonction de refresh détectée');
      console.log('💡 Essayez de recharger la page ou de vous reconnecter');
    }
  }
}

// Fonction complète de récupération d'urgence
async function emergencyProfileRecovery() {
  console.log('🚨 DÉBUT DE LA RÉCUPÉRATION D\'URGENCE');
  console.log('=====================================\n');

  const profile = await forceCreateProfile();
  
  if (profile) {
    console.log('\n🎉 SUCCÈS! Profil disponible:');
    console.log('   ID:', profile.id);
    console.log('   Email:', profile.email);
    console.log('   Nom:', profile.full_name);
    console.log('   École:', profile.school_name);
    console.log('   Status:', profile.status);
    
    await updateAppContext(profile);
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Rechargez la page (F5)');
    console.log('2. Ou déconnectez-vous et reconnectez-vous');
    console.log('3. Le profil devrait maintenant être accessible');
    
  } else {
    console.log('\n❌ RÉCUPÉRATION ÉCHOUÉE');
    console.log('💡 ESSAYEZ:');
    console.log('1. Vous déconnecter complètement');
    console.log('2. Vider le cache du navigateur');
    console.log('3. Vous reconnecter');
    console.log('4. Contacter le support avec les logs ci-dessus');
  }
  
  console.log('\n🏁 Récupération d\'urgence terminée');
}

// Auto-exécution
emergencyProfileRecovery();
