// Service hybride pour les enseignants - Firestore pour persistance + Realtime Database pour synchronisation
import { realtimeDb } from '../lib/firebase';
import { ref, set, remove, onValue, off, push } from 'firebase/database';
import { teachersService } from '../lib/firestore';

class TeachersRealtimeService {
  constructor() {
    this.listeners = new Map(); // Stockage des listeners actifs
  }

  /**
   * Créer un enseignant avec synchronisation temps réel
   */
  async createTeacher(userId, teacherData) {
    try {
      console.log('👨‍🏫 [REALTIME] Création enseignant avec sync temps réel:', { userId, teacherData });
      
      // S'assurer que user_id est défini
      const dataToCreate = {
        ...teacherData,
        user_id: userId,
        status: teacherData.status || 'active',
        hire_date: teacherData.hire_date || new Date().toISOString()
      };
      
      // 1. Créer dans Firestore pour persistance
      const { data, error } = await teachersService.create(dataToCreate);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore:', error);
        throw new Error(error);
      }
      
      if (!data) {
        console.error('❌ [REALTIME] Aucune donnée retournée par Firestore');
        throw new Error('Aucune donnée retournée par le service de création');
      }
      
      // 2. Synchroniser avec Realtime Database pour notifications temps réel
      const realtimeRef = ref(realtimeDb, `users/${userId}/teachers/${data.id}`);
      await set(realtimeRef, {
        ...data,
        action: 'created',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [REALTIME] Enseignant créé et synchronisé:', data.id);
      
      return { success: true, data, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur création enseignant:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Modifier un enseignant avec synchronisation temps réel
   */
  async updateTeacher(userId, teacherId, updateData) {
    try {
      console.log('👨‍🏫 [REALTIME] Modification enseignant:', { userId, teacherId, updateData });
      
      // 1. Mettre à jour dans Firestore
      const { data, error } = await teachersService.update(teacherId, updateData);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore update:', error);
        throw new Error(error);
      }
      
      if (!data) {
        console.error('❌ [REALTIME] Aucune donnée retournée par Firestore update');
        throw new Error('Aucune donnée retournée par le service de mise à jour');
      }
      
      // 2. Synchroniser avec Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/teachers/${teacherId}`);
      await set(realtimeRef, {
        ...data,
        action: 'updated',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [REALTIME] Enseignant modifié et synchronisé:', teacherId);
      
      return { success: true, data, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur modification enseignant:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Supprimer un enseignant avec synchronisation temps réel
   */
  async deleteTeacher(userId, teacherId) {
    try {
      console.log('👨‍🏫 [REALTIME] Suppression enseignant:', { userId, teacherId });
      
      // 1. Supprimer de Firestore
      const { error } = await teachersService.delete(teacherId);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore delete:', error);
        throw new Error(error);
      }
      
      // 2. Supprimer de Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/teachers/${teacherId}`);
      await remove(realtimeRef);
      
      console.log('✅ [REALTIME] Enseignant supprimé et synchronisé:', teacherId);
      
      return { success: true, data: { id: teacherId }, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur suppression enseignant:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Écouter les changements temps réel des enseignants d'un utilisateur
   */
  async subscribeToUserTeachers(userId, callback) {
    try {
      console.log('👂 [REALTIME] Début écoute enseignants pour:', userId);
      
      // D'abord, synchroniser les enseignants existants depuis Firestore
      await this.syncExistingTeachers(userId);
      
      const userTeachersRef = ref(realtimeDb, `users/${userId}/teachers`);
      const listenerId = `teachers_${userId}`;
      
      // Callback wrapper pour traiter les données
      const handleDataChange = (snapshot) => {
        try {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const teachers = Object.entries(data).map(([id, teacherData]) => ({
              id,
              ...teacherData,
              isRealtime: true // Flag pour identifier les données temps réel
            }));
            
            console.log('🔄 [REALTIME] Enseignants mis à jour:', teachers.length);
            callback(teachers);
          } else {
            console.log('📭 [REALTIME] Aucun enseignant trouvé');
            callback([]);
          }
        } catch (error) {
          console.error('❌ [REALTIME] Erreur dans handleDataChange:', error);
          callback([]);
        }
      };
      
      // Écouter les changements
      onValue(userTeachersRef, handleDataChange, (error) => {
        console.error('❌ [REALTIME] Erreur écoute Firebase:', error);
        callback([]);
      });
      
      // Stocker le listener pour pouvoir le nettoyer
      this.listeners.set(listenerId, {
        ref: userTeachersRef,
        callback: handleDataChange
      });
      
      // Retourner fonction de nettoyage
      return () => {
        console.log('🧹 [REALTIME] Nettoyage écoute enseignants pour:', userId);
        off(userTeachersRef, 'value', handleDataChange);
        this.listeners.delete(listenerId);
      };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur subscription:', error);
      callback([]);
      return () => {}; // Retourner fonction vide si erreur
    }
  }

  /**
   * Synchroniser les enseignants existants de Firestore vers Realtime Database
   */
  async syncExistingTeachers(userId) {
    try {
      console.log('🔄 [REALTIME] Synchronisation enseignants existants pour:', userId);
      
      // Récupérer les enseignants de Firestore
      const { data: teachers, error } = await teachersService.getByUserId(userId);
      
      if (error) throw new Error(error);
      
      // Synchroniser chaque enseignant vers Realtime Database
      const syncPromises = teachers.map(async (teacherData) => {
        const realtimeRef = ref(realtimeDb, `users/${userId}/teachers/${teacherData.id}`);
        await set(realtimeRef, {
          ...teacherData,
          action: 'synced',
          timestamp: Date.now(),
          synced: true
        });
      });
      
      await Promise.all(syncPromises);
      
      console.log('✅ [REALTIME] Synchronisation terminée:', teachers.length, 'enseignants');
      
      return { success: true, count: teachers.length };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur synchronisation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Obtenir les statistiques temps réel des enseignants
   */
  async getTeacherStats(userId) {
    try {
      const { data: teachers } = await teachersService.getByUserId(userId);
      
      const totalTeachers = teachers.length;
      const activeTeachers = teachers.filter(t => t.status === 'active').length;
      const inactiveTeachers = teachers.filter(t => t.status === 'inactive').length;
      
      // Statistiques par matière
      const subjectStats = teachers.reduce((acc, teacher) => {
        if (teacher.subject) {
          acc[teacher.subject] = (acc[teacher.subject] || 0) + 1;
        }
        return acc;
      }, {});
      
      return {
        success: true,
        data: {
          totalTeachers,
          activeTeachers,
          inactiveTeachers,
          subjectStats
        }
      };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur statistiques enseignants:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Rechercher des enseignants avec filtres
   */
  async searchTeachers(userId, filters = {}) {
    try {
      console.log('🔍 [REALTIME] Recherche enseignants avec filtres:', filters);
      
      const { data: teachers } = await teachersService.getByUserId(userId);
      
      let filteredTeachers = teachers;
      
      // Filtre par terme de recherche
      if (filters.searchTerm) {
        const term = filters.searchTerm.toLowerCase();
        filteredTeachers = filteredTeachers.filter(teacher =>
          teacher.first_name?.toLowerCase().includes(term) ||
          teacher.last_name?.toLowerCase().includes(term) ||
          teacher.email?.toLowerCase().includes(term) ||
          teacher.subject?.toLowerCase().includes(term)
        );
      }
      
      // Filtre par matière
      if (filters.subject) {
        filteredTeachers = filteredTeachers.filter(teacher => 
          teacher.subject === filters.subject
        );
      }
      
      // Filtre par statut
      if (filters.status) {
        filteredTeachers = filteredTeachers.filter(teacher => 
          teacher.status === filters.status
        );
      }
      
      console.log('✅ [REALTIME] Résultats recherche:', filteredTeachers.length);
      return { success: true, data: filteredTeachers };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur recherche enseignants:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Nettoyer tous les listeners actifs
   */
  cleanup() {
    console.log('🧹 [REALTIME] Nettoyage de tous les listeners enseignants');
    
    this.listeners.forEach(({ ref: dbRef, callback }) => {
      off(dbRef, 'value', callback);
    });
    
    this.listeners.clear();
  }
}

// Instance singleton
export const teachersRealtimeService = new TeachersRealtimeService();
export default teachersRealtimeService;
