import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Plus, 
  Calendar, 
  FileText, 
  Users, 
  BookOpen,
  ChevronRight,
  Calculator,
  Clock,
  CheckCircle,
  AlertCircle,
  Save,
  RotateCcw,
  Settings,
  BarChart3,
  Trophy,
  Eye,
  EyeOff,
  Filter,
  Search,
  X,
  Edit3,
  Trash2,
  MoreVertical
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout from '../components/DashboardLayout';
import AddPeriodModal from '../components/AddPeriodModal';
import AddSubjectModal from '../components/AddSubjectModal';
import { gradesRealtimeService } from '../services/gradesRealtimeService';
import { useRealClassesAndStudents } from '../hooks/useRealClassesAndStudents';
import { subjectsRealtimeService } from '../services/subjectsRealtimeService';
import { studentGradesRealtimeService } from '../services/studentGradesRealtimeService';

const GradesManagement = () => {
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState('periods'); // periods, classes, subjects, grades
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [periods, setPeriods] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState({});
  const [gradeTypes, setGradeTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isAddPeriodModalOpen, setIsAddPeriodModalOpen] = useState(false);
  const [isEditPeriodModalOpen, setIsEditPeriodModalOpen] = useState(false);
  const [isAddSubjectModalOpen, setIsAddSubjectModalOpen] = useState(false);
  const [selectedPeriodForEdit, setSelectedPeriodForEdit] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Hook pour récupérer les vraies classes et élèves
  const { 
    classes: realClasses, 
    getStudentsForClass, 
    getClassNames, 
    getClassByName,
    loading: classesLoading 
  } = useRealClassesAndStudents(user?.uid);
  
  // Références pour le nettoyage
  const listenersRef = useRef([]);

  // Chargement des vraies données depuis Firebase
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    console.log('📅 [GRADES_MANAGEMENT] Chargement des périodes pour userId:', user.uid);
    
    // Abonnement temps réel aux périodes
    const unsubscribePeriods = gradesRealtimeService.subscribeToPeriodsUpdates(
      user.uid,
      (periodsData) => {
        console.log('📅 [GRADES_MANAGEMENT] Périodes reçues:', periodsData);
        
        // Transformer les données pour inclure les vraies classes
        const periodsWithClasses = periodsData.map(period => {
          // Si la période n'a pas de classes définies, utiliser toutes les classes disponibles
          const periodClasses = period.classes && period.classes.length > 0 
            ? period.classes 
            : realClasses.map(cls => cls.level) || [];
          
          return {
            ...period,
            classes: periodClasses,
            createdAt: period.created_at ? new Date(period.created_at) : new Date()
          };
        });
        
        setPeriods(periodsWithClasses);
        setLoading(false);
      }
    );

    // Sauvegarder la fonction de nettoyage
    listenersRef.current.push(unsubscribePeriods);

    return () => {
      console.log('🧹 [GRADES_MANAGEMENT] Nettoyage des listeners');
      listenersRef.current.forEach(unsubscribe => {
        if (typeof unsubscribe === 'function') {
          unsubscribe();
        }
      });
      listenersRef.current = [];
    };
  }, [user?.uid]); // Supprimer getClassNames des dépendances

  // Effet pour enrichir les périodes avec les vraies classes quand elles deviennent disponibles
  useEffect(() => {
    if (!user?.uid || !realClasses || realClasses.length === 0 || periods.length === 0) {
      return;
    }

    console.log('🔄 [GRADES_MANAGEMENT] Enrichissement des périodes avec realClasses:', {
      realClassesCount: realClasses.length,
      periodsCount: periods.length,
      classNames: realClasses.map(c => c.level)
    });

    // Vérifier si les périodes ont déjà des classes définies correctement
    const needsEnrichment = periods.some(period => 
      !period.classes || period.classes.length === 0
    );

    if (needsEnrichment) {
      console.log('⚡ [GRADES_MANAGEMENT] Certaines périodes manquent de classes, enrichissement nécessaire');
      
      const enrichedPeriods = periods.map(period => {
        // Si la période n'a pas de classes définies, utiliser toutes les classes disponibles
        const periodClasses = period.classes && period.classes.length > 0 
          ? period.classes 
          : realClasses.map(cls => cls.level);
        
        console.log('📅 [GRADES_MANAGEMENT] Période enrichie:', {
          periodName: period.name,
          beforeClasses: period.classes?.length || 0,
          afterClasses: periodClasses.length
        });
        
        return {
          ...period,
          classes: periodClasses
        };
      });
      
      setPeriods(enrichedPeriods);
      console.log('✅ [GRADES_MANAGEMENT] Périodes enrichies avec classes réelles');
    } else {
      console.log('ℹ️ [GRADES_MANAGEMENT] Périodes déjà correctement enrichies');
    }
  }, [realClasses, periods.length, user?.uid]); // Déclencher quand realClasses change

  // Navigation functions
  const navigateToClasses = (period) => {
    setSelectedPeriod(period);
    setCurrentView('classes');
  };

  const navigateToSubjects = (className) => {
    setSelectedClass(className);
    setCurrentView('subjects');
    loadSubjectsForClass(className);
  };

  const navigateToGrades = (subject) => {
    setSelectedSubject(subject);
    setCurrentView('grades');
    loadGradesForSubject(subject);
  };

  const navigateBack = () => {
    switch (currentView) {
      case 'classes':
        setCurrentView('periods');
        setSelectedPeriod(null);
        break;
      case 'subjects':
        setCurrentView('classes');
        setSelectedClass(null);
        break;
      case 'grades':
        setCurrentView('subjects');
        setSelectedSubject(null);
        break;
      default:
        break;
    }
  };

  // Data loading functions
  const loadSubjectsForClass = async (className) => {
    if (!user?.uid) return;
    
    try {
      console.log('📚 [GRADES_MANAGEMENT] Chargement matières pour classe:', className);
      setLoading(true);
      
      // Attendre que les classes soient chargées si nécessaire
      if (classesLoading) {
        console.log('⏳ [GRADES_MANAGEMENT] Attente du chargement des classes pour les matières...');
        setTimeout(() => loadSubjectsForClass(className), 1000);
        return;
      }
      
      // Récupérer les vraies matières depuis Firebase
      const result = await subjectsRealtimeService.getSubjectsByClass(user.uid, className);
      
      if (result.success) {
        // Enrichir les matières avec les données d'élèves
        const classData = getClassByName(className);
        const classStudents = classData ? getStudentsForClass(classData.id) : [];
        const studentCount = classStudents.length;
        
        const enrichedSubjects = result.data.map(subject => ({
          ...subject,
          studentCount,
          gradesEntered: 0, // À calculer depuis les notes sauvegardées
          averageGrade: 0, // À calculer depuis les notes sauvegardées
          status: subject.status || 'Pas commencé',
          createdAt: new Date(subject.created_at),
          lastUpdate: new Date(subject.updated_at || subject.created_at)
        }));
        
        setSubjects(enrichedSubjects);
        console.log('✅ [GRADES_MANAGEMENT] Matières chargées:', enrichedSubjects.length);
      } else {
        console.error('❌ [GRADES_MANAGEMENT] Erreur chargement matières:', result.error);
        setSubjects([]);
      }
    } catch (error) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur lors du chargement des matières:', error);
      setSubjects([]);
    } finally {
      setLoading(false);
    }
  };

  const loadGradesForSubject = async (subject) => {
    if (!user?.uid || !selectedClass) {
      console.error('❌ [GRADES_MANAGEMENT] Données manquantes pour le chargement des notes');
      return;
    }

    try {
      setLoading(true);
      console.log('📊 [GRADES_MANAGEMENT] Chargement des notes pour:', subject.name, 'classe:', selectedClass);
      
      // Attendre que les classes soient chargées si nécessaire
      if (classesLoading) {
        console.log('⏳ [GRADES_MANAGEMENT] Attente du chargement des classes...');
        // Retry après un délai
        setTimeout(() => loadGradesForSubject(subject), 1000);
        return;
      }
      
      // Define grade types based on class and period
      const getGradeTypesForClass = (className) => {
        const isPrimary = ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'].includes(className);
        const isExam = selectedPeriod?.type === 'examen';

        if (isExam) {
          return [{ id: 'note', name: 'Note', coefficient: 1, color: 'blue' }];
        }

        if (isPrimary) {
          return [{ id: 'composition', name: 'Composition', coefficient: 1, color: 'green' }];
        } else {
          const baseTypes = [
            { id: 'devoir1', name: 'Devoir 1', coefficient: 1, color: 'orange' },
            { id: 'devoir2', name: 'Devoir 2', coefficient: 1, color: 'orange' },
            { id: 'composition', name: 'Composition', coefficient: 2, color: 'green' }
          ];

          if (showAdvancedOptions) {
            baseTypes.push(
              { id: 'devoir3', name: 'Devoir 3', coefficient: 1, color: 'orange' },
              { id: 'devoir4', name: 'Devoir 4', coefficient: 1, color: 'orange' }
            );
          }

          return baseTypes;
        }
      };

      const types = getGradeTypesForClass(selectedClass);
      setGradeTypes(types);

      // Récupérer les vrais élèves de la classe avec vérification
      const classData = getClassByName(selectedClass);
      if (!classData) {
        console.error('❌ [GRADES_MANAGEMENT] Classe non trouvée:', selectedClass, 'Classes disponibles:', realClasses.map(c => c.level));
        setStudents([]);
        setGrades({});
        setError(`Classe "${selectedClass}" non trouvée. Veuillez actualiser la page.`);
        return;
      }

      const realStudents = getStudentsForClass(classData.id);
      console.log('👥 [GRADES_MANAGEMENT] Élèves trouvés:', realStudents.length);
      
      // Transformer les données d'élèves pour correspondre au format attendu
      const formattedStudents = realStudents.map(student => ({
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        matricule: student.matricule || `MAT${student.id.slice(-4)}`
      }));
      
      setStudents(formattedStudents);

      // Charger les notes existantes depuis Firebase
      try {
        const gradesResult = await studentGradesRealtimeService.getClassGrades(
          user.uid,
          selectedClass,
          subject.id,
          selectedPeriod?.id
        );
        
        if (gradesResult.success && gradesResult.data) {
          console.log('✅ [GRADES_MANAGEMENT] Notes chargées:', Object.keys(gradesResult.data).length, 'élèves');
          setGrades(gradesResult.data);
        } else {
          console.log('ℹ️ [GRADES_MANAGEMENT] Aucune note trouvée, initialisation vide');
          setGrades({});
        }
      } catch (gradesError) {
        console.error('❌ [GRADES_MANAGEMENT] Erreur chargement notes:', gradesError);
        setGrades({});
      }
      
    } catch (error) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur lors du chargement des données:', error);
      setStudents([]);
      setGrades({});
    } finally {
      setLoading(false);
    }
  };

  // Handler functions
  const handleAddPeriod = async (newPeriod) => {
    if (!user?.uid) {
      setError('Utilisateur non connecté');
      return;
    }

    try {
      setError('');
      setSuccess('');
      console.log('📅 [GRADES_MANAGEMENT] Création période:', newPeriod);
      
      // Ajouter les classes disponibles si non spécifiées
      const periodData = {
        ...newPeriod,
        classes: newPeriod.classes && newPeriod.classes.length > 0 
          ? newPeriod.classes 
          : getClassNames(),
        status: 'active'
      };
      
      const result = await gradesRealtimeService.createPeriod(user.uid, periodData);
      
      if (!result.success) {
        throw new Error(result.error);
      }
      
      console.log('✅ [GRADES_MANAGEMENT] Période créée avec succès');
      setSuccess('Période créée avec succès !');
      setIsAddPeriodModalOpen(false);
      
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur création période:', err);
      setError(`Erreur lors de la création de la période: ${err.message}`);
    }
  };

  const handleEditPeriod = async (updatedPeriod) => {
    if (!user?.uid || !selectedPeriodForEdit) {
      setError('Données invalides pour la modification');
      return;
    }

    try {
      setError('');
      setSuccess('');
      console.log('📅 [GRADES_MANAGEMENT] Modification période:', updatedPeriod);
      
      const periodData = {
        ...updatedPeriod,
        classes: updatedPeriod.classes && updatedPeriod.classes.length > 0 
          ? updatedPeriod.classes 
          : getClassNames()
      };
      
      const result = await gradesRealtimeService.updatePeriod(
        user.uid, 
        selectedPeriodForEdit.id, 
        periodData
      );
      
      if (!result.success) {
        throw new Error(result.error);
      }
      
      console.log('✅ [GRADES_MANAGEMENT] Période modifiée avec succès');
      setSuccess('Période modifiée avec succès !');
      setIsEditPeriodModalOpen(false);
      setSelectedPeriodForEdit(null);
      
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur modification période:', err);
      setError(`Erreur lors de la modification de la période: ${err.message}`);
    }
  };

  const handleDeletePeriod = async (period) => {
    if (!user?.uid) {
      setError('Utilisateur non connecté');
      return;
    }

    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer la période "${period.name}" ? Cette action est irréversible.`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      console.log('📅 [GRADES_MANAGEMENT] Suppression période:', period.id);
      
      const result = await gradesRealtimeService.deletePeriod(user.uid, period.id);
      
      if (!result.success) {
        throw new Error(result.error);
      }
      
      console.log('✅ [GRADES_MANAGEMENT] Période supprimée avec succès');
      setSuccess('Période supprimée avec succès !');
      
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur suppression période:', err);
      setError(`Erreur lors de la suppression de la période: ${err.message}`);
    }
  };

  const openEditPeriodModal = (period) => {
    setSelectedPeriodForEdit(period);
    setIsEditPeriodModalOpen(true);
  };

  const handleAddSubject = async (newSubject) => {
    if (!user?.uid || !selectedClass) {
      setError('Données invalides pour la création de la matière');
      return;
    }

    try {
      setError('');
      setSuccess('');
      console.log('📚 [GRADES_MANAGEMENT] Création matière:', newSubject);
      
      const subjectData = {
        ...newSubject,
        class_name: selectedClass,
        status: 'active'
      };
      
      const result = await subjectsRealtimeService.createSubject(user.uid, subjectData);
      
      if (!result.success) {
        throw new Error(result.error);
      }
      
      console.log('✅ [GRADES_MANAGEMENT] Matière créée avec succès');
      setSuccess('Matière créée avec succès !');
      setIsAddSubjectModalOpen(false);
      
      // Recharger les matières de la classe
      await loadSubjectsForClass(selectedClass);
      
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur création matière:', err);
      setError(`Erreur lors de la création de la matière: ${err.message}`);
    }
  };

  const handleGradeChange = (studentId, gradeType, value) => {
    if (value === '') {
      setGrades(prev => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          [gradeType]: undefined
        }
      }));
      return;
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 0 || numValue > 20) {
      return;
    }

    setGrades(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [gradeType]: numValue
      }
    }));
  };

  const handleSaveGrades = async () => {
    if (!user?.uid || !selectedSubject || !selectedPeriod || !selectedClass) {
      setError('Données manquantes pour la sauvegarde');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      console.log('💾 [GRADES_MANAGEMENT] Sauvegarde des notes pour:', selectedSubject.name);
      console.log('💾 [GRADES_MANAGEMENT] Notes à sauvegarder:', grades);
      
      // Filtrer les notes pour ne pas inclure les valeurs undefined
      const cleanGrades = {};
      for (const [studentId, studentGrades] of Object.entries(grades)) {
        const cleanStudentGrades = {};
        for (const [gradeType, grade] of Object.entries(studentGrades || {})) {
          if (grade !== undefined && grade !== null && grade !== '') {
            cleanStudentGrades[gradeType] = grade;
          }
        }
        if (Object.keys(cleanStudentGrades).length > 0) {
          cleanGrades[studentId] = cleanStudentGrades;
        }
      }
      
      console.log('💾 [GRADES_MANAGEMENT] Notes nettoyées:', cleanGrades);
      
      // Préparer les données pour la sauvegarde de classe
      const classGradeData = {
        subjectId: selectedSubject.id,
        periodId: selectedPeriod.id,
        className: selectedClass,
        allGrades: cleanGrades
      };
      
      // Sauvegarder dans Firebase en utilisant la méthode correcte
      const result = await studentGradesRealtimeService.saveClassGrades(
        user.uid,
        classGradeData
      );
      
      if (!result.success) {
        throw new Error(result.error);
      }
      
      console.log('✅ [GRADES_MANAGEMENT] Notes sauvegardées avec succès');
      setSuccess(`Notes sauvegardées avec succès ! ${result.data.saved} élèves mis à jour.`);
      
      // Masquer le message de succès après 3 secondes
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (error) {
      console.error('❌ [GRADES_MANAGEMENT] Erreur lors de la sauvegarde:', error);
      setError(`Erreur lors de la sauvegarde: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Utility functions
  const calculateStudentAverage = (studentId) => {
    const studentGrades = grades[studentId] || {};
    let totalPoints = 0;
    let totalCoefficients = 0;

    gradeTypes.forEach(type => {
      const grade = studentGrades[type.id];
      if (grade !== undefined && grade !== null) {
        totalPoints += grade * type.coefficient;
        totalCoefficients += type.coefficient;
      }
    });

    return totalCoefficients > 0 ? Math.round((totalPoints / totalCoefficients) * 100) / 100 : null;
  };

  const calculateClassAverage = () => {
    const averages = students.map(student => calculateStudentAverage(student.id)).filter(avg => avg !== null);
    if (averages.length === 0) return null;
    const sum = averages.reduce((acc, avg) => acc + avg, 0);
    return Math.round((sum / averages.length) * 100) / 100;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Complété':
      case 'completed':
        return 'text-green-600 bg-green-100 border-green-200';
      case 'En cours':
      case 'active':
        return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'Pas commencé':
      case 'upcoming':
        return 'text-gray-600 bg-gray-100 border-gray-200';
      default:
        return 'text-blue-600 bg-blue-100 border-blue-200';
    }
  };

  const getGradeColor = (grade) => {
    if (grade >= 16) return 'text-green-600 bg-green-50 border-green-200';
    if (grade >= 14) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (grade >= 12) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (grade >= 10) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getTypeColor = (colorName) => {
    const colors = {
      blue: 'bg-blue-100 text-blue-800 border-blue-300',
      green: 'bg-green-100 text-green-800 border-green-300',
      orange: 'bg-orange-100 text-orange-800 border-orange-300',
      purple: 'bg-purple-100 text-purple-800 border-purple-300'
    };
    return colors[colorName] || colors.blue;
  };

  // Get title and subtitle based on current view
  const getViewTitle = () => {
    switch (currentView) {
      case 'periods':
        return 'Gestion des Notes';
      case 'classes':
        return selectedPeriod?.name || 'Période';
      case 'subjects':
        return `Classe de ${selectedClass}`;
      case 'grades':
        return selectedSubject?.name || 'Matière';
      default:
        return 'Gestion des Notes';
    }
  };

  const getViewSubtitle = () => {
    switch (currentView) {
      case 'periods':
        return `${periods.length} période${periods.length > 1 ? 's' : ''} créée${periods.length > 1 ? 's' : ''}`;
      case 'classes':
        return `${selectedPeriod?.classes?.length || 0} classe${(selectedPeriod?.classes?.length || 0) > 1 ? 's' : ''} • ${selectedPeriod?.type}`;
      case 'subjects':
        return `${selectedPeriod?.name || ''} • ${subjects.length} matière${subjects.length > 1 ? 's' : ''}`;
      case 'grades':
        return `Classe de ${selectedClass} • ${selectedPeriod?.name} • Coefficient ${selectedSubject?.coefficient}`;
      default:
        return '';
    }
  };

  const getHeaderActions = () => {
    switch (currentView) {
      case 'periods':
        return (
          <motion.button
            onClick={() => setIsAddPeriodModalOpen(true)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-gradient-to-r from-violet-500 to-purple-600 text-white px-6 py-3 rounded-2xl font-medium shadow-lg hover:shadow-xl transition-all duration-200 flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Nouvelle période</span>
          </motion.button>
        );
      case 'classes':
        return (
          <motion.button
            onClick={navigateBack}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
        );
      case 'subjects':
        return (
          <div className="flex items-center space-x-4">
            <motion.button
              onClick={navigateBack}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </motion.button>
            <motion.button
              onClick={() => setIsAddSubjectModalOpen(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-3 rounded-2xl font-medium shadow-lg hover:shadow-xl transition-all duration-200 flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Ajouter une matière</span>
            </motion.button>
          </div>
        );
      case 'grades':
        return (
          <div className="flex items-center space-x-4">
            <motion.button
              onClick={navigateBack}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </motion.button>
            <motion.button
              onClick={handleSaveGrades}
              disabled={saving}
              whileHover={{ scale: saving ? 1 : 1.02 }}
              whileTap={{ scale: saving ? 1 : 0.98 }}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Sauvegarde...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Sauvegarder</span>
                </>
              )}
            </motion.button>
          </div>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Chargement..." subtitle="">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout 
      title={getViewTitle()}
      subtitle={getViewSubtitle()}
      headerActions={getHeaderActions()}
    >
      <div>
        {/* Messages de feedback */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center space-x-3"
            >
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span className="text-red-800 font-medium">{error}</span>
              <button 
                onClick={() => setError('')}
                className="ml-auto text-red-500 hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center space-x-3"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
                className="w-5 h-5 text-green-500 flex-shrink-0"
              >
                ✓
              </motion.div>
              <span className="text-green-800 font-medium">{success}</span>
              <button 
                onClick={() => setSuccess('')}
                className="ml-auto text-green-500 hover:text-green-700"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence mode="wait">
          {/* Periods View */}
          {currentView === 'periods' && (
            <PeriodsView 
              key="periods"
              periods={periods}
              onPeriodClick={navigateToClasses}
              onEditPeriod={openEditPeriodModal}
              onDeletePeriod={handleDeletePeriod}
              getStatusColor={getStatusColor}
            />
          )}

          {/* Classes View */}
          {currentView === 'classes' && (
            <ClassesView 
              key="classes"
              period={selectedPeriod}
              onClassClick={navigateToSubjects}
            />
          )}

          {/* Subjects View */}
          {currentView === 'subjects' && (
            <SubjectsView 
              key="subjects"
              subjects={subjects}
              onSubjectClick={navigateToGrades}
              getStatusColor={getStatusColor}
            />
          )}

          {/* Grades View */}
          {currentView === 'grades' && (
            <GradesView 
              key="grades"
              subject={selectedSubject}
              students={students}
              grades={grades}
              gradeTypes={gradeTypes}
              selectedClass={selectedClass}
              selectedPeriod={selectedPeriod}
              showAdvancedOptions={showAdvancedOptions}
              setShowAdvancedOptions={setShowAdvancedOptions}
              onGradeChange={handleGradeChange}
              calculateStudentAverage={calculateStudentAverage}
              calculateClassAverage={calculateClassAverage}
              getGradeColor={getGradeColor}
              getTypeColor={getTypeColor}
            />
          )}
        </AnimatePresence>

        {/* Modals */}
        <AddPeriodModal
          isOpen={isAddPeriodModalOpen}
          onClose={() => setIsAddPeriodModalOpen(false)}
          onSubmit={handleAddPeriod}
        />

        <AddPeriodModal
          isOpen={isEditPeriodModalOpen}
          onClose={() => {
            setIsEditPeriodModalOpen(false);
            setSelectedPeriodForEdit(null);
          }}
          onSubmit={handleEditPeriod}
          editMode={true}
          initialData={selectedPeriodForEdit}
        />

        <AddSubjectModal
          isOpen={isAddSubjectModalOpen}
          onClose={() => setIsAddSubjectModalOpen(false)}
          onSubmit={handleAddSubject}
          className={selectedClass}
        />
      </div>
    </DashboardLayout>
  );
};

// Periods View Component
const PeriodsView = ({ periods, onPeriodClick, onEditPeriod, onDeletePeriod, getStatusColor }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.3 }}
    className="space-y-6"
  >
    {/* Statistics */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
            <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{periods.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Périodes totales</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {periods.filter(p => p.status === 'active').length}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Périodes actives</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
            <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {periods.reduce((acc, p) => acc + (p.classes?.length || 0), 0)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Classes couvertes</p>
          </div>
        </div>
      </div>
    </div>

    {/* Periods List */}
    {periods.length === 0 ? (
      <div className="text-center py-16">
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-violet-100 to-purple-100 rounded-full flex items-center justify-center">
          <Calendar className="w-12 h-12 text-violet-600" />
        </div>
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
          Aucune période créée
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
          Commencez par créer une période (semestre ou examen) pour organiser la saisie des notes.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {periods.map((period, index) => (
            <motion.div
              key={period.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg hover:shadow-xl transition-all duration-300 p-6 border border-gray-100 dark:border-gray-700 group relative"
            >
              {/* Boutons d'action (visibles au hover) */}
              <div className="absolute top-4 right-4 flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <motion.button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditPeriod(period);
                  }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </motion.button>
                <motion.button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePeriod(period);
                  }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </motion.button>
              </div>

              <div className="flex items-start justify-between mb-4 cursor-pointer" onClick={() => onPeriodClick(period)}>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg">
                  {period.type === 'semestre' ? (
                    <Calendar className="w-6 h-6" />
                  ) : (
                    <FileText className="w-6 h-6" />
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(period.status)}`}>
                    {period.status === 'active' ? 'Actif' : period.status === 'completed' ? 'Terminé' : 'À venir'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                </div>
              </div>

              <div className="cursor-pointer" onClick={() => onPeriodClick(period)}>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-violet-600 transition-colors">
                  {period.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 capitalize">
                  {period.type}
                </p>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Classes</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {period.classes?.length || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Créée le</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {period.createdAt.toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-700 mt-4">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Cliquer pour voir les classes
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    )}
  </motion.div>
);

// Classes View Component
const ClassesView = ({ period, onClassClick }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.3 }}
    className="space-y-6"
  >
    {/* Period Info */}
    <div className="bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-3xl p-6">
      <div className="flex items-center space-x-4">
        <div className="p-3 bg-white/20 rounded-2xl">
          {period.type === 'semestre' ? (
            <Calendar className="w-8 h-8" />
          ) : (
            <FileText className="w-8 h-8" />
          )}
        </div>
        <div>
          <h2 className="text-2xl font-bold">{period.name}</h2>
          <p className="opacity-90 capitalize">{period.type} • {period.classes?.length} classes</p>
        </div>
      </div>
    </div>

    {/* Classes Grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <AnimatePresence>
        {period.classes?.map((className, index) => (
          <motion.div
            key={className}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 p-6 border border-gray-100 dark:border-gray-700 cursor-pointer group"
            onClick={() => onClassClick(className)}
          >
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-indigo-600 transition-colors">
                Classe de {className}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                32 élèves • 8 matières
              </p>
              <div className="flex items-center justify-center space-x-1">
                <span className="text-xs text-gray-500 dark:text-gray-400">Voir les matières</span>
                <ChevronRight className="w-3 h-3 text-gray-400 group-hover:text-gray-600 transition-colors" />
              </div>
            </div>
          </motion.div>
        )) || []}
      </AnimatePresence>
    </div>
  </motion.div>
);

// Subjects View Component
const SubjectsView = ({ subjects, onSubjectClick, getStatusColor }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.3 }}
    className="space-y-6"
  >
    {/* Statistics */}
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
            <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{subjects.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Matières</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {subjects.filter(s => s.status === 'Complété').length}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Complétées</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
            <Calculator className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {subjects.reduce((sum, s) => sum + s.coefficient, 0)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Coeff. total</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl">
            <Users className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">32</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Élèves</p>
          </div>
        </div>
      </div>
    </div>

    {/* Subjects List */}
    {subjects.length === 0 ? (
      <div className="text-center py-16">
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center">
          <BookOpen className="w-12 h-12 text-indigo-600" />
        </div>
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
          Aucune matière créée
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
          Commencez par ajouter les matières pour cette classe afin de pouvoir saisir les notes.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AnimatePresence>
          {subjects.map((subject, index) => {
            const progressPercentage = Math.round((subject.gradesEntered / subject.studentCount) * 100);

            return (
              <motion.div
                key={subject.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg hover:shadow-xl transition-all duration-300 p-6 border border-gray-100 dark:border-gray-700 cursor-pointer group"
                onClick={() => onSubjectClick(subject)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(subject.status)}`}>
                      {subject.status}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-indigo-600 transition-colors">
                    {subject.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Coefficient {subject.coefficient}
                  </p>
                  
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Notes saisies</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {subject.gradesEntered}/{subject.studentCount}
                      </span>
                    </div>
                    {subject.averageGrade > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Moyenne</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {subject.averageGrade}/20
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-600 dark:text-gray-400">Progression</span>
                      <span className="font-medium text-gray-900 dark:text-white">{progressPercentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercentage}%` }}
                        transition={{ duration: 0.8, delay: index * 0.1 }}
                        className={`h-2 rounded-full bg-gradient-to-r ${
                          progressPercentage >= 100 
                            ? 'from-green-500 to-emerald-600' 
                            : progressPercentage >= 50
                            ? 'from-yellow-500 to-orange-600'
                            : progressPercentage > 0
                            ? 'from-orange-500 to-red-600'
                            : 'from-gray-400 to-gray-500'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Cliquer pour saisir les notes
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    )}
  </motion.div>
);

// Grades View Component
const GradesView = ({ 
  subject, 
  students, 
  grades, 
  gradeTypes, 
  selectedClass,
  selectedPeriod,
  showAdvancedOptions, 
  setShowAdvancedOptions, 
  onGradeChange, 
  calculateStudentAverage, 
  calculateClassAverage, 
  getGradeColor, 
  getTypeColor 
}) => {
  const classAverage = calculateClassAverage();
  const completionPercentage = () => {
    let totalGrades = 0;
    let enteredGrades = 0;
    
    students.forEach(student => {
      gradeTypes.forEach(type => {
        totalGrades++;
        if (grades[student.id]?.[type.id] !== undefined) {
          enteredGrades++;
        }
      });
    });

    return totalGrades > 0 ? Math.round((enteredGrades / totalGrades) * 100) : 0;
  };

  const completion = completionPercentage();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{students.length}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Élèves</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{completion}%</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Complété</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
              <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {classAverage ? `${classAverage}/20` : '--'}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Moyenne</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl">
              <Calculator className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{gradeTypes.length}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Types de notes</p>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Options */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {!['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'].includes(selectedClass) && selectedPeriod?.type !== 'examen' && (
            <motion.button
              onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <Settings className="w-4 h-4" />
              <span className="text-sm">
                {showAdvancedOptions ? 'Masquer' : 'Afficher'} devoirs supplémentaires
              </span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Grades Table */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-900 dark:text-white w-64">
                  Élève
                </th>
                {gradeTypes.map((type) => (
                  <th key={type.id} className="px-4 py-4 text-center text-sm font-medium text-gray-900 dark:text-white min-w-32">
                    <div className="flex flex-col items-center space-y-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getTypeColor(type.color)}`}>
                        {type.name}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Coeff. {type.coefficient}
                      </span>
                    </div>
                  </th>
                ))}
                <th className="px-6 py-4 text-center text-sm font-medium text-gray-900 dark:text-white w-32">
                  Moyenne
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {students.map((student, index) => {
                const studentAverage = calculateStudentAverage(student.id);
                
                return (
                  <motion.tr
                    key={student.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {student.matricule}
                        </p>
                      </div>
                    </td>
                    
                    {gradeTypes.map((type) => (
                      <td key={type.id} className="px-4 py-4">
                        <div className="flex justify-center">
                          <input
                            type="number"
                            min="0"
                            max="20"
                            step="0.25"
                            value={grades[student.id]?.[type.id] || ''}
                            onChange={(e) => onGradeChange(student.id, type.id, e.target.value)}
                            className="w-20 px-3 py-2 text-center text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="--"
                          />
                        </div>
                      </td>
                    ))}
                    
                    <td className="px-6 py-4">
                      <div className="flex justify-center">
                        {studentAverage !== null ? (
                          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getGradeColor(studentAverage)}`}>
                            {studentAverage}/20
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">--</span>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-200 dark:border-blue-800">
          <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
            Instructions de saisie
          </h3>
          <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
            <li>• Notes sur 20 points</li>
            <li>• Utilisez des décimales (ex: 15.5)</li>
            <li>• Laissez vide si l'élève était absent</li>
            <li>• La moyenne est calculée automatiquement</li>
          </ul>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-2xl border border-green-200 dark:border-green-800">
          <h3 className="text-sm font-medium text-green-900 dark:text-green-100 mb-2">
            Échelle de notation
          </h3>
          <div className="text-sm text-green-700 dark:text-green-300 space-y-1">
            <div className="flex items-center justify-between">
              <span>16 - 20 : Très bien</span>
              <div className="w-4 h-4 bg-green-500 rounded"></div>
            </div>
            <div className="flex items-center justify-between">
              <span>14 - 15.75 : Bien</span>
              <div className="w-4 h-4 bg-blue-500 rounded"></div>
            </div>
            <div className="flex items-center justify-between">
              <span>12 - 13.75 : Assez bien</span>
              <div className="w-4 h-4 bg-orange-500 rounded"></div>
            </div>
            <div className="flex items-center justify-between">
              <span>10 - 11.75 : Passable</span>
              <div className="w-4 h-4 bg-yellow-500 rounded"></div>
            </div>
            <div className="flex items-center justify-between">
              <span>0 - 9.75 : Insuffisant</span>
              <div className="w-4 h-4 bg-red-500 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default GradesManagement;
