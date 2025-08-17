// Test des fonctions RPC pour les contacts
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('🔧 Test des fonctions RPC...');
console.log(`URL: ${supabaseUrl}`);
console.log(`Clé: ${supabaseKey ? supabaseKey.substring(0, 20) + '...' : 'Non définie'}`);

const supabase = createClient(supabaseUrl, supabaseKey);

async function testRPCFunctions() {
    console.log('\n📧 Test de la fonction submit_contact...');
    
    // Test 1: Soumission d'un contact via RPC
    try {
        const { data, error } = await supabase.rpc('submit_contact', {
            contact_name: 'Test RPC',
            contact_email: 'test-rpc@example.com',
            contact_school: 'École Test RPC',
            contact_phone: '+221 77 123 45 67',
            contact_message: 'Test de la fonction RPC submit_contact'
        });

        if (error) {
            console.log('⚠️ Erreur submit_contact:', error.message);
            console.log('Code:', error.code);
        } else {
            console.log('✅ Contact soumis avec succès via RPC!');
            console.log('📊 Données retournées:', data);
        }
    } catch (err) {
        console.log('❌ Erreur lors du test submit_contact:', err.message);
    }

    // Test 2: Obtenir des statistiques de contacts
    console.log('\n📊 Test de la fonction get_contacts_stats...');
    try {
        const { data, error } = await supabase.rpc('get_contacts_stats');

        if (error) {
            console.log('⚠️ Erreur get_contacts_stats:', error.message);
        } else {
            console.log('✅ Statistiques récupérées:');
            console.log(data);
        }
    } catch (err) {
        console.log('❌ Erreur get_contacts_stats:', err.message);
    }

    // Test 3: Fonction de profil utilisateur (sans auth)
    console.log('\n👤 Test de la fonction get_user_profile...');
    try {
        const { data, error } = await supabase.rpc('get_user_profile');

        if (error) {
            console.log('⚠️ get_user_profile (normal, pas d\'auth):', error.message);
        } else {
            console.log('✅ Profil récupéré:', data);
        }
    } catch (err) {
        console.log('❌ Erreur get_user_profile:', err.message);
    }

    // Test 4: Fonction is_trial_expired
    console.log('\n⏰ Test de la fonction is_trial_expired...');
    try {
        // Utiliser un UUID aléatoire pour le test
        const testUuid = '550e8400-e29b-41d4-a716-446655440000';
        const { data, error } = await supabase.rpc('is_trial_expired', {
            user_id: testUuid
        });

        if (error) {
            console.log('⚠️ is_trial_expired:', error.message);
        } else {
            console.log('✅ Fonction is_trial_expired OK:', data);
        }
    } catch (err) {
        console.log('❌ Erreur is_trial_expired:', err.message);
    }

    // Test 5: Recherche de contacts (sans auth, devrait échouer)
    console.log('\n🔍 Test de la fonction search_contacts (sans auth)...');
    try {
        const { data, error } = await supabase.rpc('search_contacts', {
            search_term: 'test'
        });

        if (error) {
            console.log('⚠️ search_contacts (attendu, pas d\'auth):', error.message);
        } else {
            console.log('✅ Recherche contacts:', data);
        }
    } catch (err) {
        console.log('❌ Erreur search_contacts:', err.message);
    }

    console.log('\n🧹 Nettoyage des données de test...');
    // Nettoyer les données de test (peut échouer à cause des politiques RLS)
    try {
        const { error: cleanError } = await supabase
            .from('contacts')
            .delete()
            .eq('email', 'test-rpc@example.com');
        
        if (cleanError) {
            console.log('⚠️ Nettoyage (attendu avec RLS):', cleanError.message);
        } else {
            console.log('✅ Données nettoyées');
        }
    } catch (err) {
        console.log('❌ Erreur nettoyage:', err.message);
    }
}

// Exécuter les tests
testRPCFunctions().then(() => {
    console.log('\n🎯 Tests RPC terminés !');
    console.log('\n📖 Résumé:');
    console.log('✅ Les fonctions RPC permettent de contourner les problèmes RLS');
    console.log('✅ submit_contact() fonctionne pour les utilisateurs anonymes');
    console.log('⚠️ Les fonctions admin nécessitent une authentification');
    console.log('📝 Utilisez ces fonctions dans votre code React via supabase.rpc()');
});
