// Service Firestore pour Node.js
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './firebase-node.js';

// Service pour les classes
export const classesService = {
  // Obtenir les classes d'un utilisateur
  async getByUserId(userId) {
    try {
      console.log('🏫 [FIRESTORE] Récupération classes pour userId:', userId);
      
      // Version simplifiée sans orderBy pour éviter les problèmes d'index
      const q = query(
        collection(db, 'classes'), 
        where('user_id', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      
      console.log('🏫 [FIRESTORE] Nombre de documents trouvés:', querySnapshot.size);
      
      const classes = querySnapshot.docs.map(doc => {
        const data = { id: doc.id, ...doc.data() };
        console.log('🏫 [FIRESTORE] Document trouvé:', data);
        return data;
      });
      
      // Tri côté client par createdAt (descendant)
      classes.sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return b.createdAt.seconds - a.createdAt.seconds;
        }
        return 0;
      });
      
      console.log('✅ [FIRESTORE] Classes récupérées:', classes.length);
      return { data: classes, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur récupération classes:', {
        code: error.code,
        message: error.message,
        details: error
      });
      return { data: [], error: error.message };
    }
  },

  // Créer une classe
  async create(classData) {
    try {
      console.log('🏫 [FIRESTORE] Création classe avec:', classData);
      const docRef = await addDoc(collection(db, 'classes'), {
        ...classData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      console.log('✅ [FIRESTORE] Classe créée avec ID:', docRef.id);
      return { data: { id: docRef.id, ...classData }, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur création classe:', {
        code: error.code,
        message: error.message,
        details: error
      });
      return { data: null, error: error.message };
    }
  }
};
