// Service temps réel pour les notes d'élèves - Firebase Realtime Database + Firestore
import { realtimeDb } from '../lib/firebase';
import { ref, set, remove, onValue, off, push } from 'firebase/database';
import { db } from '../lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where, orderBy } from 'firebase/firestore';

class StudentGradesRealtimeService {
  constructor() {
    this.listeners = new Map();
  }

  /**
   * Sauvegarder les notes d'un élève pour une matière et période
   */
  async saveStudentGrades(userId, gradeData) {
    try {
      console.log('📊 [STUDENT_GRADES] Sauvegarde notes:', { userId, gradeData });
      
      const {
        studentId,
        subjectId,
        periodId,
        className,
        grades, // objet contenant les notes par type (devoir1, devoir2, composition, etc.)
      } = gradeData;
      
      const dataToSave = {
        user_id: userId,
        student_id: studentId,
        subject_id: subjectId,
        period_id: periodId,
        class_name: className,
        grades: grades,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      // Utiliser un ID composé pour éviter les doublons
      const gradeId = `${studentId}_${subjectId}_${periodId}`;
      
      // 1. Sauvegarder dans Firestore pour persistance
      const gradesRef = collection(db, 'student_grades');
      await addDoc(gradesRef, {
        id: gradeId,
        ...dataToSave
      });
      
      // 2. Synchroniser avec Realtime Database pour mises à jour temps réel
      const realtimeRef = ref(realtimeDb, `users/${userId}/student_grades/${gradeId}`);
      await set(realtimeRef, {
        id: gradeId,
        ...dataToSave,
        action: 'saved',
        timestamp: Date.now(),
        synced: true
      });
      
      console.log('✅ [STUDENT_GRADES] Notes sauvegardées et synchronisées:', gradeId);
      
      return { success: true, data: { id: gradeId, ...dataToSave }, error: null };
    } catch (error) {
      console.error('❌ [STUDENT_GRADES] Erreur sauvegarde notes:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Sauvegarder toutes les notes d'une classe pour une matière et période
   */
  async saveClassGrades(userId, classGradeData) {
    try {
      console.log('📊 [STUDENT_GRADES] Sauvegarde notes de classe:', { userId, classGradeData });
      
      const {
        subjectId,
        periodId,
        className,
        allGrades // objet avec studentId en clé et grades en valeur
      } = classGradeData;
      
      const results = [];
      
      // Sauvegarder chaque élève individuellement
      for (const [studentId, grades] of Object.entries(allGrades)) {
        if (Object.keys(grades).length > 0) { // Seulement si l'élève a des notes
          const result = await this.saveStudentGrades(userId, {
            studentId,
            subjectId,
            periodId,
            className,
            grades
          });
          
          results.push(result);
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      const errorCount = results.filter(r => !r.success).length;
      
      console.log(`✅ [STUDENT_GRADES] Sauvegarde de classe terminée: ${successCount} succès, ${errorCount} erreurs`);
      
      return { 
        success: errorCount === 0, 
        data: { saved: successCount, errors: errorCount, details: results }, 
        error: errorCount > 0 ? `${errorCount} erreurs lors de la sauvegarde` : null 
      };
    } catch (error) {
      console.error('❌ [STUDENT_GRADES] Erreur sauvegarde notes de classe:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Récupérer les notes d'un élève pour une matière et période
   */
  async getStudentGrades(userId, studentId, subjectId, periodId) {
    try {
      console.log('📊 [STUDENT_GRADES] Récupération notes élève:', { userId, studentId, subjectId, periodId });
      
      const gradeId = `${studentId}_${subjectId}_${periodId}`;
      
      const gradesRef = collection(db, 'student_grades');
      const q = query(
        gradesRef,
        where('user_id', '==', userId),
        where('student_id', '==', studentId),
        where('subject_id', '==', subjectId),
        where('period_id', '==', periodId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        const gradeData = {
          id: doc.id,
          ...doc.data()
        };
        
        console.log('✅ [STUDENT_GRADES] Notes élève récupérées:', gradeData);
        return { success: true, data: gradeData, error: null };
      } else {
        console.log('📭 [STUDENT_GRADES] Aucune note trouvée pour cet élève');
        return { success: true, data: null, error: null };
      }
    } catch (error) {
      console.error('❌ [STUDENT_GRADES] Erreur récupération notes élève:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Récupérer toutes les notes d'une classe pour une matière et période
   */
  async getClassGrades(userId, className, subjectId, periodId) {
    try {
      console.log('📊 [STUDENT_GRADES] Récupération notes de classe:', { userId, className, subjectId, periodId });
      
      const gradesRef = collection(db, 'student_grades');
      const q = query(
        gradesRef,
        where('user_id', '==', userId),
        where('class_name', '==', className),
        where('subject_id', '==', subjectId),
        where('period_id', '==', periodId)
      );
      
      const querySnapshot = await getDocs(q);
      const classGrades = {};
      
      querySnapshot.forEach((doc) => {
        const gradeData = doc.data();
        classGrades[gradeData.student_id] = gradeData.grades;
      });
      
      console.log('✅ [STUDENT_GRADES] Notes de classe récupérées:', Object.keys(classGrades).length, 'élèves');
      return { success: true, data: classGrades, error: null };
    } catch (error) {
      console.error('❌ [STUDENT_GRADES] Erreur récupération notes de classe:', error);
      return { success: false, data: {}, error: error.message };
    }
  }

  /**
   * S'abonner aux mises à jour temps réel des notes
   */
  async subscribeToGradesUpdates(userId, callback) {
    try {
      console.log('👂 [STUDENT_GRADES] Début écoute notes pour:', userId);
      
      const userGradesRef = ref(realtimeDb, `users/${userId}/student_grades`);
      const listenerId = `student_grades_${userId}`;
      
      const handleDataChange = (snapshot) => {
        try {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const grades = Object.entries(data).map(([id, gradeData]) => ({
              id,
              ...gradeData,
              isRealtime: true
            }));
            
            console.log('🔄 [STUDENT_GRADES] Notes mises à jour:', grades.length);
            callback(grades);
          } else {
            console.log('📭 [STUDENT_GRADES] Aucune note trouvée');
            callback([]);
          }
        } catch (error) {
          console.error('❌ [STUDENT_GRADES] Erreur dans handleDataChange:', error);
          callback([]);
        }
      };
      
      onValue(userGradesRef, handleDataChange, (error) => {
        console.error('❌ [STUDENT_GRADES] Erreur écoute Firebase:', error);
        callback([]);
      });
      
      this.listeners.set(listenerId, {
        ref: userGradesRef,
        callback: handleDataChange
      });
      
      return () => {
        console.log('🧹 [STUDENT_GRADES] Nettoyage écoute notes pour:', userId);
        off(userGradesRef, 'value', handleDataChange);
        this.listeners.delete(listenerId);
      };
    } catch (error) {
      console.error('❌ [STUDENT_GRADES] Erreur subscription:', error);
      callback([]);
      return () => {};
    }
  }

  /**
   * Calculer les statistiques de notes pour une classe/matière/période
   */
  async calculateGradeStats(userId, className, subjectId, periodId) {
    try {
      const { data: classGrades } = await this.getClassGrades(userId, className, subjectId, periodId);
      
      const stats = {
        totalStudents: Object.keys(classGrades).length,
        studentsWithGrades: 0,
        averageGrade: 0,
        highestGrade: 0,
        lowestGrade: 20,
        gradeDistribution: {
          excellent: 0, // 16-20
          good: 0,      // 14-16
          fair: 0,      // 12-14
          pass: 0,      // 10-12
          fail: 0       // 0-10
        }
      };
      
      const allGrades = [];
      
      for (const [studentId, grades] of Object.entries(classGrades)) {
        // Calculer la moyenne de l'élève
        let totalPoints = 0;
        let totalCoefficients = 0;
        
        for (const [gradeType, grade] of Object.entries(grades)) {
          if (grade !== undefined && grade !== null) {
            // Coefficient par défaut (peut être configuré par matière)
            const coefficient = gradeType === 'composition' ? 2 : 1;
            totalPoints += grade * coefficient;
            totalCoefficients += coefficient;
          }
        }
        
        if (totalCoefficients > 0) {
          const studentAverage = totalPoints / totalCoefficients;
          allGrades.push(studentAverage);
          stats.studentsWithGrades++;
          
          // Distribution des notes
          if (studentAverage >= 16) stats.gradeDistribution.excellent++;
          else if (studentAverage >= 14) stats.gradeDistribution.good++;
          else if (studentAverage >= 12) stats.gradeDistribution.fair++;
          else if (studentAverage >= 10) stats.gradeDistribution.pass++;
          else stats.gradeDistribution.fail++;
        }
      }
      
      if (allGrades.length > 0) {
        stats.averageGrade = Math.round((allGrades.reduce((sum, grade) => sum + grade, 0) / allGrades.length) * 100) / 100;
        stats.highestGrade = Math.max(...allGrades);
        stats.lowestGrade = Math.min(...allGrades);
      }
      
      console.log('📊 [STUDENT_GRADES] Statistiques calculées:', stats);
      return { success: true, data: stats, error: null };
    } catch (error) {
      console.error('❌ [STUDENT_GRADES] Erreur calcul statistiques:', error);
      return { success: false, data: null, error: error.message };
    }
  }

  /**
   * Nettoyer tous les listeners actifs
   */
  cleanup() {
    console.log('🧹 [STUDENT_GRADES] Nettoyage de tous les listeners notes');
    
    this.listeners.forEach(({ ref: dbRef, callback }) => {
      off(dbRef, 'value', callback);
    });
    
    this.listeners.clear();
  }
}

// Instance singleton
export const studentGradesRealtimeService = new StudentGradesRealtimeService();
export default studentGradesRealtimeService;
