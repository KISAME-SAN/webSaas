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
import { db } from './firebase.js';

// Service pour les utilisateurs
export const usersService = {
  // Créer un utilisateur
  async create(userData) {
    try {
      const docRef = await addDoc(collection(db, 'users'), {
        ...userData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { data: { id: docRef.id, ...userData }, error: null };
    } catch (error) {
      console.error('Error creating user:', error);
      return { data: null, error: error.message };
    }
  },

  // Obtenir un utilisateur par ID
  async getById(id) {
    try {
      const docRef = doc(db, 'users', id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { data: { id: docSnap.id, ...docSnap.data() }, error: null };
      } else {
        return { data: null, error: 'User not found' };
      }
    } catch (error) {
      console.error('Error getting user:', error);
      return { data: null, error: error.message };
    }
  },

  // Obtenir un utilisateur par email
  async getByEmail(email) {
    try {
      const q = query(collection(db, 'users'), where('email', '==', email));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        return { data: { id: doc.id, ...doc.data() }, error: null };
      } else {
        return { data: null, error: 'User not found' };
      }
    } catch (error) {
      console.error('Error getting user by email:', error);
      return { data: null, error: error.message };
    }
  },

  // Mettre à jour un utilisateur
  async update(id, userData) {
    try {
      const docRef = doc(db, 'users', id);
      await updateDoc(docRef, {
        ...userData,
        updatedAt: serverTimestamp(),
      });
      
      // Récupérer les données mises à jour
      const updatedDoc = await getDoc(docRef);
      return { data: { id: updatedDoc.id, ...updatedDoc.data() }, error: null };
    } catch (error) {
      console.error('Error updating user:', error);
      return { data: null, error: error.message };
    }
  }
};

// Service pour les classes
export const classesService = {
  // Créer une classe
  async create(classData) {
    try {
      console.log('🏫 [FIRESTORE] Création classe avec:', classData);
      
      const docData = {
        ...classData,
        created_at: new Date().toISOString(), // Utiliser string ISO au lieu de serverTimestamp
        updated_at: new Date().toISOString(),
      };
      
      const docRef = await addDoc(collection(db, 'classes'), docData);
      console.log('✅ [FIRESTORE] Classe créée avec ID:', docRef.id);
      
      // Retourner les données complètes incluant les timestamps
      const completeData = {
        id: docRef.id,
        ...docData
      };
      
      console.log('🏫 [FIRESTORE] Données complètes retournées:', completeData);
      return { data: completeData, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur création classe:', {
        code: error.code,
        message: error.message,
        details: error
      });
      return { data: null, error: error.message };
    }
  },

  // Obtenir les classes d'un utilisateur
  async getByUserId(userId) {
    try {
      console.log('🏫 [FIRESTORE] Récupération classes pour userId:', userId);
      
      // Version simplifiée sans orderBy pour éviter les problèmes d'index
      const q = query(
        collection(db, 'classes'), 
        where('userId', '==', userId)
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

  // Mettre à jour une classe
  async update(id, classData) {
    try {
      const docRef = doc(db, 'classes', id);
      await updateDoc(docRef, {
        ...classData,
        updatedAt: serverTimestamp(),
      });
      
      const updatedDoc = await getDoc(docRef);
      return { data: { id: updatedDoc.id, ...updatedDoc.data() }, error: null };
    } catch (error) {
      console.error('Error updating class:', error);
      return { data: null, error: error.message };
    }
  },

  // Supprimer une classe
  async delete(id) {
    try {
      await deleteDoc(doc(db, 'classes', id));
      return { data: { id }, error: null };
    } catch (error) {
      console.error('Error deleting class:', error);
      return { data: null, error: error.message };
    }
  }
};

// Service pour les élèves
export const studentsService = {
  // Créer un élève
  async create(studentData) {
    try {
      console.log('👨‍🎓 [FIRESTORE] Création élève avec:', studentData);
      
      const docData = {
        ...studentData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      const docRef = await addDoc(collection(db, 'students'), docData);
      console.log('✅ [FIRESTORE] Élève créé avec ID:', docRef.id);
      
      const completeData = {
        id: docRef.id,
        ...docData
      };
      
      console.log('👨‍🎓 [FIRESTORE] Données complètes retournées:', completeData);
      return { data: completeData, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur création élève:', error);
      return { data: null, error: error.message };
    }
  },

  // Obtenir un élève par ID
  async getById(id) {
    try {
      const docRef = doc(db, 'students', id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { data: { id: docSnap.id, ...docSnap.data() }, error: null };
      } else {
        return { data: null, error: 'Student not found' };
      }
    } catch (error) {
      console.error('Error getting student:', error);
      return { data: null, error: error.message };
    }
  },

  // Obtenir les élèves d'un utilisateur
  async getByUserId(userId) {
    try {
      console.log('👨‍🎓 [FIRESTORE] Récupération étudiants pour userId:', userId);
      
      // Version simplifiée sans orderBy pour éviter les problèmes d'index
      const q = query(
        collection(db, 'students'), 
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      
      console.log('👨‍🎓 [FIRESTORE] Nombre d\'étudiants trouvés:', querySnapshot.size);
      
      const students = querySnapshot.docs.map(doc => {
        const data = { id: doc.id, ...doc.data() };
        console.log('👨‍🎓 [FIRESTORE] Étudiant trouvé:', data);
        return data;
      });
      
      // Tri côté client par createdAt (descendant)
      students.sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return b.createdAt.seconds - a.createdAt.seconds;
        }
        return 0;
      });
      
      console.log('✅ [FIRESTORE] Étudiants récupérés:', students.length);
      return { data: students, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur récupération étudiants:', {
        code: error.code,
        message: error.message,
        details: error
      });
      return { data: [], error: error.message };
    }
  },

  // Obtenir les élèves d'une classe
  async getByClassId(classId) {
    try {
      console.log('👨‍🎓 [FIRESTORE] Récupération étudiants pour classId:', classId);
      
      // Version simplifiée sans orderBy pour éviter les problèmes d'index
      const q = query(
        collection(db, 'students'), 
        where('classId', '==', classId)
      );
      const querySnapshot = await getDocs(q);
      
      console.log('👨‍🎓 [FIRESTORE] Nombre d\'étudiants trouvés pour la classe:', querySnapshot.size);
      
      const students = querySnapshot.docs.map(doc => {
        const data = { id: doc.id, ...doc.data() };
        console.log('👨‍🎓 [FIRESTORE] Étudiant de la classe trouvé:', data);
        return data;
      });
      
      // Tri côté client par lastName (ascendant)
      students.sort((a, b) => {
        if (a.lastName && b.lastName) {
          return a.lastName.localeCompare(b.lastName);
        }
        return 0;
      });
      
      console.log('✅ [FIRESTORE] Étudiants de la classe récupérés:', students.length);
      return { data: students, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur récupération étudiants par classe:', {
        code: error.code,
        message: error.message,
        details: error
      });
      return { data: [], error: error.message };
    }
  },

  // Mettre à jour un élève
  async update(id, studentData) {
    try {
      const docRef = doc(db, 'students', id);
      await updateDoc(docRef, {
        ...studentData,
        updatedAt: serverTimestamp(),
      });
      
      const updatedDoc = await getDoc(docRef);
      return { data: { id: updatedDoc.id, ...updatedDoc.data() }, error: null };
    } catch (error) {
      console.error('Error updating student:', error);
      return { data: null, error: error.message };
    }
  },

  // Supprimer un élève
  async delete(id) {
    try {
      await deleteDoc(doc(db, 'students', id));
      return { data: { id }, error: null };
    } catch (error) {
      console.error('Error deleting student:', error);
      return { data: null, error: error.message };
    }
  }
};

// Service pour les professeurs
export const teachersService = {
  // Créer un professeur
  async create(teacherData) {
    try {
      console.log('👨‍🏫 [FIRESTORE] Création professeur avec:', teacherData);
      const docRef = await addDoc(collection(db, 'teachers'), {
        ...teacherData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      console.log('✅ [FIRESTORE] Professeur créé avec ID:', docRef.id);
      return { data: { id: docRef.id, ...teacherData }, error: null };
    } catch (error) {
      console.error('❌ [FIRESTORE] Erreur création professeur:', {
        code: error.code,
        message: error.message,
        details: error
      });
      return { data: null, error: error.message };
    }
  },

  // Obtenir les professeurs d'un utilisateur
  async getByUserId(userId) {
    try {
      const q = query(
        collection(db, 'teachers'), 
        where('user_id', '==', userId),
        orderBy('teacher_number', 'asc')
      );
      const querySnapshot = await getDocs(q);
      
      const teachers = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      return { data: teachers, error: null };
    } catch (error) {
      console.error('Error getting teachers:', error);
      return { data: [], error: error.message };
    }
  },

  // Obtenir un professeur par ID
  async getById(id) {
    try {
      const docRef = doc(db, 'teachers', id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { data: { id: docSnap.id, ...docSnap.data() }, error: null };
      } else {
        return { data: null, error: 'Teacher not found' };
      }
    } catch (error) {
      console.error('Error getting teacher:', error);
      return { data: null, error: error.message };
    }
  },

  // Mettre à jour un professeur
  async update(id, teacherData) {
    try {
      const docRef = doc(db, 'teachers', id);
      await updateDoc(docRef, {
        ...teacherData,
        updatedAt: serverTimestamp(),
      });
      
      const updatedDoc = await getDoc(docRef);
      return { data: { id: updatedDoc.id, ...updatedDoc.data() }, error: null };
    } catch (error) {
      console.error('Error updating teacher:', error);
      return { data: null, error: error.message };
    }
  },

  // Supprimer un professeur
  async delete(id) {
    try {
      await deleteDoc(doc(db, 'teachers', id));
      return { data: { id }, error: null };
    } catch (error) {
      console.error('Error deleting teacher:', error);
      return { data: null, error: error.message };
    }
  }
};

// Service pour les statistiques
export const statsService = {
  // Obtenir les statistiques d'un utilisateur
  async getByUserId(userId) {
    try {
      // Récupérer les classes
      const { data: classes, error: classesError } = await classesService.getByUserId(userId);
      if (classesError) throw new Error(classesError);

      // Récupérer les élèves
      const { data: students, error: studentsError } = await studentsService.getByUserId(userId);
      if (studentsError) throw new Error(studentsError);

      const totalClasses = classes.length;
      const totalStudents = students.length;
      const activeStudents = students.filter(s => s.status === 'active').length;

      return {
        data: {
          totalClasses,
          totalStudents,
          activeStudents,
        },
        error: null
      };
    } catch (error) {
      console.error('Error getting stats:', error);
      return {
        data: {
          totalClasses: 0,
          totalStudents: 0,
          activeStudents: 0,
        },
        error: error.message
      };
    }
  }
};
