import { ref, get, set, push, update, remove, onValue, off } from 'firebase/database';
import { realtimeDb } from '../lib/firebase.js';

/**
 * Service Firebase Realtime pour la gestion des notes
 * Structure de données:
 * /users/{userId}/periods/{periodId}
 * /users/{userId}/subjects/{subjectId}  
 * /users/{userId}/grades/{periodId}/{classId}/{subjectId}/{studentId}
 */

class GradesRealtimeService {
  constructor() {
    this.listeners = new Map(); // Pour gérer les listeners actifs
  }

  // ===============================
  // GESTION DES PÉRIODES
  // ===============================

  /**
   * Créer une nouvelle période
   */
  async createPeriod(userId, periodData) {
    try {
      console.log('📅 [GRADES] Création période pour userId:', userId);
      console.log('📅 [GRADES] Données période:', periodData);

      const periodsRef = ref(realtimeDb, `users/${userId}/periods`);
      const newPeriodRef = push(periodsRef);
      
      const completeData = {
        ...periodData,
        id: newPeriodRef.key,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        status: periodData.status || 'active',
        user_id: userId
      };

      await set(newPeriodRef, completeData);
      
      console.log('✅ [GRADES] Période créée avec ID:', newPeriodRef.key);
      return { success: true, data: completeData, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur création période:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Récupérer toutes les périodes d'un utilisateur
   */
  async getPeriods(userId) {
    try {
      console.log('📅 [GRADES] Récupération périodes pour userId:', userId);
      
      const periodsRef = ref(realtimeDb, `users/${userId}/periods`);
      const snapshot = await get(periodsRef);
      
      if (!snapshot.exists()) {
        console.log('📅 [GRADES] Aucune période trouvée');
        return { success: true, data: [], error: null };
      }

      const periodsData = snapshot.val();
      const periods = Object.values(periodsData).sort((a, b) => 
        new Date(b.created_at) - new Date(a.created_at)
      );
      
      console.log('✅ [GRADES] Périodes récupérées:', periods.length);
      return { success: true, data: periods, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur récupération périodes:', error);
      return { success: false, data: [], error: error.message };
    }
  }

  /**
   * Écouter les changements de périodes en temps réel
   */
  subscribeToPeriodsUpdates(userId, callback) {
    const periodsRef = ref(realtimeDb, `users/${userId}/periods`);
    const listenerId = `periods_${userId}`;
    
    console.log('🎧 [GRADES] Abonnement aux périodes pour userId:', userId);
    
    const unsubscribe = onValue(periodsRef, (snapshot) => {
      try {
        if (!snapshot.exists()) {
          callback([]);
          return;
        }

        const periodsData = snapshot.val();
        const periods = Object.values(periodsData).sort((a, b) => 
          new Date(b.created_at) - new Date(a.created_at)
        );
        
        console.log('🔄 [GRADES] Mise à jour périodes reçue:', periods.length);
        callback(periods);
      } catch (error) {
        console.error('❌ [GRADES] Erreur dans le callback périodes:', error);
        callback([]);
      }
    });

    // Stocker le listener pour nettoyage ultérieur
    this.listeners.set(listenerId, { ref: periodsRef, unsubscribe });
    
    return () => {
      console.log('🔌 [GRADES] Désabonnement périodes pour userId:', userId);
      unsubscribe();
      this.listeners.delete(listenerId);
    };
  }

  // ===============================
  // GESTION DES MATIÈRES
  // ===============================

  /**
   * Créer une nouvelle matière
   */
  async createSubject(userId, periodId, classId, subjectData) {
    try {
      console.log('📚 [GRADES] Création matière:', { userId, periodId, classId, subjectData });

      const subjectsRef = ref(realtimeDb, `users/${userId}/subjects/${periodId}_${classId}`);
      const newSubjectRef = push(subjectsRef);
      
      const completeData = {
        ...subjectData,
        id: newSubjectRef.key,
        period_id: periodId,
        class_id: classId,
        user_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        grades_entered: 0,
        student_count: 0,
        average_grade: 0,
        status: 'Pas commencé'
      };

      await set(newSubjectRef, completeData);
      
      console.log('✅ [GRADES] Matière créée avec ID:', newSubjectRef.key);
      return { success: true, data: completeData, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur création matière:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Récupérer les matières pour une période et classe spécifique
   */
  async getSubjects(userId, periodId, classId) {
    try {
      console.log('📚 [GRADES] Récupération matières:', { userId, periodId, classId });
      
      const subjectsRef = ref(realtimeDb, `users/${userId}/subjects/${periodId}_${classId}`);
      const snapshot = await get(subjectsRef);
      
      if (!snapshot.exists()) {
        console.log('📚 [GRADES] Aucune matière trouvée');
        return { success: true, data: [], error: null };
      }

      const subjectsData = snapshot.val();
      const subjects = Object.values(subjectsData).sort((a, b) => 
        a.name.localeCompare(b.name)
      );
      
      console.log('✅ [GRADES] Matières récupérées:', subjects.length);
      return { success: true, data: subjects, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur récupération matières:', error);
      return { success: false, data: [], error: error.message };
    }
  }

  /**
   * Écouter les changements de matières en temps réel
   */
  subscribeToSubjectsUpdates(userId, periodId, classId, callback) {
    const subjectsRef = ref(realtimeDb, `users/${userId}/subjects/${periodId}_${classId}`);
    const listenerId = `subjects_${userId}_${periodId}_${classId}`;
    
    console.log('🎧 [GRADES] Abonnement aux matières:', { userId, periodId, classId });
    
    const unsubscribe = onValue(subjectsRef, (snapshot) => {
      try {
        if (!snapshot.exists()) {
          callback([]);
          return;
        }

        const subjectsData = snapshot.val();
        const subjects = Object.values(subjectsData).sort((a, b) => 
          a.name.localeCompare(b.name)
        );
        
        console.log('🔄 [GRADES] Mise à jour matières reçue:', subjects.length);
        callback(subjects);
      } catch (error) {
        console.error('❌ [GRADES] Erreur dans le callback matières:', error);
        callback([]);
      }
    });

    this.listeners.set(listenerId, { ref: subjectsRef, unsubscribe });
    
    return () => {
      console.log('🔌 [GRADES] Désabonnement matières:', { userId, periodId, classId });
      unsubscribe();
      this.listeners.delete(listenerId);
    };
  }

  // ===============================
  // GESTION DES NOTES
  // ===============================

  /**
   * Sauvegarder les notes pour une matière
   */
  async saveGrades(userId, periodId, classId, subjectId, gradesData) {
    try {
      console.log('📝 [GRADES] Sauvegarde notes:', { userId, periodId, classId, subjectId });
      
      const gradesRef = ref(realtimeDb, `users/${userId}/grades/${periodId}/${classId}/${subjectId}`);
      
      const completeData = {
        ...gradesData,
        updated_at: new Date().toISOString(),
        period_id: periodId,
        class_id: classId,
        subject_id: subjectId,
        user_id: userId
      };

      await set(gradesRef, completeData);
      
      console.log('✅ [GRADES] Notes sauvegardées avec succès');
      return { success: true, data: completeData, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur sauvegarde notes:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Récupérer les notes pour une matière
   */
  async getGrades(userId, periodId, classId, subjectId) {
    try {
      console.log('📝 [GRADES] Récupération notes:', { userId, periodId, classId, subjectId });
      
      const gradesRef = ref(realtimeDb, `users/${userId}/grades/${periodId}/${classId}/${subjectId}`);
      const snapshot = await get(gradesRef);
      
      if (!snapshot.exists()) {
        console.log('📝 [GRADES] Aucune note trouvée');
        return { success: true, data: {}, error: null };
      }

      const gradesData = snapshot.val();
      console.log('✅ [GRADES] Notes récupérées');
      return { success: true, data: gradesData, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur récupération notes:', error);
      return { success: false, data: {}, error: error.message };
    }
  }

  /**
   * Écouter les changements de notes en temps réel
   */
  subscribeToGradesUpdates(userId, periodId, classId, subjectId, callback) {
    const gradesRef = ref(realtimeDb, `users/${userId}/grades/${periodId}/${classId}/${subjectId}`);
    const listenerId = `grades_${userId}_${periodId}_${classId}_${subjectId}`;
    
    console.log('🎧 [GRADES] Abonnement aux notes:', { userId, periodId, classId, subjectId });
    
    const unsubscribe = onValue(gradesRef, (snapshot) => {
      try {
        const gradesData = snapshot.exists() ? snapshot.val() : {};
        console.log('🔄 [GRADES] Mise à jour notes reçue');
        callback(gradesData);
      } catch (error) {
        console.error('❌ [GRADES] Erreur dans le callback notes:', error);
        callback({});
      }
    });

    this.listeners.set(listenerId, { ref: gradesRef, unsubscribe });
    
    return () => {
      console.log('🔌 [GRADES] Désabonnement notes:', { userId, periodId, classId, subjectId });
      unsubscribe();
      this.listeners.delete(listenerId);
    };
  }

  // ===============================
  // UTILITAIRES
  // ===============================

  /**
   * Nettoyer tous les listeners actifs
   */
  cleanup() {
    console.log('🧹 [GRADES] Nettoyage de tous les listeners:', this.listeners.size);
    
    for (const [listenerId, { unsubscribe }] of this.listeners) {
      try {
        unsubscribe();
        console.log(`🔌 [GRADES] Listener ${listenerId} nettoyé`);
      } catch (error) {
        console.error(`❌ [GRADES] Erreur nettoyage listener ${listenerId}:`, error);
      }
    }
    
    this.listeners.clear();
  }

  /**
   * Mettre à jour une période
   */
  async updatePeriod(userId, periodId, updateData) {
    try {
      const periodRef = ref(realtimeDb, `users/${userId}/periods/${periodId}`);
      const updates = {
        ...updateData,
        updated_at: new Date().toISOString()
      };
      
      await update(periodRef, updates);
      console.log('✅ [GRADES] Période mise à jour:', periodId);
      return { success: true, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur mise à jour période:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Supprimer une période
   */
  async deletePeriod(userId, periodId) {
    try {
      const periodRef = ref(realtimeDb, `users/${userId}/periods/${periodId}`);
      await remove(periodRef);
      console.log('✅ [GRADES] Période supprimée:', periodId);
      return { success: true, error: null };
    } catch (error) {
      console.error('❌ [GRADES] Erreur suppression période:', error);
      return { success: false, error: error.message };
    }
  }
}

// Export d'une instance unique (singleton)
export const gradesRealtimeService = new GradesRealtimeService();
export default gradesRealtimeService;
