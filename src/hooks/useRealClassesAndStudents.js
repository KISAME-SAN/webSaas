import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { classesRealtimeService } from '../services/classesRealtimeService';
import { studentsService } from '../lib/firestore';

// Cache global pour éviter les multiples instances
const globalCache = new Map();

/**
 * Hook personnalisé pour récupérer les vraies classes et élèves depuis Firebase
 * Utilisé dans le système de gestion des notes
 * Optimisé avec cache global pour éviter les boucles infinies
 */
export const useRealClassesAndStudents = (userId) => {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const unsubscribeRef = useRef(null);
  const initializationRef = useRef(false);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    // Empêcher les multiples initialisations
    if (initializationRef.current) {
      return;
    }

    // Vérifier le cache global
    const cacheKey = `classes_students_${userId}`;
    if (globalCache.has(cacheKey)) {
      const cachedData = globalCache.get(cacheKey);
      console.log('📋 [REAL_DATA] Utilisation du cache pour userId:', userId);
      setClasses(cachedData.classes);
      setStudents(cachedData.students);
      setLoading(false);
      return;
    }

    console.log('🎓 [REAL_DATA] Initialisation pour userId:', userId);
    initializationRef.current = true;
    
    const initializeData = async () => {
      try {
        setLoading(true);
        setError(null);

        // S'abonner aux classes temps réel
        unsubscribeRef.current = await classesRealtimeService.subscribeToUserClasses(
          userId,
          async (classesData) => {
            console.log('🏫 [REAL_DATA] Classes reçues:', classesData.length);
            
            // Transformer les données pour le format attendu par GradesManagement
            const transformedClasses = classesData.map(cls => ({
              id: cls.id,
              name: cls.name,
              level: cls.level,
              school_year: cls.school_year,
              max_students: cls.max_students,
              student_count: 0, // Sera mis à jour ci-dessous
              created_at: cls.created_at
            }));

            // Récupérer les élèves pour chaque classe
            const studentsData = {};
            
            for (const classItem of classesData) {
              try {
                const { data: classStudents } = await studentsService.getByClassId(classItem.id);
                
                if (classStudents && classStudents.length > 0) {
                  // Transformer les données élèves pour le format attendu
                  studentsData[classItem.id] = classStudents.map(student => ({
                    id: student.id,
                    firstName: student.first_name,
                    lastName: student.last_name,
                    matricule: `STU${String(student.student_number).padStart(3, '0')}`,
                    classId: student.classId,
                    status: student.status || 'active'
                  }));
                  
                  // Mettre à jour le nombre d'élèves dans la classe
                  const classIndex = transformedClasses.findIndex(c => c.id === classItem.id);
                  if (classIndex !== -1) {
                    transformedClasses[classIndex].student_count = classStudents.length;
                  }
                }
              } catch (err) {
                console.error(`❌ [REAL_DATA] Erreur récupération élèves pour classe ${classItem.id}:`, err);
              }
            }

            console.log('👥 [REAL_DATA] Élèves par classe:', Object.keys(studentsData).length);
            
            // Mettre à jour le cache global
            globalCache.set(cacheKey, {
              classes: transformedClasses,
              students: studentsData,
              timestamp: Date.now()
            });
            
            setStudents(studentsData);
            setClasses(transformedClasses);
            setLoading(false);
          }
        );

      } catch (err) {
        console.error('❌ [REAL_DATA] Erreur initialisation:', err);
        setError(err.message);
        setLoading(false);
        initializationRef.current = false;
      }
    };

    initializeData();

    // Cleanup
    return () => {
      if (unsubscribeRef.current) {
        console.log('🧹 [REAL_DATA] Nettoyage abonnement classes');
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      initializationRef.current = false;
    };
  }, [userId]);

  /**
   * Obtenir les élèves d'une classe spécifique
   */
  const getStudentsForClass = useCallback((classId) => {
    return students[classId] || [];
  }, [students]);

  /**
   * Obtenir les noms des classes sous forme de tableau
   * (pour compatibilité avec le format attendu par les périodes)
   */
  const getClassNames = useCallback(() => {
    return classes.map(cls => cls.level);
  }, [classes]);

  /**
   * Obtenir une classe par son nom/niveau
   * Corrigé pour une recherche plus robuste
   */
  const getClassByName = useCallback((className) => {
    if (!className || classes.length === 0) {
      console.log('🔍 [REAL_DATA] Recherche classe impossible:', { className, classesCount: classes.length });
      return null;
    }
    
    const foundClass = classes.find(cls => {
      const match = cls.level === className || cls.name === className;
      return match;
    });
    
    if (!foundClass) {
      console.log('🔍 [REAL_DATA] Classe non trouvée:', className, 'Classes disponibles:', classes.map(c => c.level));
    } else {
      console.log('✅ [REAL_DATA] Classe trouvée:', foundClass.level);
    }
    
    return foundClass;
  }, [classes]);

  /**
   * Obtenir toutes les classes avec leurs élèves
   */
  const getClassesWithStudents = useCallback(() => {
    return classes.map(cls => ({
      ...cls,
      students: getStudentsForClass(cls.id)
    }));
  }, [classes, getStudentsForClass]);

  // Statistiques mémorisées
  const totalClasses = useMemo(() => classes.length, [classes.length]);
  const totalStudents = useMemo(() => {
    return Object.values(students).reduce((total, classStudents) => total + classStudents.length, 0);
  }, [students]);

  return {
    classes,
    students,
    loading,
    error,
    getStudentsForClass,
    getClassNames,
    getClassByName,
    getClassesWithStudents,
    // Statistiques utiles
    totalClasses,
    totalStudents
  };
};
