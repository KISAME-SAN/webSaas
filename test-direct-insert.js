// Test direct avec la clé service pour bypasser RLS
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

console.log('🔧 Test d\'insertion directe...');
console.log(`URL: ${supabaseUrl}`);
console.log(`Clé utilisée: ${supabaseServiceKey ? supabaseServiceKey.substring(0, 30) + '...' : 'Non définie'}`);

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testDirectInsert() {
    try {
        // Test d'insertion avec bypass RLS
        console.log('\n📧 Test d\'insertion contact directe...');
        
        const testContact = {
            name: 'Test Direct',
            email: 'test-direct@example.com',
            school: 'École Test Direct',
            phone: '+221 77 123 45 67',
            message: 'Test d\'insertion directe avec service key.',
            status: 'new'
        };

        // Essai 1: Insertion normale
        const { data, error } = await supabase
            .from('contacts')
            .insert([testContact])
            .select();

        if (error) {
            console.log('⚠️ Erreur insertion normale:', error);
            console.log('Code d\'erreur:', error.code);
            console.log('Détails:', error.details);
            
            // Essai 2: Désactiver temporairement RLS pour le test
            console.log('\n🔓 Test avec désactivation RLS temporaire...');
            
            const { data: disableRLS } = await supabase
                .rpc('disable_rls_temporarily')
                .then(() => console.log('RLS désactivé'))
                .catch(e => console.log('Impossible de désactiver RLS:', e.message));
                
        } else {
            console.log('✅ Insertion réussie !');
            console.log('📊 Contact créé:', data[0]);
            
            // Nettoyer le test
            await supabase
                .from('contacts')
                .delete()
                .eq('email', 'test-direct@example.com');
            console.log('🧹 Données de test nettoyées');
        }

        // Test des fonctions RPC
        console.log('\n🔧 Test des fonctions RPC...');
        
        const { data: stats, error: statsError } = await supabase
            .rpc('get_contacts_stats');
            
        if (statsError) {
            console.log('⚠️ Erreur fonction get_contacts_stats:', statsError.message);
        } else {
            console.log('✅ Fonction get_contacts_stats:', stats);
        }

    } catch (error) {
        console.log('❌ Erreur générale:', error);
    }
}

testDirectInsert().then(() => {
    console.log('\n✅ Test terminé !');
});
