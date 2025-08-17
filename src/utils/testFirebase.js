// Outil de test de connexion Firebase
import { db } from '../lib/firebase';
import { collection, getDocs, connectFirestoreEmulator } from 'firebase/firestore';

export const testFirebaseConnection = async () => {
  console.log('🧪 [TEST] Début du test de connexion Firebase...');
  
  try {
    // Tester la connexion basique
    console.log('🔍 [TEST] Test de base de données Firestore...');
    
    // Essayer de lire une collection simple
    const testCollection = collection(db, 'test');
    const snapshot = await getDocs(testCollection);
    
    console.log('✅ [TEST] Connexion Firestore réussie!');
    console.log('📊 [TEST] Documents dans collection test:', snapshot.size);
    
    return {
      success: true,
      message: 'Connexion Firebase établie avec succès',
      details: {
        connected: true,
        documentsCount: snapshot.size
      }
    };
  } catch (error) {
    console.error('❌ [TEST] Échec du test de connexion:', error);
    
    return {
      success: false,
      message: 'Échec de la connexion Firebase',
      error: {
        code: error.code,
        message: error.message
      }
    };
  }
};

// Fonction pour diagnostiquer les problèmes de configuration
export const diagnoseFirebaseConfig = () => {
  console.log('🔧 [DIAGNOSTIC] Vérification de la configuration Firebase...');
  
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  
  console.log('📋 [DIAGNOSTIC] Configuration actuelle:', {
    hasApiKey: !!config.apiKey,
    hasAuthDomain: !!config.authDomain,
    hasProjectId: !!config.projectId,
    hasStorageBucket: !!config.storageBucket,
    hasMessagingSenderId: !!config.messagingSenderId,
    hasAppId: !!config.appId,
    projectId: config.projectId
  });
  
  // Vérifier si toutes les variables sont présentes
  const missingVars = [];
  Object.entries(config).forEach(([key, value]) => {
    if (!value) {
      missingVars.push(`VITE_FIREBASE_${key.replace(/([A-Z])/g, '_$1').toUpperCase()}`);
    }
  });
  
  if (missingVars.length > 0) {
    console.error('⚠️ [DIAGNOSTIC] Variables d\'environnement manquantes:', missingVars);
    return {
      valid: false,
      missingVars
    };
  }
  
  console.log('✅ [DIAGNOSTIC] Configuration complète');
  return {
    valid: true,
    config
  };
};
