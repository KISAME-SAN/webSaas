import { supabase } from '../lib/supabase';

// Vérifier si Supabase est configuré
const isSupabaseConfigured = () => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return url && key && url !== 'https://exemple.supabase.co' && !key.includes('exemple');
};

/**
 * Soumet un formulaire de contact dans Supabase via RPC
 * @param {Object} contactData - Les données du formulaire de contact
 * @returns {Promise<Object>} - Réponse de Supabase ou simulation
 */
export const submitContact = async (contactData) => {
  try {
    // Si Supabase n'est pas configuré, simuler un succès
    if (!isSupabaseConfigured()) {
      console.log('📧 Simulation d\'envoi de contact (Supabase non configuré):', contactData);
      // Simuler un délai réseau
      await new Promise(resolve => setTimeout(resolve, 1000));
      return { 
        success: true, 
        data: { 
          id: 'demo-' + Date.now(), 
          ...contactData,
          created_at: new Date().toISOString(),
          status: 'new'
        },
        isDemo: true
      };
    }

    // Utiliser la fonction RPC pour contourner les problèmes RLS
    const { data, error } = await supabase.rpc('submit_contact', {
      contact_name: contactData.name,
      contact_email: contactData.email,
      contact_school: contactData.school || null,
      contact_phone: contactData.phone || null,
      contact_message: contactData.message
    });

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (error) {
    console.error('Erreur lors de la soumission du contact:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Récupère la liste des contacts depuis Supabase
 * @returns {Promise<Array>} - Liste des contacts
 */
export const getContacts = async () => {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (error) {
    console.error('Erreur lors de la récupération des contacts:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Met à jour le statut d'un contact
 * @param {string} contactId - ID du contact
 * @param {string} status - Nouveau statut (new, en_cours, traité)
 * @returns {Promise<Object>} - Réponse de Supabase
 */
export const updateContactStatus = async (contactId, status) => {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .update({ status })
      .eq('id', contactId)
      .select();

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (error) {
    console.error('Erreur lors de la mise à jour du contact:', error);
    return { success: false, error: error.message };
  }
};
