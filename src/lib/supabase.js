// Fichier de compatibilité - redirection vers Firebase
export * from './firebase';

// Pour la compatibilité avec l'ancien code Supabase
export const supabase = {
  // Fausses méthodes pour éviter les erreurs
  from: () => ({
    select: () => ({ eq: () => Promise.resolve({ data: [], error: null }) }),
    insert: () => Promise.resolve({ data: null, error: null }),
    update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
    delete: () => ({ eq: () => Promise.resolve({ data: null, error: null }) })
  }),
  auth: {
    getUser: () => Promise.resolve({ data: { user: null }, error: null }),
    signUp: () => Promise.resolve({ data: null, error: 'Use Firebase Auth instead' }),
    signInWithPassword: () => Promise.resolve({ data: null, error: 'Use Firebase Auth instead' }),
    signOut: () => Promise.resolve({ error: null })
  },
  rpc: () => Promise.resolve({ data: null, error: null })
};
