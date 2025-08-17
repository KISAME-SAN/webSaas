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
  BookOpen,
  GraduationCap,
  Briefcase,
  Award,
  Grid3X3,
  List,
  Eye,
  MoreHorizontal,
  Clock,
  Building,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { teachersService } from '../lib/firestore';
import useRealtimeTeachers from '../hooks/useRealtimeTeachers';
import DashboardLayout from '../components/DashboardLayout';
import TeacherTableView from '../components/TeacherTableView';

const TeacherManagement = () => {
  const { user } = useAuth();
  
  // Hook temps réel pour les professeurs
  const {
    teachers,
    loading,
    error: realtimeError,
    isRealtime,
    lastUpdate,
    stats,
    createTeacher,
    updateTeacher,
    deleteTeacher,
    refresh,
    clearError,
    isConnected
  } = useRealtimeTeachers(user?.uid);
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [selectedTeacherProfile, setSelectedTeacherProfile] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterContractType, setFilterContractType] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' ou 'table'

  // Classes (pour compatibilité avec la modal de profil)
  const classes = []; // Les professeurs n'ont pas besoin de classes spécifiques

  // Status options
  const statusOptions = [
    { value: 'active', label: 'Actif', color: 'green' },
    { value: 'inactive', label: 'Inactif', color: 'gray' },
    { value: 'on_leave', label: 'En Congé', color: 'yellow' },
    { value: 'terminated', label: 'Démissionné', color: 'red' }
  ];

  // Contract types
  const contractTypes = [
    { value: 'cdi', label: 'CDI', fullLabel: 'CDI (Contrat à Durée Indéterminée)' },
    { value: 'cdd', label: 'CDD', fullLabel: 'CDD (Contrat à Durée Déterminée)' },
    { value: 'vacation', label: 'Vacation', fullLabel: 'Vacation' },
    { value: 'stage', label: 'Stage', fullLabel: 'Stage' }
  ];

  // Gender options
  const genderOptions = ['M', 'F'];

  // Formulaire pour créer/modifier un professeur
  const [formData, setFormData] = useState({
    // Informations personnelles
    first_name: '',
    last_name: '',
    date_of_birth: '',
    place_of_birth: '',
    gender: '',
    
    // Contact
    phone: '',
    email: '',
    address: '',
    
    // Informations professionnelles
    subject_specialties: '',
    diploma: '',
    experience_years: '',
    previous_schools: '',
    
    // Informations administratives
    hire_date: '',
    salary: '',
    salary_type: 'monthly',
    hourly_rate: '',
    contract_type: 'cdi',
    status: 'active',
    
  });

  // Gestion des erreurs du hook temps réel
  useEffect(() => {
    if (realtimeError) {
      setError(realtimeError);
    }
  }, [realtimeError]);


  const getNextTeacherNumber = async () => {
    try {
      // Récupérer le numéro de professeur le plus élevé pour cet utilisateur
      const existingTeachers = await teachersService.getByUserId(user.uid);
      
      if (existingTeachers.error) {
        console.error('Error fetching teachers for number generation:', existingTeachers.error);
        return 1;
      }

      const teacherNumbers = existingTeachers.data?.map(t => t.teacher_number || 0) || [];
      const maxNumber = teacherNumbers.length > 0 ? Math.max(...teacherNumbers) : 0;
      
      return maxNumber + 1;
    } catch (err) {
      console.error('Error getting next teacher number:', err);
      return 1;
    }
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    console.log('👨‍🏫 [DEBUG] Création d\'un professeur avec les données:', formData);
    console.log('👨‍🏫 [DEBUG] User ID:', user?.uid);

    if (!user || !user.uid) {
      setError('Utilisateur non connecté');
      return;
    }

    if (!formData.first_name || !formData.last_name) {
      setError('Le prénom et le nom sont obligatoires');
      return;
    }

    try {
      const nextNumber = await getNextTeacherNumber();
      console.log('👨‍🏫 [DEBUG] Prochain numéro de professeur:', nextNumber);
      
      const teacherData = {
        // Informations personnelles
        first_name: formData.first_name,
        last_name: formData.last_name,
        date_of_birth: formData.date_of_birth || null,
        place_of_birth: formData.place_of_birth || null,
        gender: formData.gender || null,
        
        // Contact
        phone: formData.phone || null,
        email: formData.email || null,
        address: formData.address || null,
        
        // Informations professionnelles
        subject_specialties: formData.subject_specialties || null,
        diploma: formData.diploma || null,
        experience_years: formData.experience_years ? parseInt(formData.experience_years) : null,
        previous_schools: formData.previous_schools || null,
        
        // Informations administratives
        teacher_number: nextNumber,
        hire_date: formData.hire_date || new Date().toISOString().split('T')[0],
        salary: formData.salary_type === 'monthly' ? (formData.salary ? parseFloat(formData.salary) : null) : null,
        hourly_rate: formData.salary_type === 'hourly' ? (formData.hourly_rate ? parseFloat(formData.hourly_rate) : null) : null,
        salary_type: formData.salary_type || 'monthly',
        contract_type: formData.contract_type || 'cdi',
        status: formData.status || 'active',
        
        
        // Métadonnées
        user_id: user.uid,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      console.log('👨‍🏫 [DEBUG] Données du professeur à insérer:', teacherData);
      
      const result = await createTeacher(teacherData);

      if (result.error) {
        throw new Error(result.error);
      }

      setSuccess('Professeur créé avec succès !');
      setIsCreateModalOpen(false);
      resetForm();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('❌ Erreur complète:', err);
      setError(`Erreur lors de la création du professeur: ${err.message}`);
    }
  };

  const handleEditTeacher = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      console.log('👨‍🏫 [DEBUG] Modification du professeur ID:', selectedTeacher.id);
      
      const updateData = {
        // Informations personnelles
        first_name: formData.first_name,
        last_name: formData.last_name,
        date_of_birth: formData.date_of_birth || null,
        place_of_birth: formData.place_of_birth || null,
        gender: formData.gender || null,
        
        // Contact
        phone: formData.phone || null,
        email: formData.email || null,
        address: formData.address || null,
        
        // Informations professionnelles
        subject_specialties: formData.subject_specialties || null,
        diploma: formData.diploma || null,
        experience_years: formData.experience_years ? parseInt(formData.experience_years) : null,
        previous_schools: formData.previous_schools || null,
        
        // Informations administratives
        hire_date: formData.hire_date || null,
        salary: formData.salary_type === 'monthly' ? (formData.salary ? parseFloat(formData.salary) : null) : null,
        hourly_rate: formData.salary_type === 'hourly' ? (formData.hourly_rate ? parseFloat(formData.hourly_rate) : null) : null,
        salary_type: formData.salary_type || 'monthly',
        contract_type: formData.contract_type || 'cdi',
        status: formData.status || 'active',
        
        
        // Métadonnées
        updated_at: new Date().toISOString()
      };

      console.log('👨‍🏫 [DEBUG] Données de mise à jour:', updateData);

      const result = await updateTeacher(selectedTeacher.id, updateData);

      if (result.error) {
        throw new Error(result.error);
      }

      setSuccess('Professeur modifié avec succès !');
      setIsEditModalOpen(false);
      setSelectedTeacher(null);
      resetForm();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Erreur lors de la modification du professeur');
      console.error('❌ Erreur de mise à jour du professeur:', err);
    }
  };

  const handleDeleteTeacher = async (teacherId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce professeur ?')) return;

    try {
      console.log('👨‍🏫 [DEBUG] Suppression du professeur ID:', teacherId);
      
      const result = await deleteTeacher(teacherId);

      if (result.error) {
        throw new Error(result.error);
      }

      setSuccess('Professeur supprimé avec succès !');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Erreur lors de la suppression du professeur');
      console.error('❌ Erreur de suppression du professeur:', err);
    }
  };

  const openEditModal = (teacher) => {
    setSelectedTeacher(teacher);
    setFormData({
      // Informations personnelles
      first_name: teacher.first_name || '',
      last_name: teacher.last_name || '',
      date_of_birth: teacher.date_of_birth || '',
      place_of_birth: teacher.place_of_birth || '',
      gender: teacher.gender || '',
      
      // Contact
      phone: teacher.phone || '',
      email: teacher.email || '',
      address: teacher.address || '',
      
      // Informations professionnelles
      subject_specialties: teacher.subject_specialties || '',
      diploma: teacher.diploma || '',
      experience_years: teacher.experience_years || '',
      previous_schools: teacher.previous_schools || '',
      
      // Informations administratives
      hire_date: teacher.hire_date || '',
      salary: teacher.salary || '',
      salary_type: teacher.salary_type || 'monthly',
      hourly_rate: teacher.hourly_rate || '',
      contract_type: teacher.contract_type || 'cdi',
      status: teacher.status || 'active',
      
    });
    setIsEditModalOpen(true);
  };

  const openProfileModal = (teacher) => {
    setSelectedTeacherProfile(teacher);
    setIsProfileModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      // Informations personnelles
      first_name: '',
      last_name: '',
      date_of_birth: '',
      place_of_birth: '',
      gender: '',
      
      // Contact
      phone: '',
      email: '',
      address: '',
      
      // Informations professionnelles
      subject_specialties: '',
      diploma: '',
      experience_years: '',
      previous_schools: '',
      
      // Informations administratives
      hire_date: '',
      salary: '',
      salary_type: 'monthly',
      hourly_rate: '',
      contract_type: 'cdi',
      status: 'active',
      
    });
  };

  const closeModals = () => {
    setIsCreateModalOpen(false);
    setIsEditModalOpen(false);
    setIsProfileModalOpen(false);
    setSelectedTeacher(null);
    setSelectedTeacherProfile(null);
    resetForm();
    setError('');
  };

  // Filtrage des professeurs
  const filteredTeachers = teachers.filter(teacher => {
    const matchesSearch = 
      teacher.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.teacher_number.toString().includes(searchTerm) ||
      (teacher.subject_specialties && teacher.subject_specialties.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = !filterStatus || teacher.status === filterStatus;
    const matchesContract = !filterContractType || teacher.contract_type === filterContractType;
    return matchesSearch && matchesStatus && matchesContract;
  });

  // Statistiques
  const totalTeachers = teachers.length;
  const activeTeachers = teachers.filter(t => t.status === 'active').length;
  const experiencedTeachers = teachers.filter(t => t.experience_years && t.experience_years >= 5).length;

  const getStatusColor = (status) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.color : 'gray';
  };

  const formatTeacherNumber = (number) => {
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
      <span>Nouveau professeur</span>
    </motion.button>
  );

  return (
    <DashboardLayout 
      title="Gestion des Professeurs" 
      subtitle="Gérez les professeurs de votre établissement"
      headerActions={headerActions}
    >
      {/* Indicateur de statut temps réel */}
      {user && (
        <div className="mb-4 flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              {isConnected ? (
                <>
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <Wifi className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-300">
                    Temps réel activé
                  </span>
                </>
              ) : (
                <>
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <WifiOff className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-medium text-red-700 dark:text-red-300">
                    Hors ligne
                  </span>
                </>
              )}
            </div>
            {lastUpdate && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Dernière mise à jour: {new Date(lastUpdate).toLocaleTimeString('fr-FR')}
              </span>
            )}
          </div>
          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            {stats && (
              <span>
                {stats.total} prof{stats.total > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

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
              <h3 className="font-semibold text-gray-900 dark:text-white">Total Professeurs</h3>
              <p className="text-2xl font-bold text-blue-600">{totalTeachers}</p>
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
              <h3 className="font-semibold text-gray-900 dark:text-white">Professeurs Actifs</h3>
              <p className="text-2xl font-bold text-green-600">{activeTeachers}</p>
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
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Expérimentés (5+ ans)</h3>
              <p className="text-2xl font-bold text-purple-600">{experiencedTeachers}</p>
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
                placeholder="Rechercher un professeur (nom, prénom, matières, numéro)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="pl-10 pr-8 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white min-w-40"
              >
                <option value="">Tous les statuts</option>
                {statusOptions.map(status => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={filterContractType}
                onChange={(e) => setFilterContractType(e.target.value)}
                className="pl-4 pr-8 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white min-w-32"
              >
                <option value="">Tous les contrats</option>
                {contractTypes.map(contract => (
                  <option key={contract.value} value={contract.value}>
                    {contract.label}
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
              <span>{filteredTeachers.length} résultat{filteredTeachers.length > 1 ? 's' : ''}</span>
              {filteredTeachers.length !== teachers.length && (
                <span>sur {teachers.length} total</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Liste des professeurs */}
      {loading ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-lg border border-gray-100 dark:border-gray-700 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Chargement des professeurs...</p>
        </div>
      ) : filteredTeachers.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-lg border border-gray-100 dark:border-gray-700 text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            {teachers.length === 0 ? 'Aucun professeur inscrit' : 'Aucun professeur trouvé'}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            {teachers.length === 0 
              ? 'Commencez par inscrire votre premier professeur.' 
              : 'Essayez de modifier vos critères de recherche.'}
          </p>
          {teachers.length === 0 && (
            <motion.button
              onClick={() => setIsCreateModalOpen(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white px-6 py-3 rounded-xl font-medium"
            >
              Inscrire mon premier professeur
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
              {filteredTeachers.map((teacher, index) => (
                <TeacherCard
                  key={teacher.id}
                  teacher={teacher}
                  index={index}
                  statusOptions={statusOptions}
                  contractTypes={contractTypes}
                  getStatusColor={getStatusColor}
                  formatTeacherNumber={formatTeacherNumber}
                  onViewProfile={openProfileModal}
                  onEdit={openEditModal}
                  onDelete={handleDeleteTeacher}
                />
              ))}
            </motion.div>
          ) : (
            <TeacherTableView 
              teachers={filteredTeachers}
              onViewProfile={openProfileModal}
              onEdit={openEditModal}
              onDelete={handleDeleteTeacher}
              formatTeacherNumber={formatTeacherNumber}
              statusOptions={statusOptions}
              getStatusColor={getStatusColor}
              contractTypes={contractTypes}
            />
          )}
        </AnimatePresence>
      )}

      {/* Modal de création */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <TeacherModal
            isOpen={isCreateModalOpen}
            onClose={closeModals}
            onSubmit={handleCreateTeacher}
            formData={formData}
            setFormData={setFormData}
            genderOptions={genderOptions}
            statusOptions={statusOptions}
            contractTypes={contractTypes}
            title="Inscrire un nouveau professeur"
            submitText="Inscrire le professeur"
            error={error}
          />
        )}
      </AnimatePresence>

      {/* Modal d'édition */}
      <AnimatePresence>
        {isEditModalOpen && (
          <TeacherModal
            isOpen={isEditModalOpen}
            onClose={closeModals}
            onSubmit={handleEditTeacher}
            formData={formData}
            setFormData={setFormData}
            genderOptions={genderOptions}
            statusOptions={statusOptions}
            contractTypes={contractTypes}
            title="Modifier le professeur"
            submitText="Sauvegarder"
            error={error}
          />
        )}
      </AnimatePresence>

      {/* Modal de profil */}
      <AnimatePresence>
        {isProfileModalOpen && selectedTeacherProfile && (
          <TeacherProfileModal
            isOpen={isProfileModalOpen}
            onClose={closeModals}
            teacher={selectedTeacherProfile}
            classes={classes}
            statusOptions={statusOptions}
            contractTypes={contractTypes}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

// Composant TeacherCard
const TeacherCard = ({ teacher, index, statusOptions, contractTypes, getStatusColor, formatTeacherNumber, onViewProfile, onEdit, onDelete }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay: index * 0.1 }}
    className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-shadow group"
  >
    {/* Header de la carte */}
    <div className="flex justify-between items-start mb-4">
      <div className="flex items-center space-x-3">
        <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center text-white font-bold">
          {formatTeacherNumber(teacher.teacher_number)}
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors">
            {teacher.first_name} {teacher.last_name}
          </h3>
          <div className="flex items-center space-x-2">
            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
              getStatusColor(teacher.status) === 'green' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
              getStatusColor(teacher.status) === 'blue' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
              getStatusColor(teacher.status) === 'yellow' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
              getStatusColor(teacher.status) === 'red' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
              'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}>
              {statusOptions.find(opt => opt.value === teacher.status)?.label}
            </span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <motion.button
          onClick={() => onViewProfile(teacher)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
          title="Voir le profil"
        >
          <User className="w-4 h-4" />
        </motion.button>
        <motion.button
          onClick={() => onEdit(teacher)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
          title="Modifier"
        >
          <Edit3 className="w-4 h-4" />
        </motion.button>
        <motion.button
          onClick={() => onDelete(teacher.id)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
          title="Supprimer"
        >
          <Trash2 className="w-4 h-4" />
        </motion.button>
      </div>
    </div>

    {/* Informations du professeur */}
    <div className="space-y-3">
      {teacher.subject_specialties && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
          <BookOpen className="w-4 h-4 text-gray-400" />
          <span className="truncate">{teacher.subject_specialties}</span>
        </div>
      )}

      {teacher.contract_type && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
          <Briefcase className="w-4 h-4 text-gray-400" />
          <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded text-xs">
            {contractTypes.find(ct => ct.value === teacher.contract_type)?.label || teacher.contract_type}
          </span>
        </div>
      )}

      {teacher.experience_years !== null && teacher.experience_years !== undefined && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
          <Award className="w-4 h-4 text-gray-400" />
          <span>{teacher.experience_years} ans d'expérience</span>
        </div>
      )}

      {teacher.phone && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
          <Phone className="w-4 h-4 text-gray-400" />
          <span>{teacher.phone}</span>
        </div>
      )}

      {teacher.email && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
          <Mail className="w-4 h-4 text-gray-400" />
          <span className="truncate">{teacher.email}</span>
        </div>
      )}
    </div>

    {/* Date d'embauche */}
    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-600">
      <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
        <Calendar className="w-3 h-3" />
        <span>
          Embauché le {new Date(teacher.hire_date).toLocaleDateString('fr-FR')}
        </span>
      </div>
    </div>
  </motion.div>
);

// Composant Modal réutilisable pour les professeurs
const TeacherModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  formData, 
  setFormData, 
  classes,
  genderOptions,
  statusOptions,
  contractTypes,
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

          <form onSubmit={onSubmit} className="space-y-6" id="teacher-form">
            {/* Informations personnelles */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                <User className="w-5 h-5" />
                <span>Informations personnelles</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prénom *</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    required
                    placeholder="Prénom du professeur"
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
                    placeholder="Nom du professeur"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date de naissance</label>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sexe</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Coordonnées */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                <Phone className="w-5 h-5" />
                <span>Coordonnées</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Téléphone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Numéro de téléphone"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Adresse email"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Adresse</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="2"
                    placeholder="Adresse complète"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Informations professionnelles */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                <GraduationCap className="w-5 h-5" />
                <span>Informations professionnelles</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Matières enseignées</label>
                  <input
                    type="text"
                    name="subject_specialties"
                    value={formData.subject_specialties}
                    onChange={handleChange}
                    placeholder="Ex: Mathématiques, Physique, Chimie"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Diplôme principal</label>
                  <input
                    type="text"
                    name="diploma"
                    value={formData.diploma}
                    onChange={handleChange}
                    placeholder="Ex: Master en Mathématiques"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Années d'expérience</label>
                  <input
                    type="number"
                    name="experience_years"
                    value={formData.experience_years}
                    onChange={handleChange}
                    min="0"
                    placeholder="Nombre d'années"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Établissements précédents</label>
                  <input
                    type="text"
                    name="previous_schools"
                    value={formData.previous_schools}
                    onChange={handleChange}
                    placeholder="Noms des établissements"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Informations administratives */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                <Briefcase className="w-5 h-5" />
                <span>Informations administratives</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date d'embauche</label>
                  <input
                    type="date"
                    name="hire_date"
                    value={formData.hire_date}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type de rémunération</label>
                  <select
                    name="salary_type"
                    value={formData.salary_type}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="monthly">Salaire mensuel</option>
                    <option value="hourly">Salaire horaire</option>
                  </select>
                </div>
                
                {formData.salary_type === 'monthly' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Salaire mensuel (FCFA)</label>
                    <input
                      type="number"
                      name="salary"
                      value={formData.salary}
                      onChange={handleChange}
                      min="0"
                      step="1000"
                      placeholder="Montant mensuel en FCFA"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tarif horaire (FCFA)</label>
                    <input
                      type="number"
                      name="hourly_rate"
                      value={formData.hourly_rate}
                      onChange={handleChange}
                      min="0"
                      step="100"
                      placeholder="Tarif par heure en FCFA"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type de contrat</label>
                  <select
                    name="contract_type"
                    value={formData.contract_type}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    {contractTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.fullLabel}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Statut</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    {statusOptions.map(status => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>


            {/* Actions */}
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

// Composant TeacherProfileModal (simplifié pour la démonstration)
const TeacherProfileModal = ({ isOpen, onClose, teacher, classes, statusOptions, contractTypes }) => {
  const statusOption = statusOptions.find(opt => opt.value === teacher.status);
  const contractOption = contractTypes.find(ct => ct.value === teacher.contract_type);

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

  const age = calculateAge(teacher.date_of_birth);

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
        className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-hidden flex flex-col"
      >
        {/* Header avec style professionnel */}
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
            {/* Avatar */}
            <div className="flex-shrink-0">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 300 }}
                className={`w-32 h-32 bg-gradient-to-br ${getAvatarColor(teacher.first_name, teacher.last_name)} rounded-full flex items-center justify-center text-4xl font-bold shadow-2xl border-4 border-white/30`}
              >
                {getInitials(teacher.first_name, teacher.last_name)}
              </motion.div>
              
              {/* Badge numéro professeur */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-3 text-center"
              >
                <span className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-mono font-medium">
                  #{String(teacher.teacher_number).padStart(3, '0')}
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
                {teacher.first_name} {teacher.last_name}
              </motion.h1>
              
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex flex-wrap items-center gap-4 text-white/90 mb-4"
              >
                {teacher.subject_specialties && (
                  <span className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm px-3 py-2 rounded-full">
                    <BookOpen className="w-4 h-4" />
                    <span className="font-medium">{teacher.subject_specialties}</span>
                  </span>
                )}
                
                {statusOption && (
                  <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                    statusOption.color === 'green' ? 'bg-green-500/90 text-white' :
                    statusOption.color === 'blue' ? 'bg-blue-500/90 text-white' :
                    statusOption.color === 'yellow' ? 'bg-yellow-500/90 text-white' :
                    statusOption.color === 'red' ? 'bg-red-500/90 text-white' :
                    'bg-gray-500/90 text-white'
                  }`}>
                    {statusOption.label}
                  </span>
                )}
                
                {contractOption && (
                  <span className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm px-3 py-2 rounded-full">
                    <Briefcase className="w-4 h-4" />
                    <span className="font-medium">{contractOption.label}</span>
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
                Embauché le {new Date(teacher.hire_date).toLocaleDateString('fr-FR')}
              </motion.div>
            </div>
          </div>
        </div>

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {/* Colonne gauche */}
            <div className="space-y-8">
              {/* Informations personnelles */}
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
                  {teacher.date_of_birth && (
                    <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                        <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">Date de naissance</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">
                          {new Date(teacher.date_of_birth).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {teacher.place_of_birth && (
                    <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">Lieu de naissance</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{teacher.place_of_birth}</p>
                      </div>
                    </div>
                  )}
                  
                  {teacher.gender && (
                    <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                        <User className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-1">Sexe</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">
                          {teacher.gender === 'M' ? 'Masculin' : teacher.gender === 'F' ? 'Féminin' : teacher.gender}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Coordonnées */}
              {(teacher.phone || teacher.email || teacher.address) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 }}
                  className="bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-3xl p-8 border border-emerald-100 dark:border-emerald-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-500 rounded-2xl flex items-center justify-center">
                      <Phone className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Contact</h2>
                  </div>
                  
                  <div className="space-y-4">
                    {teacher.phone && (
                      <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                          <Phone className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">Téléphone</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white font-mono">
                            {teacher.phone}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {teacher.email && (
                      <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                          <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">Email</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white break-all">
                            {teacher.email}
                          </p>
                        </div>
                      </div>
                    )}

                    {teacher.address && (
                      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="flex items-center space-x-2 mb-3">
                          <MapPin className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Adresse</p>
                        </div>
                        <p className="text-lg text-gray-900 dark:text-white leading-relaxed">{teacher.address}</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Colonne droite */}
            <div className="space-y-8">
              {/* Informations professionnelles */}
              {(teacher.subject_specialties || teacher.diploma || teacher.experience_years || teacher.previous_schools) && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-3xl p-8 border border-purple-100 dark:border-purple-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
                      <GraduationCap className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Informations professionnelles</h2>
                  </div>
                  
                  <div className="space-y-6">
                    {teacher.subject_specialties && (
                      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="flex items-center space-x-2 mb-3">
                          <BookOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                          <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Matières enseignées</p>
                        </div>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{teacher.subject_specialties}</p>
                      </div>
                    )}
                    
                    {teacher.diploma && (
                      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="flex items-center space-x-2 mb-3">
                          <Award className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                          <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Diplôme principal</p>
                        </div>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{teacher.diploma}</p>
                      </div>
                    )}
                    
                    {teacher.experience_years !== null && teacher.experience_years !== undefined && (
                      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="flex items-center space-x-2 mb-3">
                          <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Expérience</p>
                        </div>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{teacher.experience_years} ans</p>
                      </div>
                    )}
                    
                    {teacher.previous_schools && (
                      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                        <div className="flex items-center space-x-2 mb-3">
                          <Building className="w-5 h-5 text-green-600 dark:text-green-400" />
                          <p className="text-sm font-medium text-green-600 dark:text-green-400">Établissements précédents</p>
                        </div>
                        <p className="text-lg text-gray-900 dark:text-white leading-relaxed">{teacher.previous_schools}</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Informations administratives */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-3xl p-8 border border-orange-100 dark:border-orange-800/30 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center">
                    <Briefcase className="w-6 h-6 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Informations administratives</h2>
                </div>
                
                <div className="space-y-6">
                  
                  {teacher.hire_date && (
                    <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                      <div className="flex items-center space-x-2 mb-3">
                        <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Date d'embauche</p>
                      </div>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {new Date(teacher.hire_date).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {teacher.salary_type === 'monthly' && teacher.salary && (
                      <div className="p-4 bg-green-100 dark:bg-green-900/30 rounded-2xl">
                        <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">Salaire mensuel</p>
                        <p className="text-lg font-bold text-green-800 dark:text-green-200">
                          {new Intl.NumberFormat('fr-FR').format(teacher.salary)} FCFA
                        </p>
                      </div>
                    )}
                    
                    {teacher.salary_type === 'hourly' && teacher.hourly_rate && (
                      <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-2xl">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">Tarif horaire</p>
                        <p className="text-lg font-bold text-blue-800 dark:text-blue-200">
                          {new Intl.NumberFormat('fr-FR').format(teacher.hourly_rate)} FCFA/h
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default TeacherManagement;
