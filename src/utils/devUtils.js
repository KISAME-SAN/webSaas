/**
 * Utilitaires pour améliorer l'expérience de développement
 */

// Masquer les avertissements spécifiques en développement
export const suppressDevWarnings = () => {
  if (import.meta.env.DEV) {
    const originalWarn = console.warn;
    const originalError = console.error;
    
    console.warn = (...args) => {
      const message = args.join(' ');
      
      // Masquer les avertissements LockManager de Supabase
      if (message.includes('Navigator LockManager returned a null lock')) {
        return;
      }
      
      // Masquer les avertissements d'extensions Chrome
      if (message.includes('Could not establish connection')) {
        return;
      }
      
      // Laisser passer tous les autres avertissements
      originalWarn.apply(console, args);
    };

    console.error = (...args) => {
      const message = args.join(' ');
      
      // Masquer les erreurs d'extensions Chrome
      if (message.includes('Could not establish connection')) {
        return;
      }
      
      if (message.includes('Receiving end does not exist')) {
        return;
      }
      
      // Laisser passer toutes les autres erreurs
      originalError.apply(console, args);
    };
  }
};

// Fonction pour nettoyer la console périodiquement
export const clearConsolePeriodically = (intervalMinutes = 5) => {
  if (import.meta.env.DEV) {
    setInterval(() => {
      console.clear();
      console.log('🧹 Console nettoyée automatiquement');
    }, intervalMinutes * 60 * 1000);
  }
};
