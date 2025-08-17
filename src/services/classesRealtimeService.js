// Service hybride pour les classes - Firestore pour persistance + Realtime Database pour synchronisation
import { realtimeDb } from '../lib/firebase';
import { ref, set, remove, onValue, off, push } from 'firebase/database';
import { classesService } from '../lib/firestore';

class ClassesRealtimeService {
  constructor() {
    this.listeners = new Map(); // Stockage des listeners actifs
  }

  /**
   * Créer une classe avec synchronisation temps réel
   */
  async createClass(userId, classData) {
    try {
      console.log('⚡ [REALTIME] Création classe avec sync temps réel:', { userId, classData });
      
      // S'assurer que user_id est défini
      const dataToCreate = {
        ...classData,
        user_id: userId
      };
      
      // 1. Créer dans Firestore pour persistance
      const { data, error } = await classesService.create(dataToCreate);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore:', error);
        throw new Error(error);
      }
      
      if (!data) {
        console.error('❌ [REALTIME] Aucune donnée retournée par Firestore');
        throw new Error('Aucune donnée retournée par le service de création');
      }
      
      // 2. Synchroniser avec Realtime Database pour notifications temps réel
      const realtimeRef = ref(realtimeDb, `users/${userId}/classes/${data.id}`);
      await set(realtimeRef, {
        ...data,
        action: 'created',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [REALTIME] Classe créée et synchronisée:', data.id);
      
      return { success: true, data, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur création classe:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Modifier une classe avec synchronisation temps réel
   */
  async updateClass(userId, classId, updateData) {
    try {
      console.log('⚡ [REALTIME] Modification classe:', { userId, classId, updateData });
      
      // 1. Mettre à jour dans Firestore
      const { data, error } = await classesService.update(classId, updateData);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore update:', error);
        throw new Error(error);
      }
      
      if (!data) {
        console.error('❌ [REALTIME] Aucune donnée retournée par Firestore update');
        throw new Error('Aucune donnée retournée par le service de mise à jour');
      }
      
      // 2. Synchroniser avec Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/classes/${classId}`);
      await set(realtimeRef, {
        ...data,
        action: 'updated',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [REALTIME] Classe modifiée et synchronisée:', classId);
      
      return { success: true, data, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur modification classe:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Supprimer une classe avec synchronisation temps réel
   */
  async deleteClass(userId, classId) {
    try {
      console.log('⚡ [REALTIME] Suppression classe:', { userId, classId });
      
      // 1. Supprimer de Firestore
      const { error } = await classesService.delete(classId);
      
      if (error) {
        console.error('❌ [REALTIME] Erreur Firestore delete:', error);
        throw new Error(error);
      }
      
      // 2. Supprimer de Realtime Database
      const realtimeRef = ref(realtimeDb, `users/${userId}/classes/${classId}`);
      await remove(realtimeRef);
      
      console.log('✅ [REALTIME] Classe supprimée et synchronisée:', classId);
      
      return { success: true, data: { id: classId }, error: null };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur suppression classe:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Écouter les changements temps réel des classes d'un utilisateur
   */
  async subscribeToUserClasses(userId, callback) {
    try {
      console.log('👂 [REALTIME] Début écoute classes pour:', userId);
      
      // D'abord, synchroniser les classes existantes depuis Firestore
      await this.syncExistingClasses(userId);
      
      const userClassesRef = ref(realtimeDb, `users/${userId}/classes`);
      const listenerId = `classes_${userId}`;
      
      // Callback wrapper pour traiter les données
      const handleDataChange = (snapshot) => {
        try {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const classes = Object.entries(data).map(([id, classData]) => ({
              id,
              ...classData,
              isRealtime: true // Flag pour identifier les données temps réel
            }));
            
            console.log('🔄 [REALTIME] Classes mises à jour:', classes.length);
            callback(classes);
          } else {
            console.log('📭 [REALTIME] Aucune classe trouvée');
            callback([]);
          }
        } catch (error) {
          console.error('❌ [REALTIME] Erreur dans handleDataChange:', error);
          callback([]);
        }
      };
      
      // Écouter les changements
      onValue(userClassesRef, handleDataChange, (error) => {
        console.error('❌ [REALTIME] Erreur écoute Firebase:', error);
        callback([]);
      });
      
      // Stocker le listener pour pouvoir le nettoyer
      this.listeners.set(listenerId, {
        ref: userClassesRef,
        callback: handleDataChange
      });
      
      // Retourner fonction de nettoyage
      return () => {
        console.log('🧹 [REALTIME] Nettoyage écoute classes pour:', userId);
        off(userClassesRef, 'value', handleDataChange);
        this.listeners.delete(listenerId);
      };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur subscription:', error);
      callback([]);
      return () => {}; // Retourner fonction vide si erreur
    }
  }

  /**
   * Synchroniser les classes existantes de Firestore vers Realtime Database
   */
  async syncExistingClasses(userId) {
    try {
      console.log('🔄 [REALTIME] Synchronisation classes existantes pour:', userId);
      
      // Récupérer les classes de Firestore
      const { data: classes, error } = await classesService.getByUserId(userId);
      
      if (error) throw new Error(error);
      
      // Synchroniser chaque classe vers Realtime Database
      const syncPromises = classes.map(async (classData) => {
        const realtimeRef = ref(realtimeDb, `users/${userId}/classes/${classData.id}`);
        await set(realtimeRef, {
          ...classData,
          action: 'synced',
          timestamp: Date.now(),
          synced: true
        });
      });
      
      await Promise.all(syncPromises);
      
      console.log('✅ [REALTIME] Synchronisation terminée:', classes.length, 'classes');
      
      return { success: true, count: classes.length };
    } catch (error) {
      console.error('❌ [REALTIME] Erreur synchronisation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Notification temps réel pour les changements
   */
  async notifyChange(userId, action, classData) {
    try {
      const notificationRef = ref(realtimeDb, `notifications/${userId}/classes`);
      const notificationData = {
        action,
        classId: classData.id,
        className: classData.name,
        timestamp: Date.now(),
        read: false
      };
      
      await push(notificationRef, notificationData);
      
      console.log('📢 [REALTIME] Notification envoyée:', action, classData.name);
    } catch (error) {
      console.error('❌ [REALTIME] Erreur notification:', error);
    }
  }

  /**
   * Nettoyer tous les listeners actifs
   */
  cleanup() {
    console.log('🧹 [REALTIME] Nettoyage de tous les listeners');
    
    this.listeners.forEach(({ ref: dbRef, callback }) => {
      off(dbRef, 'value', callback);
    });
    
    this.listeners.clear();
  }
}

// Instance singleton
export const classesRealtimeService = new ClassesRealtimeService();
export default classesRealtimeService;
