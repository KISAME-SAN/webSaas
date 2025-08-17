import { useState, useEffect, useCallback } from 'react';
import { teachersRealtimeService } from '../services/teachersRealtimeService';

/**
 * Hook personnalisé pour gérer les professeurs en temps réel
 * @param {string} userId - ID de l'utilisateur pour filtrer les professeurs
 * @returns {object} - État et fonctions pour gérer les professeurs
 */
export const useRealtimeTeachers = (userId) => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRealtime, setIsRealtime] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Callback pour les mises à jour temps réel
  const handleRealtimeUpdate = useCallback((updatedTeachers) => {
    console.log('📡 [HOOK] Professeurs mis à jour en temps réel:', updatedTeachers.length);
    setTeachers(updatedTeachers);
    setLoading(false);
    setIsRealtime(true);
    setLastUpdate(new Date());
    setError(null);
  }, []);

  // Initialisation et subscription temps réel
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    console.log('🎣 [HOOK] Initialisation useRealtimeTeachers pour userId:', userId);
    
    let unsubscribe;

    const initializeRealtimeSubscription = async () => {
      try {
        setLoading(true);
        setError(null);

        // S'abonner aux changements temps réel
        unsubscribe = await teachersRealtimeService.subscribeToUserTeachers(
          userId,
          handleRealtimeUpdate
        );

        console.log('✅ [HOOK] Subscription temps réel professeurs activée');
      } catch (err) {
        console.error('❌ [HOOK] Erreur lors de l\'initialisation:', err);
        setError(err.message || 'Erreur lors de l\'initialisation du temps réel');
        setLoading(false);
      }
    };

    initializeRealtimeSubscription();

    // Cleanup
    return () => {
      console.log('🧹 [HOOK] Nettoyage subscription professeurs pour userId:', userId);
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [userId, handleRealtimeUpdate]);

  // Fonctions CRUD avec mise à jour temps réel
  const createTeacher = useCallback(async (teacherData) => {
    console.log('➕ [HOOK] Création professeur:', teacherData);
    
    const result = await teachersRealtimeService.createTeacher(userId, teacherData);
    
    if (result.success) {
      console.log('✅ [HOOK] Professeur créé avec succès:', result.data.id);
      // La mise à jour se fera automatiquement via le système temps réel
    } else {
      console.error('❌ [HOOK] Erreur création professeur:', result.error);
      setError(result.error);
    }
    
    return result;
  }, [userId]);

  const updateTeacher = useCallback(async (teacherId, updateData) => {
    console.log('✏️ [HOOK] Modification professeur:', teacherId, updateData);
    
    const result = await teachersRealtimeService.updateTeacher(userId, teacherId, updateData);
    
    if (result.success) {
      console.log('✅ [HOOK] Professeur modifié avec succès:', teacherId);
      // La mise à jour se fera automatiquement via le système temps réel
    } else {
      console.error('❌ [HOOK] Erreur modification professeur:', result.error);
      setError(result.error);
    }
    
    return result;
  }, [userId]);

  const deleteTeacher = useCallback(async (teacherId) => {
    console.log('🗑️ [HOOK] Suppression professeur:', teacherId);
    
    const result = await teachersRealtimeService.deleteTeacher(userId, teacherId);
    
    if (result.success) {
      console.log('✅ [HOOK] Professeur supprimé avec succès:', teacherId);
      // La mise à jour se fera automatiquement via le système temps réel
    } else {
      console.error('❌ [HOOK] Erreur suppression professeur:', result.error);
      setError(result.error);
    }
    
    return result;
  }, [userId]);

  // Fonction de recherche avec filtres
  const searchTeachers = useCallback(async (filters = {}) => {
    console.log('🔍 [HOOK] Recherche professeurs avec filtres:', filters);
    
    const result = await teachersRealtimeService.searchTeachers(userId, filters);
    
    if (result.success) {
      return result.data;
    } else {
      console.error('❌ [HOOK] Erreur recherche professeurs:', result.error);
      setError(result.error);
      return [];
    }
  }, [userId]);

  // Fonction pour obtenir les statistiques
  const getTeacherStats = useCallback(async () => {
    const result = await teachersRealtimeService.getTeacherStats(userId);
    return result.success ? result.data : null;
  }, [userId]);

  // Fonction de rafraîchissement manuel
  const refresh = useCallback(async () => {
    if (!userId) return;
    
    console.log('🔄 [HOOK] Rafraîchissement manuel des professeurs');
    
    try {
      setLoading(true);
      // Forcer une resynchronisation
      await teachersRealtimeService.syncExistingTeachers(userId);
    } catch (err) {
      console.error('❌ [HOOK] Erreur lors du rafraîchissement:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Fonction pour vider l'erreur
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Statistiques calculées
  const stats = {
    total: teachers.length,
    active: teachers.filter(t => t.status === 'active').length,
    inactive: teachers.filter(t => t.status === 'inactive').length,
    byContractType: teachers.reduce((acc, teacher) => {
      const type = teacher.contract_type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {}),
    bySubject: teachers.reduce((acc, teacher) => {
      const subjects = teacher.subject_specialties;
      if (subjects) {
        // Si c'est une chaîne, on la divise par virgules
        const subjectsList = typeof subjects === 'string' 
          ? subjects.split(',').map(s => s.trim())
          : Array.isArray(subjects) ? subjects : [subjects];
          
        subjectsList.forEach(subject => {
          acc[subject] = (acc[subject] || 0) + 1;
        });
      }
      return acc;
    }, {})
  };

  return {
    // Données
    teachers,
    loading,
    error,
    isRealtime,
    lastUpdate,
    stats,
    
    // Actions CRUD
    createTeacher,
    updateTeacher,
    deleteTeacher,
    
    // Utilitaires
    searchTeachers,
    getTeacherStats,
    refresh,
    clearError,
    
    // Meta
    isEmpty: teachers.length === 0,
    hasError: !!error,
    isConnected: isRealtime && !loading && !error
  };
};

export default useRealtimeTeachers;
