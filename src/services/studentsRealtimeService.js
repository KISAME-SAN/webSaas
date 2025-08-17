// Service hybride pour les élèves - Firestore pour persistance + Realtime Database pour synchronisation
import { realtimeDb } from '../lib/firebase';
import { ref, set, remove, onValue, off, push } from 'firebase/database';
import { studentsService } from '../lib/firestore';

class StudentsRealtimeService {
  constructor() {
    this.listeners = new Map(); // Stockage des listeners actifs
  }

  /**
   * Créer un élève avec synchronisation temps réel
   */
  async createStudent(userId, studentData) {
    try {
      console.log('⚡ [REALTIME] Création élève avec sync temps réel:', { userId, studentData });
      
      // S'assurer que user_id est défini
      const dataToCreate = {
        ...studentData,
        user_id: userId,
        status: studentData.status || 'active',
        enrollment_date: studentData.enrollment_date || new Date().toISOString()
      };
      
      // 1. Créer dans Firestore pour persistance
      const { data, error } = await studentsService.create(dataToCreate);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore:', error);
        throw new Error(error);
      }
      
      if (!data) {
        console.error('❌ [REALTIME] Aucune donnée retournée par Firestore');
        throw new Error('Aucune donnée retournée par le service de création');
      }
      
      // 2. Synchroniser avec Realtime Database pour notifications temps réel
      const realtimeRef = ref(realtimeDb, `users/${userId}/students/${data.id}`);
      await set(realtimeRef, {
        ...data,
        action: 'created',
        timestamp: Date.now(),
        synced: true
      });
      
      // 3. Mettre à jour le compteur de la classe en temps réel
      if (data.classId) {
        await this.updateClassStudentCount(userId, data.classId);
      }
      
      console.log('✅ [REALTIME] Élève créé et synchronisé:', data.id);
      
      return { success: true, data, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur création élève:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Modifier un élève avec synchronisation temps réel
   */
  async updateStudent(userId, studentId, updateData) {
    try {
      console.log('⚡ [REALTIME] Modification élève:', { userId, studentId, updateData });
      
      // Récupérer les données actuelles pour comparer les classes
      const { data: currentData } = await studentsService.getById(studentId);
      const oldClassId = currentData?.classId;
      const newClassId = updateData.classId;
      
      // 1. Mettre à jour dans Firestore
      const { data, error } = await studentsService.update(studentId, updateData);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore update:', error);
        throw new Error(error);
      }
      
      if (!data) {
        console.error('❌ [REALTIME] Aucune donnée retournée par Firestore update');
        throw new Error('Aucune donnée retournée par le service de mise à jour');
      }
      
      // 2. Synchroniser avec Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/students/${studentId}`);
      await set(realtimeRef, {
        ...data,
        action: 'updated',
        timestamp: Date.now(),
        synced: true
      });
      
      // 3. Mettre à jour les compteurs de classes si nécessaire
      if (oldClassId && oldClassId !== newClassId) {
        await this.updateClassStudentCount(userId, oldClassId);
      }
      if (newClassId) {
        await this.updateClassStudentCount(userId, newClassId);
      }
      
      console.log('✅ [REALTIME] Élève modifié et synchronisé:', studentId);
      
      return { success: true, data, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur modification élève:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Supprimer un élève avec synchronisation temps réel
   */
  async deleteStudent(userId, studentId) {
    try {
      console.log('⚡ [REALTIME] Suppression élève:', { userId, studentId });
      
      // Récupérer les données avant suppression pour mettre à jour la classe
      const { data: studentData } = await studentsService.getById(studentId);
      const classId = studentData?.classId;
      
      // 1. Supprimer de Firestore
      const { error } = await studentsService.delete(studentId);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore delete:', error);
        throw new Error(error);
      }
      
      // 2. Supprimer de Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/students/${studentId}`);
      await remove(realtimeRef);
      
      // 3. Mettre à jour le compteur de la classe
      if (classId) {
        await this.updateClassStudentCount(userId, classId);
      }
      
      console.log('✅ [REALTIME] Élève supprimé et synchronisé:', studentId);
      
      return { success: true, data: { id: studentId }, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur suppression élève:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Écouter les changements temps réel des élèves d'un utilisateur
   */
  async subscribeToUserStudents(userId, callback) {
    try {
      console.log('👂 [REALTIME] Début écoute élèves pour:', userId);
      
      // D'abord, synchroniser les élèves existants depuis Firestore
      await this.syncExistingStudents(userId);
      
      const userStudentsRef = ref(realtimeDb, `users/${userId}/students`);
      const listenerId = `students_${userId}`;
      
      // Callback wrapper pour traiter les données
      const handleDataChange = (snapshot) => {
        try {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const students = Object.entries(data).map(([id, studentData]) => ({
              id,
              ...studentData,
              isRealtime: true // Flag pour identifier les données temps réel
            }));
            
            console.log('🔄 [REALTIME] Élèves mis à jour:', students.length);
            callback(students);
          } else {
            console.log('📭 [REALTIME] Aucun élève trouvé');
            callback([]);
          }
        } catch (error) {
          console.error('❌ [REALTIME] Erreur dans handleDataChange:', error);
          callback([]);
        }
      };
      
      // Écouter les changements
      onValue(userStudentsRef, handleDataChange, (error) => {
        console.error('❌ [REALTIME] Erreur écoute Firebase:', error);
        callback([]);
      });
      
      // Stocker le listener pour pouvoir le nettoyer
      this.listeners.set(listenerId, {
        ref: userStudentsRef,
        callback: handleDataChange
      });
      
      // Retourner fonction de nettoyage
      return () => {
        console.log('🧹 [REALTIME] Nettoyage écoute élèves pour:', userId);
        off(userStudentsRef, 'value', handleDataChange);
        this.listeners.delete(listenerId);
      };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur subscription:', error);
      callback([]);
      return () => {}; // Retourner fonction vide si erreur
    }
  }

  /**
   * Synchroniser les élèves existants de Firestore vers Realtime Database
   */
  async syncExistingStudents(userId) {
    try {
      console.log('🔄 [REALTIME] Synchronisation élèves existants pour:', userId);
      
      // Récupérer les élèves de Firestore
      const { data: students, error } = await studentsService.getByUserId(userId);
      
      if (error) throw new Error(error);
      
      // Synchroniser chaque élève vers Realtime Database
      const syncPromises = students.map(async (studentData) => {
        const realtimeRef = ref(realtimeDb, `users/${userId}/students/${studentData.id}`);
        await set(realtimeRef, {
          ...studentData,
          action: 'synced',
          timestamp: Date.now(),
          synced: true
        });
      });
      
      await Promise.all(syncPromises);
      
      console.log('✅ [REALTIME] Synchronisation terminée:', students.length, 'élèves');
      
      return { success: true, count: students.length };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur synchronisation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Mettre à jour le compteur d'élèves d'une classe
   */
  async updateClassStudentCount(userId, classId) {
    try {
      console.log('📊 [REALTIME] Mise à jour compteur classe:', { userId, classId });
      
      // Récupérer le nombre d'élèves dans cette classe
      const { data: students } = await studentsService.getByClassId(classId);
      const studentCount = students ? students.length : 0;
      
      // Mettre à jour le compteur dans la classe temps réel
      const classCountRef = ref(realtimeDb, `users/${userId}/classes/${classId}/student_count`);
      await set(classCountRef, studentCount);
      
      console.log('✅ [REALTIME] Compteur classe mis à jour:', { classId, count: studentCount });
    } catch (error) {
      console.error('❌ [REALTIME] Erreur mise à jour compteur:', error);
    }
  }

  /**
   * Obtenir les statistiques temps réel des élèves
   */
  async getStudentStats(userId) {
    try {
      const { data: students } = await studentsService.getByUserId(userId);
      
      const totalStudents = students.length;
      const activeStudents = students.filter(s => s.status === 'active').length;
      const inactiveStudents = students.filter(s => s.status === 'inactive').length;
      const graduatedStudents = students.filter(s => s.status === 'graduated').length;
      
      // Statistiques par classe
      const classStats = students.reduce((acc, student) => {
        if (student.classId) {
          acc[student.classId] = (acc[student.classId] || 0) + 1;
        }
        return acc;
      }, {});
      
      return {
        success: true,
        data: {
          totalStudents,
          activeStudents,
          inactiveStudents,
          graduatedStudents,
          classStats
        }
      };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur statistiques élèves:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Rechercher des élèves avec filtres
   */
  async searchStudents(userId, filters = {}) {
    try {
      console.log('🔍 [REALTIME] Recherche élèves avec filtres:', filters);
      
      const { data: students } = await studentsService.getByUserId(userId);
      
      let filteredStudents = students;
      
      // Filtre par terme de recherche
      if (filters.searchTerm) {
        const term = filters.searchTerm.toLowerCase();
        filteredStudents = filteredStudents.filter(student =>
          student.firstName?.toLowerCase().includes(term) ||
          student.lastName?.toLowerCase().includes(term) ||
          student.studentNumber?.toLowerCase().includes(term) ||
          student.email?.toLowerCase().includes(term)
        );
      }
      
      // Filtre par classe
      if (filters.classId) {
        filteredStudents = filteredStudents.filter(student => 
          student.classId === filters.classId
        );
      }
      
      // Filtre par statut
      if (filters.status) {
        filteredStudents = filteredStudents.filter(student => 
          student.status === filters.status
        );
      }
      
      // Filtre par genre
      if (filters.gender) {
        filteredStudents = filteredStudents.filter(student => 
          student.gender === filters.gender
        );
      }
      
      console.log('✅ [REALTIME] Résultats recherche:', filteredStudents.length);
      return { success: true, data: filteredStudents };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur recherche élèves:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Nettoyer tous les listeners actifs
   */
  cleanup() {
    console.log('🧹 [REALTIME] Nettoyage de tous les listeners élèves');
    
    this.listeners.forEach(({ ref: dbRef, callback }) => {
      off(dbRef, 'value', callback);
    });
    
    this.listeners.clear();
  }
}

// Instance singleton
export const studentsRealtimeService = new StudentsRealtimeService();
export default studentsRealtimeService;
