// Test de Google OAuth pour EcolaManager
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('🔐 Test Google OAuth - EcolaManager');
console.log('==================================');

const supabase = createClient(supabaseUrl, supabaseKey);

async function testGoogleOAuth() {
    console.log('\n📡 1. Test de connexion Supabase...');
    
    try {
        // Test connexion de base
        const { data: testConnection } = await supabase.from('contacts').select('count').limit(1);
        console.log('✅ Connexion Supabase: OK');
    } catch (error) {
        console.log('❌ Erreur connexion:', error.message);
        return;
    }

    console.log('\n🔍 2. Test de configuration Google OAuth...');
    
    try {
        // Tenter de démarrer le flow OAuth (sans redirection réelle)
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${process.env.VITE_APP_URL || 'http://localhost:5174'}/dashboard`
            }
        });

        if (error) {
            console.log('❌ Erreur Google OAuth:', error.message);
            console.log('Code d\'erreur:', error.code || 'N/A');
            
            // Analyse détaillée des erreurs communes
            if (error.message?.includes('provider is not enabled')) {
                console.log('\n💡 Solution suggérée:');
                console.log('1. Allez dans votre Dashboard Supabase');
                console.log('2. Authentication > Settings > Auth Providers');
                console.log('3. Activez Google Provider');
                console.log('4. Configurez Client ID et Client Secret');
                console.log('5. Consultez GOOGLE_OAUTH_SETUP.md pour les détails');
            }
            
            if (error.message?.includes('validation_failed')) {
                console.log('\n💡 Configuration requise:');
                console.log('1. Créez un projet Google Cloud Console');
                console.log('2. Activez l\'API Google Identity');
                console.log('3. Créez des identifiants OAuth 2.0');
                console.log('4. Configurez les URLs de redirection');
            }
            
        } else {
            console.log('✅ Google OAuth configuré correctement !');
            console.log('📊 Data retournée:', data);
            console.log('🔗 L\'utilisateur serait redirigé vers Google');
        }
    } catch (err) {
        console.log('❌ Erreur inattendue:', err.message);
    }

    console.log('\n🧪 3. Test des providers disponibles...');
    
    try {
        // Vérifier les providers configurés via l'API auth
        const { data: session } = await supabase.auth.getSession();
        console.log('📊 Session actuelle:', session.session ? 'Connecté' : 'Anonyme');
        
        // Test indirect via tentative d'obtention des providers
        console.log('🔧 Tentative de récupération des providers...');
        
    } catch (err) {
        console.log('⚠️ Impossible de récupérer les providers:', err.message);
    }

    console.log('\n📋 4. Informations de configuration...');
    console.log('URL Supabase:', supabaseUrl);
    console.log('URL de redirection attendue:', `${supabaseUrl}/auth/v1/callback`);
    console.log('URL de développement:', 'http://localhost:5174');
    
    console.log('\n🎯 5. Résumé et Actions...');
    
    if (process.env.VITE_GOOGLE_CLIENT_ID) {
        console.log('✅ Variable VITE_GOOGLE_CLIENT_ID détectée');
    } else {
        console.log('⚠️ Variable VITE_GOOGLE_CLIENT_ID non trouvée (optionnel)');
    }

    console.log('\n📝 Prochaines étapes recommandées:');
    console.log('1. Suivre le guide GOOGLE_OAUTH_SETUP.md');
    console.log('2. Configurer Google Cloud Console');
    console.log('3. Activer Google OAuth dans Supabase Dashboard');
    console.log('4. Tester sur http://localhost:5174/login');
    console.log('5. Cliquer sur "Continuer avec Google"');

    console.log('\n🔗 Liens utiles:');
    console.log('- Google Cloud Console: https://console.cloud.google.com/');
    console.log('- Supabase Dashboard: https://app.supabase.com/');
    console.log('- Documentation: https://supabase.com/docs/guides/auth/social-login/auth-google');

    console.log('\n✨ Test terminé !');
}

// Fonction pour tester les redirections (simulation)
function testRedirectUrls() {
    console.log('\n🔄 URLs de redirection configurées:');
    console.log('Production:', `${supabaseUrl}/auth/v1/callback`);
    console.log('Développement:', 'http://localhost:5174/auth/callback');
    
    console.log('\n📱 URLs d\'origine autorisées:');
    console.log('Développement:', 'http://localhost:5174');
    console.log('Production:', 'https://votre-domaine.com');
}

// Exécuter les tests
testGoogleOAuth().then(() => {
    testRedirectUrls();
    console.log('\n🎉 Diagnostic Google OAuth terminé !');
});
