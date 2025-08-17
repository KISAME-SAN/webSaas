import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  Users, 
  GraduationCap,
  BookOpen,
  Calendar,
  Search,
  Filter,
  X,
  Save,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { classesService, studentsService } from '../lib/firestore';
import { classesRealtimeService } from '../services/classesRealtimeService';
import DashboardLayout from '../components/DashboardLayout';

const ClassManagement = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Niveaux scolaires disponibles
  const schoolLevels = [
    'CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2',
    '6e', '5e', '4e', '3e',
    '2nde', '1ère', 'Terminale'
  ];

  // Formulaire pour créer/modifier une classe
  const [formData, setFormData] = useState({
    name: '',
    level: '',
    school_year: '2024-2025',
    max_students: 30,
    description: ''
  });

  // Abonnement temps réel aux classes au montage
  useEffect(() => {
    if (!user) return;

    console.log('🏫 [DEBUG] Configuration de l\'abonnement temps réel pour userId:', user.uid);
    
    // Fonction pour traiter les mises à jour temps réel
    const handleClassesUpdate = async (classesData) => {
      try {
        console.log('🏫 [DEBUG] Mise à jour temps réel reçue:', classesData);
        
        // Récupérer le nombre d'élèves pour chaque classe
        const classesWithCounts = [];
        for (const cls of classesData) {
          // Récupérer les élèves de cette classe
          const { data: studentsData } = await studentsService.getByClassId(cls.id);
          
          classesWithCounts.push({
            ...cls,
            student_count: studentsData ? studentsData.length : 0
          });
        }
        
        setClasses(classesWithCounts);
        console.log('🏫 [DEBUG] Classes avec compteurs mises à jour:', classesWithCounts);
      } catch (err) {
        console.error('❌ Erreur lors de la mise à jour des classes:', err);
        setError('Erreur lors de la mise à jour des classes');
      }
    };

    // Initialiser l'abonnement temps réel
    const initializeRealtimeConnection = async () => {
      try {
        setLoading(true);
        
        // S'abonner aux mises à jour temps réel
        const unsubscribe = await classesRealtimeService.subscribeToUserClasses(
          user.uid, 
          handleClassesUpdate
        );
        
        // Nettoyer l'abonnement au démontage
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
        console.log('🏫 [DEBUG] Nettoyage de l\'abonnement temps réel');
        unsubscribe();
      }
    };
  }, [user]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    console.log('🏫 [DEBUG] Creating class with data:', formData);
    console.log('🏫 [DEBUG] User ID:', user?.uid);

    if (!user || !user.uid) {
      setError('Utilisateur non connecté');
      return;
    }

    try {
      const classData = {
        ...formData,
        user_id: user.uid, // Correction : user_id au lieu de userId
        maxStudents: formData.max_students,
        schoolYear: formData.school_year
      };
      
      console.log('🏫 [DEBUG] Inserting class data:', classData);
      
      // Utiliser le service temps réel pour la création
      const result = await classesRealtimeService.createClass(user.uid, classData);

      console.log('🏫 [DEBUG] Realtime service response:', result);

      if (!result.success) throw new Error(result.error);

      setSuccess('Classe créée avec succès !');
      // Le service temps réel synchronise automatiquement les mises à jour
      setIsCreateModalOpen(false);
      resetForm();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('❌ Full error details:', err);
      setError(`Erreur lors de la création de la classe: ${err.message}`);
    }
  };

  const handleEditClass = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const updateData = {
        ...formData,
        maxStudents: formData.max_students,
        schoolYear: formData.school_year
      };
      
      // Utiliser le service temps réel pour la modification
      const result = await classesRealtimeService.updateClass(
        user.uid, 
        selectedClass.id, 
        updateData
      );

      if (!result.success) throw new Error(result.error);

      setSuccess('Classe modifiée avec succès !');
      // Le service temps réel synchronise automatiquement les mises à jour
      setIsEditModalOpen(false);
      setSelectedClass(null);
      resetForm();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Erreur lors de la modification de la classe');
      console.error('❌ Error updating class:', err);
    }
  };

  const handleDeleteClass = async (classId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette classe ?')) return;

    try {
      // Utiliser le service temps réel pour la suppression
      const result = await classesRealtimeService.deleteClass(user.uid, classId);

      if (!result.success) throw new Error(result.error);

      setSuccess('Classe supprimée avec succès !');
      // Le service temps réel synchronise automatiquement les mises à jour
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Erreur lors de la suppression de la classe');
      console.error('❌ Error deleting class:', err);
    }
  };

  const openEditModal = (classItem) => {
    setSelectedClass(classItem);
    setFormData({
      name: classItem.name,
      level: classItem.level,
      school_year: classItem.school_year,
      max_students: classItem.max_students,
      description: classItem.description || ''
    });
    setIsEditModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      level: '',
      school_year: '2024-2025',
      max_students: 30,
      description: ''
    });
  };

  const closeModals = () => {
    setIsCreateModalOpen(false);
    setIsEditModalOpen(false);
    setSelectedClass(null);
    resetForm();
    setError('');
  };

  // Filtrage des classes
  const filteredClasses = classes.filter(cls => {
    const matchesSearch = cls.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         cls.level.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterLevel || cls.level === filterLevel;
    return matchesSearch && matchesFilter;
  });

  // Statistiques
  const totalClasses = classes.length;
  const totalStudents = classes.reduce((sum, cls) => sum + cls.student_count, 0);
  const averageStudentsPerClass = totalClasses > 0 ? Math.round(totalStudents / totalClasses) : 0;

  const headerActions = (
    <motion.button
      onClick={() => setIsCreateModalOpen(true)}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center space-x-2 bg-gradient-to-r from-primary-500 to-secondary-500 text-white px-4 py-2 rounded-xl font-medium shadow-lg hover:shadow-xl transition-shadow"
    >
      <Plus className="w-4 h-4" />
      <span>Nouvelle classe</span>
    </motion.button>
  );

  return (
    <DashboardLayout 
      title="Gestion des Classes" 
      subtitle="Créez et gérez les classes de votre établissement"
      headerActions={headerActions}
    >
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Total Classes</h3>
              <p className="text-2xl font-bold text-blue-600">{totalClasses}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Total Élèves</h3>
              <p className="text-2xl font-bold text-green-600">{totalStudents}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Moyenne/Classe</h3>
              <p className="text-2xl font-bold text-purple-600">{averageStudentsPerClass}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 mb-8">
        <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Rechercher une classe..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="pl-10 pr-8 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
            >
              <option value="">Tous les niveaux</option>
              {schoolLevels.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Liste des classes */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 shadow-lg border border-gray-100 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des classes...</p>
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 shadow-lg border border-gray-100 text-center">
          <GraduationCap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {classes.length === 0 ? 'Aucune classe créée' : 'Aucune classe trouvée'}
          </h3>
          <p className="text-gray-600 mb-6">
            {classes.length === 0 
              ? 'Commencez par créer votre première classe.' 
              : 'Essayez de modifier vos critères de recherche.'}
          </p>
          {classes.length === 0 && (
            <motion.button
              onClick={() => setIsCreateModalOpen(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white px-6 py-3 rounded-xl font-medium"
            >
              Créer ma première classe
            </motion.button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map((classItem, index) => (
            <motion.div
              key={classItem.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow group"
            >
              {/* Header de la carte */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary-600 transition-colors">
                    {classItem.name}
                  </h3>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700">
                      {classItem.level}
                    </span>
                    <span className="text-sm text-gray-500">
                      {classItem.school_year}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <motion.button
                    onClick={() => openEditModal(classItem)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    onClick={() => handleDeleteClass(classItem.id)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              {/* Statistiques de la classe */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Élèves inscrits</span>
                  <span className="font-semibold text-gray-900">
                    {classItem.student_count} / {classItem.max_students}
                  </span>
                </div>
                
                {/* Barre de progression */}
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${Math.min((classItem.student_count / classItem.max_students) * 100, 100)}%` 
                    }}
                  ></div>
                </div>

                {classItem.description && (
                  <p className="text-sm text-gray-600 mt-3 line-clamp-2">
                    {classItem.description}
                  </p>
                )}
              </div>

              {/* Date de création */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center space-x-2 text-xs text-gray-500">
                  <Calendar className="w-3 h-3" />
                  <span>
                    Créée le {new Date(classItem.created_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal de création */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <ClassModal
            isOpen={isCreateModalOpen}
            onClose={closeModals}
            onSubmit={handleCreateClass}
            formData={formData}
            setFormData={setFormData}
            schoolLevels={schoolLevels}
            title="Créer une nouvelle classe"
            submitText="Créer la classe"
            error={error}
          />
        )}
      </AnimatePresence>

      {/* Modal d'édition */}
      <AnimatePresence>
        {isEditModalOpen && (
          <ClassModal
            isOpen={isEditModalOpen}
            onClose={closeModals}
            onSubmit={handleEditClass}
            formData={formData}
            setFormData={setFormData}
            schoolLevels={schoolLevels}
            title="Modifier la classe"
            submitText="Sauvegarder"
            error={error}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

// Composant Modal réutilisable
const ClassModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  formData, 
  setFormData, 
  schoolLevels, 
  title, 
  submitText, 
  error 
}) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'max_students' ? parseInt(value) || 0 : value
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
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header fixe */}
        <div className="flex justify-between items-center p-8 pb-6 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <p className="text-red-800 text-sm font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-6" id="class-form">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom de la classe *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="ex: CP-A, 6ème Rouge..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Niveau *
              </label>
              <select
                name="level"
                value={formData.level}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">Sélectionner un niveau</option>
                {schoolLevels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Année scolaire *
              </label>
              <input
                type="text"
                name="school_year"
                value={formData.school_year}
                onChange={handleChange}
                required
                placeholder="2024-2025"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre max d'élèves
              </label>
              <input
                type="number"
                name="max_students"
                value={formData.max_students}
                onChange={handleChange}
                min="1"
                max="100"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description (optionnel)
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="3"
                placeholder="Description de la classe..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <motion.button
                type="button"
                onClick={onClose}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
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

export default ClassManagement;
