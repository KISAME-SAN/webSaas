// Service temps réel pour les matières - Firebase Realtime Database + Firestore
import { realtimeDb } from '../lib/firebase';
import { ref, set, remove, onValue, off, push } from 'firebase/database';
import { db } from '../lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where, orderBy } from 'firebase/firestore';

class SubjectsRealtimeService {
  constructor() {
    this.listeners = new Map();
  }

  /**
   * Créer une nouvelle matière
   */
  async createSubject(userId, subjectData) {
    try {
      console.log('📚 [SUBJECTS] Création matière:', { userId, subjectData });
      
      const dataToCreate = {
        ...subjectData,
        user_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        status: subjectData.status || 'active'
      };
      
      // 1. Créer dans Firestore pour persistance
      const subjectsRef = collection(db, 'subjects');
      const docRef = await addDoc(subjectsRef, dataToCreate);
      
      const subjectWithId = {
        id: docRef.id,
        ...dataToCreate
      };
      
      // 2. Synchroniser avec Realtime Database pour mises à jour temps réel
      const realtimeRef = ref(realtimeDb, `users/${userId}/subjects/${docRef.id}`);
      await set(realtimeRef, {
        ...subjectWithId,
        action: 'created',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [SUBJECTS] Matière créée et synchronisée:', docRef.id);
      
      return { success: true, data: subjectWithId, error: null };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur création matière:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Modifier une matière
   */
  async updateSubject(userId, subjectId, updateData) {
    try {
      console.log('📚 [SUBJECTS] Modification matière:', { userId, subjectId, updateData });
      
      const dataToUpdate = {
        ...updateData,
        updated_at: new Date().toISOString()
      };
      
      // 1. Mettre à jour dans Firestore
      const subjectRef = doc(db, 'subjects', subjectId);
      await updateDoc(subjectRef, dataToUpdate);
      
      // 2. Synchroniser avec Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/subjects/${subjectId}`);
      await set(realtimeRef, {
        id: subjectId,
        ...dataToUpdate,
        action: 'updated',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [SUBJECTS] Matière modifiée et synchronisée:', subjectId);
      
      return { success: true, data: { id: subjectId, ...dataToUpdate }, error: null };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur modification matière:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Supprimer une matière
   */
  async deleteSubject(userId, subjectId) {
    try {
      console.log('📚 [SUBJECTS] Suppression matière:', { userId, subjectId });
      
      // 1. Supprimer de Firestore
      const subjectRef = doc(db, 'subjects', subjectId);
      await deleteDoc(subjectRef);
      
      // 2. Supprimer de Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/subjects/${subjectId}`);
      await remove(realtimeRef);
      
      console.log('✅ [SUBJECTS] Matière supprimée et synchronisée:', subjectId);
      
      return { success: true, data: { id: subjectId }, error: null };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur suppression matière:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Récupérer les matières d'un utilisateur depuis Firestore
   */
  async getSubjectsByUserId(userId) {
    try {
      console.log('📚 [SUBJECTS] Récupération matières pour:', userId);
      
      const subjectsRef = collection(db, 'subjects');
      const q = query(
        subjectsRef, 
        where('user_id', '==', userId),
        orderBy('created_at', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const subjects = [];
      
      querySnapshot.forEach((doc) => {
        subjects.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      console.log('✅ [SUBJECTS] Matières récupérées:', subjects.length);
      return { success: true, data: subjects, error: null };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur récupération matières:', error);
      return { success: false, data: [], error: error.message };
    }
  }

  /**
   * Récupérer les matières d'une classe spécifique
   */
  async getSubjectsByClass(userId, className) {
    try {
      console.log('📚 [SUBJECTS] Récupération matières pour classe:', { userId, className });
      
      const subjectsRef = collection(db, 'subjects');
      const q = query(
        subjectsRef, 
        where('user_id', '==', userId),
        where('class_name', '==', className),
        orderBy('created_at', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const subjects = [];
      
      querySnapshot.forEach((doc) => {
        subjects.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      console.log('✅ [SUBJECTS] Matières par classe récupérées:', subjects.length);
      return { success: true, data: subjects, error: null };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur récupération matières par classe:', error);
      return { success: false, data: [], error: error.message };
    }
  }

  /**
   * S'abonner aux mises à jour temps réel des matières
   */
  async subscribeToSubjectsUpdates(userId, callback) {
    try {
      console.log('👂 [SUBJECTS] Début écoute matières pour:', userId);
      
      // Synchroniser d'abord les matières existantes
      await this.syncExistingSubjects(userId);
      
      const userSubjectsRef = ref(realtimeDb, `users/${userId}/subjects`);
      const listenerId = `subjects_${userId}`;
      
      const handleDataChange = (snapshot) => {
        try {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const subjects = Object.entries(data).map(([id, subjectData]) => ({
              id,
              ...subjectData,
              isRealtime: true
            }));
            
            console.log('🔄 [SUBJECTS] Matières mises à jour:', subjects.length);
            callback(subjects);
          } else {
            console.log('📭 [SUBJECTS] Aucune matière trouvée');
            callback([]);
          }
        } catch (error) {
          console.error('❌ [SUBJECTS] Erreur dans handleDataChange:', error);
          callback([]);
        }
      };
      
      onValue(userSubjectsRef, handleDataChange, (error) => {
        console.error('❌ [SUBJECTS] Erreur écoute Firebase:', error);
        callback([]);
      });
      
      this.listeners.set(listenerId, {
        ref: userSubjectsRef,
        callback: handleDataChange
      });
      
      return () => {
        console.log('🧹 [SUBJECTS] Nettoyage écoute matières pour:', userId);
        off(userSubjectsRef, 'value', handleDataChange);
        this.listeners.delete(listenerId);
      };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur subscription:', error);
      callback([]);
      return () => {};
    }
  }

  /**
   * Synchroniser les matières existantes de Firestore vers Realtime Database
   */
  async syncExistingSubjects(userId) {
    try {
      console.log('🔄 [SUBJECTS] Synchronisation matières existantes pour:', userId);
      
      const { data: subjects, error } = await this.getSubjectsByUserId(userId);
      
      if (error) throw new Error(error);
      
      const syncPromises = subjects.map(async (subjectData) => {
        const realtimeRef = ref(realtimeDb, `users/${userId}/subjects/${subjectData.id}`);
        await set(realtimeRef, {
          ...subjectData,
          action: 'synced',
          timestamp: Date.now(),
          synced: true
        });
      });
      
      await Promise.all(syncPromises);
      
      console.log('✅ [SUBJECTS] Synchronisation terminée:', subjects.length, 'matières');
      
      return { success: true, count: subjects.length };
    } catch (error) {
      console.error('❌ [SUBJECTS] Erreur synchronisation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Nettoyer tous les listeners actifs
   */
  cleanup() {
    console.log('🧹 [SUBJECTS] Nettoyage de tous les listeners matières');
    
    this.listeners.forEach(({ ref: dbRef, callback }) => {
      off(dbRef, 'value', callback);
    });
    
    this.listeners.clear();
  }
}

// Instance singleton
export const subjectsRealtimeService = new SubjectsRealtimeService();
export default subjectsRealtimeService;
