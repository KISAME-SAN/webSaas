import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  Users, 
  UserCheck,
  UserX,
  User,
  Calendar,
  Search,
  Filter,
  X,
  Save,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Heart,
  GraduationCap,
  MapPinIcon,
  Grid3X3,
  List,
  Eye,
  MoreHorizontal
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { studentsService, classesService } from '../lib/firestore';
import { studentsRealtimeService } from '../services/studentsRealtimeService';
import DashboardLayout from '../components/DashboardLayout';
import StudentTableView from '../components/StudentTableView';

const StudentManagement = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' ou 'table'

  // Status options
  const statusOptions = [
    { value: 'active', label: 'Actif', color: 'green' },
    { value: 'inactive', label: 'Inactif', color: 'gray' },
    { value: 'graduated', label: 'Diplômé', color: 'blue' },
    { value: 'transferred', label: 'Transféré', color: 'yellow' }
  ];

  // Gender options (alignés avec l'inscription)
  const genderOptions = ['M', 'F', 'Autre'];

  // Formulaire pour créer/modifier un élève (mêmes champs que l'inscription)
  const [formData, setFormData] = useState({
    // Informations élève
    first_name: '',
    last_name: '',
    date_of_birth: '',
    place_of_birth: '',
    gender: '',
    class_id: '',

    // Coordonnées élève
    address: '',
    student_phone: '',
    student_email: '',

    // Parents
    parent1_first_name: '',
    parent1_last_name: '',
    parent1_relationship: 'père',
    parent1_phone: '',
    parent1_email: '',
    parent2_first_name: '',
    parent2_last_name: '',
    parent2_relationship: 'mère',
    parent2_phone: '',
    parent2_email: '',

    // Médical
    medical_notes: '',
    allergies: '',

    // Divers (utilisé ailleurs mais pas affiché ici)
    status: 'active'
  });

  // Charger les classes une seule fois au montage
  useEffect(() => {
    if (user) {
      fetchClasses();
    }
  }, [user]);

  // Abonnement temps réel aux élèves (séparé du chargement des classes)
  useEffect(() => {
    if (!user) return;

    console.log('👨‍🎓 [DEBUG] Configuration de l\'abonnement temps réel pour userId:', user.uid);
    
    // Fonction pour traiter les mises à jour temps réel
    const handleStudentsUpdate = async (studentsData) => {
      try {
        console.log('👨‍🎓 [DEBUG] Mise à jour temps réel élèves reçue:', studentsData);
        
        // Enrichir avec les données de classe
        const enrichedStudents = await Promise.all(
          studentsData.map(async (student) => {
            if (student.classId) {
              // Récupérer les infos de la classe depuis le state local ou Firestore
              const classInfo = classes.find(c => c.id === student.classId) || 
                await classesService.getByUserId(user.uid).then(result => 
                  result.data?.find(c => c.id === student.classId)
                );
              
              return {
                ...student,
                class: classInfo ? {
                  id: classInfo.id,
                  name: classInfo.name,
                  level: classInfo.level
                } : null
              };
            }
            return student;
          })
        );
        
        setStudents(enrichedStudents);
        console.log('👨‍🎓 [DEBUG] Élèves avec classes mis à jour:', enrichedStudents);
      } catch (err) {
        console.error('❌ Erreur lors de l\'enrichissement des élèves:', err);
        setError('Erreur lors de la mise à jour des élèves');
      }
    };

    // Initialiser l'abonnement temps réel
    const initializeRealtimeConnection = async () => {
      try {
        setLoading(true);
        
        // S'abonner aux mises à jour temps réel des élèves
        const unsubscribe = await studentsRealtimeService.subscribeToUserStudents(
          user.uid, 
          handleStudentsUpdate
        );
        
        return unsubscribe;
      } catch (err) {
        console.error('❌ Erreur lors de l\'initialisation de l\'abonnement temps réel:', err);
        setError('Erreur lors de la connexion temps réel');
      } finally {
        setLoading(false);
      }
    };

    // Lancer l'initialisation et gérer le cleanup
    let unsubscribe;
    initializeRealtimeConnection().then(cleanup => {
      unsubscribe = cleanup;
    });

    return () => {
      if (unsubscribe) {
        console.log('👨‍🎓 [DEBUG] Nettoyage de l\'abonnement temps réel');
        unsubscribe();
      }
    };
  }, [user]); // ✅ CORRIGÉ: Suppression de la dépendance 'classes'

  const fetchClasses = async () => {
    try {
      console.log('🏫 [DEBUG] Récupération des classes pour StudentManagement');
      const { data, error } = await classesService.getByUserId(user.uid);

      if (error) throw new Error(error);
      setClasses(data || []);
      console.log('🏫 [DEBUG] Classes récupérées:', data);
    } catch (err) {
      console.error('❌ Error fetching classes:', err);
    }
  };

  const getNextStudentNumber = async () => {
    try {
      // Récupérer le numéro d'élève le plus élevé pour cet utilisateur
      const existingStudents = await studentsService.getByUserId(user.uid);
      
      if (existingStudents.error) {
        console.error('Error fetching students for number generation:', existingStudents.error);
        return 1;
      }

      const studentNumbers = existingStudents.data?.map(s => s.student_number || 0) || [];
      const maxNumber = studentNumbers.length > 0 ? Math.max(...studentNumbers) : 0;
      
      return maxNumber + 1;
    } catch (err) {
      console.error('Error getting next student number:', err);
      return 1;
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    console.log('🎓 [DEBUG] Creating student with data:', formData);
    console.log('🎓 [DEBUG] User UID:', user?.uid);

    if (!user || !user.uid) {
      setError('Utilisateur non connecté');
      return;
    }

    if (!formData.first_name || !formData.last_name) {
      setError('Le prénom et le nom sont obligatoires');
      return;
    }

    try {
      const nextNumber = await getNextStudentNumber();
      console.log('🎓 [DEBUG] Next student number:', nextNumber);
      
      const studentData = {
        // Informations élève
        first_name: formData.first_name,
        last_name: formData.last_name,
        date_of_birth: formData.date_of_birth || null,
        place_of_birth: formData.place_of_birth || null,
        gender: formData.gender || null,
        classId: formData.class_id || null, // Firebase utilise classId
        address: formData.address || null,

        // Coordonnées élève
        student_phone: formData.student_phone || null,
        student_email: formData.student_email || null,
        // compat héritage
        phone: formData.student_phone || null,
        email: formData.student_email || null,

        // Parents
        parent1_first_name: formData.parent1_first_name || null,
        parent1_last_name: formData.parent1_last_name || null,
        parent1_relationship: formData.parent1_relationship || null,
        parent1_phone: formData.parent1_phone || null,
        parent1_email: formData.parent1_email || null,
        parent2_first_name: formData.parent2_first_name || null,
        parent2_last_name: formData.parent2_last_name || null,
        parent2_relationship: formData.parent2_relationship || null,
        parent2_phone: formData.parent2_phone || null,
        parent2_email: formData.parent2_email || null,
        parent1_name: formData.parent1_first_name && formData.parent1_last_name ? `${formData.parent1_first_name} ${formData.parent1_last_name}` : null,
        parent2_name: formData.parent2_first_name && formData.parent2_last_name ? `${formData.parent2_first_name} ${formData.parent2_last_name}` : null,

        // Médical
        medical_notes: formData.medical_notes || null,
        allergies: formData.allergies || null,

        // Divers
        userId: user.uid, // Firebase utilise userId
        student_number: nextNumber,
        status: formData.status || 'active',
        enrollment_date: new Date().toISOString() // Date d'inscription
      };

      console.log('🎓 [DEBUG] Creating student with data:', studentData);
      
      // Utiliser le service temps réel pour la création
      const result = await studentsRealtimeService.createStudent(user.uid, studentData);

      console.log('🎓 [DEBUG] Realtime service response:', result);

      if (!result.success) throw new Error(result.error);

      setSuccess('Élève créé avec succès !');
      // Le service temps réel synchronise automatiquement les mises à jour
      setIsCreateModalOpen(false);
      resetForm();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('❌ Full error details:', err);
      setError(`Erreur lors de la création de l'élève: ${err.message}`);
    }
  };

  const handleEditStudent = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      console.log('🎓 [DEBUG] Updating student:', selectedStudent.id, 'with data:', formData);
      
      const updateData = {
        // Informations élève
        first_name: formData.first_name,
        last_name: formData.last_name,
        date_of_birth: formData.date_of_birth || null,
        place_of_birth: formData.place_of_birth || null,
        gender: formData.gender || null,
        classId: formData.class_id || null, // Firebase utilise classId
        address: formData.address || null,

        // Coordonnées élève
        student_phone: formData.student_phone || null,
        student_email: formData.student_email || null,
        // compat héritage
        phone: formData.student_phone || null,
        email: formData.student_email || null,

        // Parents
        parent1_first_name: formData.parent1_first_name || null,
        parent1_last_name: formData.parent1_last_name || null,
        parent1_relationship: formData.parent1_relationship || null,
        parent1_phone: formData.parent1_phone || null,
        parent1_email: formData.parent1_email || null,
        parent2_first_name: formData.parent2_first_name || null,
        parent2_last_name: formData.parent2_last_name || null,
        parent2_relationship: formData.parent2_relationship || null,
        parent2_phone: formData.parent2_phone || null,
        parent2_email: formData.parent2_email || null,
        parent1_name: formData.parent1_first_name && formData.parent1_last_name ? `${formData.parent1_first_name} ${formData.parent1_last_name}` : null,
        parent2_name: formData.parent2_first_name && formData.parent2_last_name ? `${formData.parent2_first_name} ${formData.parent2_last_name}` : null,

        // Médical
        medical_notes: formData.medical_notes || null,
        allergies: formData.allergies || null,

        // Divers
        status: formData.status || 'active',
      };

      // Utiliser le service temps réel pour la modification
      const result = await studentsRealtimeService.updateStudent(
        user.uid, 
        selectedStudent.id, 
        updateData
      );

      if (!result.success) throw new Error(result.error);

      console.log('🎓 [DEBUG] Student updated successfully via realtime service');

      setSuccess('Élève modifié avec succès !');
      // Le service temps réel synchronise automatiquement les mises à jour
      setIsEditModalOpen(false);
      setSelectedStudent(null);
      resetForm();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Erreur lors de la modification de l\'élève');
      console.error('❌ Error updating student:', err);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet élève ?')) return;

    try {
      console.log('🎓 [DEBUG] Deleting student:', studentId);
      
      // Utiliser le service temps réel pour la suppression
      const result = await studentsRealtimeService.deleteStudent(user.uid, studentId);

      if (!result.success) throw new Error(result.error);

      console.log('🎓 [DEBUG] Student deleted successfully via realtime service');

      setSuccess('Élève supprimé avec succès !');
      // Le service temps réel synchronise automatiquement les mises à jour
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Erreur lors de la suppression de l\'élève');
      console.error('❌ Error deleting student:', err);
    }
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setFormData({
      // Informations élève
      first_name: student.first_name || '',
      last_name: student.last_name || '',
      date_of_birth: student.date_of_birth || student.birth_date || '',
      place_of_birth: student.place_of_birth || '',
      gender: student.gender || '',
      class_id: student.classId || student.class_id || '',

      // Coordonnées élève
      address: student.address || '',
      student_phone: student.student_phone || student.phone || '',
      student_email: student.student_email || student.email || '',

      // Parents
      parent1_first_name: student.parent1_first_name || '',
      parent1_last_name: student.parent1_last_name || '',
      parent1_relationship: student.parent1_relationship || 'père',
      parent1_phone: student.parent1_phone || '',
      parent1_email: student.parent1_email || '',
      parent2_first_name: student.parent2_first_name || '',
      parent2_last_name: student.parent2_last_name || '',
      parent2_relationship: student.parent2_relationship || 'mère',
      parent2_phone: student.parent2_phone || '',
      parent2_email: student.parent2_email || '',

      // Médical
      medical_notes: student.medical_notes || '',
      allergies: student.allergies || '',

      // Divers
      status: student.status || 'active',
    });
    setIsEditModalOpen(true);
  };

  const openProfileModal = (student) => {
    setSelectedStudentProfile(student);
    setIsProfileModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      // Informations élève
      first_name: '',
      last_name: '',
      date_of_birth: '',
      place_of_birth: '',
      gender: '',
      class_id: '',

      // Coordonnées élève
      address: '',
      student_phone: '',
      student_email: '',

      // Parents
      parent1_first_name: '',
      parent1_last_name: '',
      parent1_relationship: 'père',
      parent1_phone: '',
      parent1_email: '',
      parent2_first_name: '',
      parent2_last_name: '',
      parent2_relationship: 'mère',
      parent2_phone: '',
      parent2_email: '',

      // Médical
      medical_notes: '',
      allergies: '',

      // Divers
      status: 'active'
    });
  };

  const closeModals = () => {
    setIsCreateModalOpen(false);
    setIsEditModalOpen(false);
    setIsProfileModalOpen(false);
    setSelectedStudent(null);
    setSelectedStudentProfile(null);
    resetForm();
    setError('');
  };

  // Filtrage des élèves
  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.student_number?.toString().includes(searchTerm);
    const matchesClass = !filterClass || (student.classId === filterClass || student.class_id === filterClass);
    const matchesStatus = !filterStatus || student.status === filterStatus;
    return matchesSearch && matchesClass && matchesStatus;
  });

  // Statistiques
  const totalStudents = students.length;
  const activeStudents = students.filter(s => s.status === 'active').length;
  const studentsWithClass = students.filter(s => s.classId || s.class_id).length;

  const getStatusColor = (status) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.color : 'gray';
  };

  const formatStudentNumber = (number) => {
    return String(number).padStart(3, '0');
  };

  const headerActions = (
    <motion.button
      onClick={() => setIsCreateModalOpen(true)}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center space-x-2 bg-gradient-to-r from-primary-500 to-secondary-500 text-white px-4 py-2 rounded-xl font-medium shadow-lg hover:shadow-xl transition-shadow"
    >
      <Plus className="w-4 h-4" />
      <span>Nouvel élève</span>
    </motion.button>
  );

  return (
    <DashboardLayout 
      title="Gestion des Élèves" 
      subtitle="Gérez les élèves de votre établissement"
      headerActions={headerActions}
    >
      {/* Messages de feedback */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-center space-x-3"
          >
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <span className="text-red-800 dark:text-red-200 font-medium">{error}</span>
          </motion.div>
        )}

        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl flex items-center space-x-3"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 0.5 }}
              className="w-5 h-5 text-green-500 flex-shrink-0"
            >
              ✓
            </motion.div>
            <span className="text-green-800 dark:text-green-200 font-medium">{success}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Total Élèves</h3>
              <p className="text-2xl font-bold text-blue-600">{totalStudents}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Élèves Actifs</h3>
              <p className="text-2xl font-bold text-green-600">{activeStudents}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <UserX className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Avec Classe</h3>
              <p className="text-2xl font-bold text-purple-600">{studentsWithClass}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filtres, recherche et contrôle d'affichage */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 mb-8">
        <div className="flex flex-col space-y-4">
          {/* Ligne 1: Recherche et filtres */}
          <div className="flex flex-col lg:flex-row space-y-4 lg:space-y-0 lg:space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Rechercher un élève (nom, prénom, numéro)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="pl-10 pr-8 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white min-w-40"
              >
                <option value="">Toutes les classes</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="pl-4 pr-8 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white min-w-32"
              >
                <option value="">Tous les statuts</option>
                {statusOptions.map(status => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ligne 2: Toggle vue et informations */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Affichage:
              </span>
              <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-xl p-1">
                <motion.button
                  onClick={() => setViewMode('cards')}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    viewMode === 'cards'
                      ? 'bg-white dark:bg-gray-600 text-primary-600 dark:text-primary-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                  <span>Cartes</span>
                </motion.button>
                <motion.button
                  onClick={() => setViewMode('table')}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-gray-600 text-primary-600 dark:text-primary-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100'
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span>Tableau</span>
                </motion.button>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
              <span>{filteredStudents.length} résultat{filteredStudents.length > 1 ? 's' : ''}</span>
              {filteredStudents.length !== students.length && (
                <span>sur {students.length} total</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Liste des élèves */}
      {loading ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-lg border border-gray-100 dark:border-gray-700 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Chargement des élèves...</p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-lg border border-gray-100 dark:border-gray-700 text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            {students.length === 0 ? 'Aucun élève inscrit' : 'Aucun élève trouvé'}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            {students.length === 0 
              ? 'Commencez par inscrire votre premier élève.' 
              : 'Essayez de modifier vos critères de recherche.'}
          </p>
          {students.length === 0 && (
            <motion.button
              onClick={() => setIsCreateModalOpen(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white px-6 py-3 rounded-xl font-medium"
            >
              Inscrire mon premier élève
            </motion.button>
          )}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {viewMode === 'cards' ? (
            <motion.div
              key="cards"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
            >
              {filteredStudents.map((student, index) => (
                <motion.div
                  key={student.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-shadow group"
                >
                  {/* Header de la carte */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center text-white font-bold">
                        {formatStudentNumber(student.student_number)}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors">
                          {student.first_name} {student.last_name}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            getStatusColor(student.status) === 'green' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
                            getStatusColor(student.status) === 'blue' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                            getStatusColor(student.status) === 'yellow' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
                            'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                          }`}>
                            {statusOptions.find(opt => opt.value === student.status)?.label}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <motion.button
                        onClick={() => openProfileModal(student)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                        title="Voir le profil"
                      >
                        <User className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        onClick={() => openEditModal(student)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit3 className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        onClick={() => handleDeleteStudent(student.id)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </div>

                  {/* Informations de l'élève */}
                  <div className="space-y-3">
                    {student.class && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                        <span className="font-medium">Classe:</span>
                        <span className="bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-1 rounded text-xs">
                          {student.class.name} ({student.class.level})
                        </span>
                      </div>
                    )}

                    {(student.birth_date || student.date_of_birth) && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>Né(e) le {new Date(student.birth_date || student.date_of_birth).toLocaleDateString('fr-FR')}</span>
                      </div>
                    )}

                    {student.phone && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span>{student.phone}</span>
                      </div>
                    )}

                    {student.email && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{student.email}</span>
                      </div>
                    )}

                    {student.emergency_contact_name && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                        <Heart className="w-4 h-4 text-red-400" />
                        <span className="truncate">Contact d'urgence: {student.emergency_contact_name}</span>
                      </div>
                    )}
                  </div>

                  {/* Date d'inscription */}
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-600">
                    <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                      <Calendar className="w-3 h-3" />
                      <span>
                        Inscrit le {student.enrollment_date ? new Date(student.enrollment_date).toLocaleDateString('fr-FR') : 'Date inconnue'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <StudentTableView 
              students={filteredStudents}
              onViewProfile={openProfileModal}
              onEdit={openEditModal}
              onDelete={handleDeleteStudent}
              formatStudentNumber={formatStudentNumber}
              statusOptions={statusOptions}
              getStatusColor={getStatusColor}
            />
          )}
        </AnimatePresence>
      )}

      {/* Modal de création */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <StudentModal
            isOpen={isCreateModalOpen}
            onClose={closeModals}
            onSubmit={handleCreateStudent}
            formData={formData}
            setFormData={setFormData}
            classes={classes}
            genderOptions={genderOptions}
            statusOptions={statusOptions}
            title="Inscrire un nouvel élève"
            submitText="Inscrire l'élève"
            error={error}
          />
        )}
      </AnimatePresence>

      {/* Modal d'édition */}
      <AnimatePresence>
        {isEditModalOpen && (
          <StudentModal
            isOpen={isEditModalOpen}
            onClose={closeModals}
            onSubmit={handleEditStudent}
            formData={formData}
            setFormData={setFormData}
            classes={classes}
            genderOptions={genderOptions}
            statusOptions={statusOptions}
            title="Modifier l'élève"
            submitText="Sauvegarder"
            error={error}
          />
        )}
      </AnimatePresence>

      {/* Modal de profil */}
      <AnimatePresence>
        {isProfileModalOpen && selectedStudentProfile && (
          <StudentProfileModal
            isOpen={isProfileModalOpen}
            onClose={closeModals}
            student={selectedStudentProfile}
            classes={classes}
            statusOptions={statusOptions}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

// Composant Modal réutilisable
const StudentModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  formData, 
  setFormData, 
  classes,
  genderOptions,
  statusOptions,
  title, 
  submitText, 
  error 
}) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header fixe */}
        <div className="flex justify-between items-center p-8 pb-6 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <p className="text-red-800 dark:text-red-200 text-sm font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-6" id="student-form">
            {/* Informations de l'élève */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Informations de l'élève</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prénom *</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    required
                    placeholder="Prénom de l'élève"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nom *</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    required
                    placeholder="Nom de l'élève"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date de naissance *</label>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Lieu de naissance</label>
                  <input
                    type="text"
                    name="place_of_birth"
                    value={formData.place_of_birth}
                    onChange={handleChange}
                    placeholder="Ville de naissance"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sexe *</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Classe *</label>
                  <select
                    name="class_id"
                    value={formData.class_id}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Sélectionner une classe</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({cls.level})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Coordonnées de l'élève */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Coordonnées de l'élève</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Adresse *</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="2"
                    required
                    placeholder="Adresse complète"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Téléphone élève</label>
                  <input
                    type="tel"
                    name="student_phone"
                    value={formData.student_phone}
                    onChange={handleChange}
                    placeholder="Numéro de téléphone (optionnel)"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email élève</label>
                  <input
                    type="email"
                    name="student_email"
                    value={formData.student_email}
                    onChange={handleChange}
                    placeholder="Adresse email (optionnel)"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Contact Parent 1 */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Contact Parent 1 *</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prénom *</label>
                  <input
                    type="text"
                    name="parent1_first_name"
                    value={formData.parent1_first_name}
                    onChange={handleChange}
                    required
                    placeholder="Prénom parent 1"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nom *</label>
                  <input
                    type="text"
                    name="parent1_last_name"
                    value={formData.parent1_last_name}
                    onChange={handleChange}
                    required
                    placeholder="Nom parent 1"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Lien de parenté *</label>
                  <select
                    name="parent1_relationship"
                    value={formData.parent1_relationship}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="père">Père</option>
                    <option value="mère">Mère</option>
                    <option value="tuteur">Tuteur</option>
                    <option value="grand-parent">Grand-parent</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Téléphone *</label>
                  <input
                    type="tel"
                    name="parent1_phone"
                    value={formData.parent1_phone}
                    onChange={handleChange}
                    required
                    placeholder="Téléphone parent 1"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email (optionnel)</label>
                  <input
                    type="email"
                    name="parent1_email"
                    value={formData.parent1_email}
                    onChange={handleChange}
                    placeholder="Email parent 1"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Contact Parent 2 (optionnel) */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Contact Parent 2 (optionnel)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prénom</label>
                  <input
                    type="text"
                    name="parent2_first_name"
                    value={formData.parent2_first_name}
                    onChange={handleChange}
                    placeholder="Prénom parent 2"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nom</label>
                  <input
                    type="text"
                    name="parent2_last_name"
                    value={formData.parent2_last_name}
                    onChange={handleChange}
                    placeholder="Nom parent 2"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Lien de parenté</label>
                  <select
                    name="parent2_relationship"
                    value={formData.parent2_relationship}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="mère">Mère</option>
                    <option value="père">Père</option>
                    <option value="tuteur">Tuteur</option>
                    <option value="grand-parent">Grand-parent</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Téléphone</label>
                  <input
                    type="tel"
                    name="parent2_phone"
                    value={formData.parent2_phone}
                    onChange={handleChange}
                    placeholder="Téléphone parent 2"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email (optionnel)</label>
                  <input
                    type="email"
                    name="parent2_email"
                    value={formData.parent2_email}
                    onChange={handleChange}
                    placeholder="Email parent 2"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Informations médicales */}
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Allergies (optionnel)</label>
                  <textarea
                    name="allergies"
                    value={formData.allergies}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Allergies connues..."
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes médicales (optionnel)</label>
                  <textarea
                    name="medical_notes"
                    value={formData.medical_notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Informations médicales importantes..."
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <motion.button
                type="button"
                onClick={onClose}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Annuler
              </motion.button>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-xl font-medium hover:shadow-lg transition-shadow flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>{submitText}</span>
              </motion.button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Composant StudentProfileModal amélioré avec style réseau social
const StudentProfileModal = ({ isOpen, onClose, student, classes, statusOptions }) => {
  const studentClass = classes.find(cls => cls.id === (student.classId || student.class_id));
  const statusOption = statusOptions.find(opt => opt.value === student.status);
  
  // Calculer l'âge
  const calculateAge = (birthDate) => {
    if (!birthDate) return null;
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const age = calculateAge(student.date_of_birth || student.birth_date);

  // Générer les initiales pour l'avatar
  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  // Générer une couleur d'avatar basée sur le nom
  const getAvatarColor = (firstName, lastName) => {
    const colors = [
      'from-pink-500 to-rose-500',
      'from-purple-500 to-indigo-500', 
      'from-blue-500 to-cyan-500',
      'from-green-500 to-emerald-500',
      'from-yellow-500 to-orange-500',
      'from-red-500 to-pink-500'
    ];
    const name = `${firstName}${lastName}`;
    const index = name.length % colors.length;
    return colors[index];
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden flex flex-col"
        style={{
          // Style personnalisé pour le scrollbar
          scrollbarWidth: 'thin',
          scrollbarColor: '#6366f1 #e5e7eb'
        }}
      >
        {/* Header fixe avec style réseau social */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-8 text-white flex-shrink-0">
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            className="absolute top-6 right-6 p-3 text-white/80 hover:text-white hover:bg-white/20 rounded-full transition-all duration-200 backdrop-blur-sm"
          >
            <X className="w-6 h-6" />
          </motion.button>
          
          <div className="flex items-start space-x-8">
            {/* Avatar grande taille style social */}
            <div className="flex-shrink-0">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 300 }}
                className={`w-32 h-32 bg-gradient-to-br ${getAvatarColor(student.first_name, student.last_name)} rounded-full flex items-center justify-center text-4xl font-bold shadow-2xl border-4 border-white/30`}
              >
                {getInitials(student.first_name, student.last_name)}
              </motion.div>
              
              {/* Badge numéro élève */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-3 text-center"
              >
                <span className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-mono font-medium">
                  #{String(student.student_number).padStart(3, '0')}
                </span>
              </motion.div>
            </div>
            
            {/* Infos principales */}
            <div className="flex-1 pt-4">
              <motion.h1 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-4xl font-bold mb-3 leading-tight"
              >
                {student.first_name} {student.last_name}
              </motion.h1>
              
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex flex-wrap items-center gap-4 text-white/90 mb-4"
              >
                {studentClass && (
                  <span className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm px-3 py-2 rounded-full">
                    <GraduationCap className="w-4 h-4" />
                    <span className="font-medium">{studentClass.name} - {studentClass.level}</span>
                  </span>
                )}
                
                {statusOption && (
                  <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                    statusOption.color === 'green' ? 'bg-green-500/90 text-white' :
                    statusOption.color === 'blue' ? 'bg-blue-500/90 text-white' :
                    statusOption.color === 'yellow' ? 'bg-yellow-500/90 text-white' :
                    'bg-gray-500/90 text-white'
                  }`}>
                    {statusOption.label}
                  </span>
                )}
                
                {age && (
                  <span className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm px-3 py-2 rounded-full">
                    <Calendar className="w-4 h-4" />
                    <span className="font-medium">{age} ans</span>
                  </span>
                )}
              </motion.div>
              
              {/* Quick stats */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-white/70 text-sm"
              >
                Inscrit le {student.enrollment_date ? new Date(student.enrollment_date).toLocaleDateString('fr-FR') : 'Date inconnue'}
              </motion.div>
            </div>
          </div>
        </div>

        {/* Contenu scrollable avec scrollbar personnalisée */}
        <div 
          className="flex-1 overflow-y-auto p-8 space-y-8"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#6366f1 #f1f5f9'
          }}
        >
          <style>{`
            .profile-scroll::-webkit-scrollbar {
              width: 8px;
            }
            .profile-scroll::-webkit-scrollbar-track {
              background: #f1f5f9;
              border-radius: 10px;
            }
            .profile-scroll::-webkit-scrollbar-thumb {
              background: linear-gradient(180deg, #6366f1, #8b5cf6);
              border-radius: 10px;
            }
            .profile-scroll::-webkit-scrollbar-thumb:hover {
              background: linear-gradient(180deg, #4f46e5, #7c3aed);
            }
          `}</style>
          
          <div className="profile-scroll grid grid-cols-1 xl:grid-cols-2 gap-8">
            {/* Colonne gauche */}
            <div className="space-y-8">
              {/* Carte Informations personnelles */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-3xl p-8 border border-blue-100 dark:border-blue-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Informations personnelles</h2>
                </div>
                
                <div className="space-y-6">
                  {(student.date_of_birth || student.birth_date) && (
                    <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                        <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">Date de naissance</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">
                          {new Date(student.date_of_birth || student.birth_date).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {student.place_of_birth && (
                    <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                        <MapPinIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">Lieu de naissance</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{student.place_of_birth}</p>
                      </div>
                    </div>
                  )}
                  
                  {student.gender && (
                    <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                        <User className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-1">Sexe</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">
                          {student.gender === 'M' ? 'Masculin' : student.gender === 'F' ? 'Féminin' : student.gender}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Carte Adresse */}
              {student.address && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 }}
                  className="bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-3xl p-8 border border-emerald-100 dark:border-emerald-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-500 rounded-2xl flex items-center justify-center">
                      <MapPin className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Adresse</h2>
                  </div>
                  
                  <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                    <p className="text-lg text-gray-900 dark:text-white leading-relaxed">{student.address}</p>
                  </div>
                </motion.div>
              )}

              {/* Carte Coordonnées */}
              {((student.student_phone || student.phone) || (student.student_email || student.email)) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-3xl p-8 border border-amber-100 dark:border-amber-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center">
                      <Phone className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Contact</h2>
                  </div>
                  
                  <div className="space-y-4">
                    {(student.student_phone || student.phone) && (
                      <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                          <Phone className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">Téléphone</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white font-mono">
                            {student.student_phone || student.phone}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {(student.student_email || student.email) && (
                      <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                          <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">Email</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white break-all">
                            {student.student_email || student.email}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Colonne droite */}
            <div className="space-y-8">
              {/* Carte Parent 1 */}
              {(student.parent1_first_name || student.parent1_name) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 }}
                  className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-3xl p-8 border border-rose-100 dark:border-rose-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-rose-500 to-pink-500 rounded-2xl flex items-center justify-center">
                      <Heart className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Parent 1</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="flex items-center space-x-3 mb-4">
                        <User className="w-8 h-8 text-rose-500" />
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                            {student.parent1_first_name 
                              ? `${student.parent1_first_name} ${student.parent1_last_name}` 
                              : student.parent1_name}
                          </h3>
                          {student.parent1_relationship && (
                            <p className="text-rose-600 dark:text-rose-400 font-medium capitalize">
                              {student.parent1_relationship}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-3 mt-4">
                        {student.parent1_phone && (
                          <div className="flex items-center space-x-3">
                            <Phone className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-900 dark:text-white font-mono">{student.parent1_phone}</span>
                          </div>
                        )}
                        
                        {student.parent1_email && (
                          <div className="flex items-center space-x-3">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-900 dark:text-white break-all">{student.parent1_email}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Carte Parent 2 */}
              {(student.parent2_first_name || student.parent2_name) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0 }}
                  className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-3xl p-8 border border-violet-100 dark:border-violet-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-500 rounded-2xl flex items-center justify-center">
                      <Heart className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Parent 2</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="flex items-center space-x-3 mb-4">
                        <User className="w-8 h-8 text-violet-500" />
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                            {student.parent2_first_name 
                              ? `${student.parent2_first_name} ${student.parent2_last_name}` 
                              : student.parent2_name}
                          </h3>
                          {student.parent2_relationship && (
                            <p className="text-violet-600 dark:text-violet-400 font-medium capitalize">
                              {student.parent2_relationship}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-3 mt-4">
                        {student.parent2_phone && (
                          <div className="flex items-center space-x-3">
                            <Phone className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-900 dark:text-white font-mono">{student.parent2_phone}</span>
                          </div>
                        )}
                        
                        {student.parent2_email && (
                          <div className="flex items-center space-x-3">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-900 dark:text-white break-all">{student.parent2_email}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Carte Informations médicales */}
              {(student.allergies || student.medical_notes) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.1 }}
                  className="bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 rounded-3xl p-8 border-2 border-red-200 dark:border-red-800/50 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-500 rounded-2xl flex items-center justify-center">
                      <AlertCircle className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Informations médicales</h2>
                  </div>
                  
                  <div className="space-y-6">
                    {student.allergies && (
                      <div className="p-6 bg-red-100 dark:bg-red-900/30 rounded-2xl border-l-4 border-red-500">
                        <h3 className="text-lg font-bold text-red-800 dark:text-red-200 mb-3 flex items-center space-x-2">
                          <AlertCircle className="w-5 h-5" />
                          <span>Allergies</span>
                        </h3>
                        <p className="text-red-900 dark:text-red-100 leading-relaxed font-medium">
                          {student.allergies}
                        </p>
                      </div>
                    )}
                    
                    {student.medical_notes && (
                      <div className="p-6 bg-orange-100 dark:bg-orange-900/30 rounded-2xl border-l-4 border-orange-500">
                        <h3 className="text-lg font-bold text-orange-800 dark:text-orange-200 mb-3 flex items-center space-x-2">
                          <AlertCircle className="w-5 h-5" />
                          <span>Notes médicales</span>
                        </h3>
                        <p className="text-orange-900 dark:text-orange-100 leading-relaxed font-medium">
                          {student.medical_notes}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};


export default StudentManagement;
