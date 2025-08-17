import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User,
  Phone,
  GraduationCap,
  Save,
  X,
  AlertCircle,
  CheckCircle,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { teachersService } from '../lib/firestore';
import DashboardLayout from '../components/DashboardLayout';

const TeacherRegistration = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [indexBuilding, setIndexBuilding] = useState(false);
  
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
    salary_type: 'monthly', // 'monthly' ou 'hourly'
    hourly_rate: '',
    contract_type: 'cdi',
    status: 'active'
  });

  const [teacherId, setTeacherId] = useState(0);

  const contractTypes = [
    { value: 'cdi', label: 'CDI (Contrat à Durée Indéterminée)' },
    { value: 'cdd', label: 'CDD (Contrat à Durée Déterminée)' },
    { value: 'vacation', label: 'Vacation' },
    { value: 'stage', label: 'Stage' }
  ];

  const statusOptions = [
    { value: 'active', label: 'Actif', color: 'green' },
    { value: 'inactive', label: 'Inactif', color: 'gray' },
    { value: 'on_leave', label: 'En Congé', color: 'yellow' },
    { value: 'terminated', label: 'Démissionné', color: 'red' }
  ];

  useEffect(() => {
    if (user) {
      checkIndexAndGenerateId();
    }
  }, [user]);

  const checkIndexAndGenerateId = async () => {
    try {
      setIndexBuilding(false);
      await generateNextTeacherId();
    } catch (err) {
      if (err.message && err.message.includes('index is currently building')) {
        console.warn('⚠️ Index en cours de construction, attente requise');
        setIndexBuilding(true);
        setTeacherId(0); // Pas d'ID tant que l'index n'est pas prêt
      } else {
        console.error('❌ Erreur lors de la vérification de l\'index:', err);
        setError(`Erreur: ${err.message}`);
      }
    }
  };

  const generateNextTeacherId = async () => {
    try {
      console.log('🔄 [DEBUG] Génération du prochain ID de professeur pour userId:', user.uid);
      
      // Récupérer les professeurs existants pour calculer le prochain ID
      const { data, error } = await teachersService.getByUserId(user.uid);
      
      if (error) {
        console.error('❌ Erreur lors de la récupération des professeurs:', error);
        throw new Error(error);
      }
      
      // Calculer le prochain teacher_number
      const teacherNumbers = data?.map(t => t.teacher_number || 0) || [];
      const nextId = teacherNumbers.length > 0 ? Math.max(...teacherNumbers) + 1 : 1;
      
      console.log('✅ [DEBUG] Prochain ID généré:', nextId);
      setTeacherId(nextId);
    } catch (err) {
      console.error('❌ Erreur lors de la génération de l\'ID du professeur:', err);
      throw err;
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    console.log('📝 [DEBUG] Soumission du formulaire d\'inscription professeur');
    console.log('📝 [DEBUG] Données du formulaire:', formData);
    console.log('📝 [DEBUG] User ID:', user.uid);

    if (!formData.first_name || !formData.last_name) {
      setError('Le prénom et le nom sont obligatoires');
      setLoading(false);
      return;
    }

    if (!user || !user.uid) {
      setError('Utilisateur non connecté');
      setLoading(false);
      return;
    }

    try {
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
        teacher_number: teacherId, // ID principal du professeur
        hire_date: formData.hire_date || new Date().toISOString().split('T')[0],
        salary: formData.salary_type === 'monthly' ? (formData.salary ? parseFloat(formData.salary) : null) : null,
        hourly_rate: formData.salary_type === 'hourly' ? (formData.hourly_rate ? parseFloat(formData.hourly_rate) : null) : null,
        salary_type: formData.salary_type || 'monthly',
        contract_type: formData.contract_type || 'cdi',
        status: formData.status || 'active',
        
        // Métadonnées Firebase
        user_id: user.uid,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      console.log('💾 [DEBUG] Données du professeur à créer:', teacherData);

      const { data, error } = await teachersService.create(teacherData);

      console.log('🔥 [DEBUG] Réponse Firebase create:', { data, error });

      if (error) throw new Error(error);

      setSuccess('Professeur inscrit avec succès !');
      
      // Réinitialiser le formulaire et générer un nouveau ID
      setTimeout(() => {
        resetForm();
        generateNextTeacherId(); // Générer un nouveau ID
        setSuccess('');
      }, 3000);
    } catch (err) {
      console.error('❌ Erreur lors de l\'inscription du professeur:', err);
      setError(`Erreur lors de l'inscription: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      place_of_birth: '',
      gender: '',
      phone: '',
      email: '',
      address: '',
      subject_specialties: '',
      diploma: '',
      experience_years: '',
      previous_schools: '',
      hire_date: '',
      salary: '',
      salary_type: 'monthly',
      hourly_rate: '',
      contract_type: 'cdi',
      status: 'active'
    });
    generateNextTeacherId();
    setError('');
    setSuccess('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const headerActions = (
    <motion.button
      onClick={resetForm}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center space-x-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-xl font-medium shadow-lg hover:shadow-xl transition-shadow"
    >
      <X className="w-4 h-4" />
      <span>Réinitialiser</span>
    </motion.button>
  );

  return (
    <DashboardLayout 
      title="Inscription Professeur" 
      subtitle="Ajouter un nouveau professeur à l'établissement"
      headerActions={headerActions}
    >
      <div className="max-w-4xl mx-auto">
        {/* ID Prof simple en haut à droite */}
        <div className="mb-6 flex justify-end">
          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">ID Prof</label>
            <input
              type="text"
              value={teacherId.toString().padStart(3, '0')}
              readOnly
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-not-allowed text-center dark:bg-gray-700 dark:text-white"
              placeholder="000"
            />
          </div>
        </div>

        {/* Messages de feedback */}
        <AnimatePresence>
          {/* Message d'attente pour l'index en construction */}
          {indexBuilding && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl flex items-center space-x-3"
            >
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-500 flex-shrink-0"></div>
              <div className="text-yellow-800 dark:text-yellow-200">
                <p className="font-medium">Index Firebase en cours de construction</p>
                <p className="text-sm">Veuillez patienter pendant que Firebase termine la construction des index. Cette opération peut prendre quelques minutes.</p>
                <button 
                  onClick={checkIndexAndGenerateId}
                  className="mt-2 text-sm bg-yellow-100 dark:bg-yellow-800 px-3 py-1 rounded-lg hover:bg-yellow-200 dark:hover:bg-yellow-700 transition-colors"
                >
                  Vérifier à nouveau
                </button>
              </div>
            </motion.div>
          )}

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
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span className="text-green-800 dark:text-green-200 font-medium">{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Formulaire d'inscription */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 border border-gray-100 dark:border-gray-700"
        >
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Informations personnelles */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <span>Informations Personnelles</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Prénom *
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nom *
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Date de naissance
                  </label>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Lieu de naissance
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Sexe
                  </label>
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

            {/* Informations de contact */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                  <Phone className="w-4 h-4 text-white" />
                </div>
                <span>Coordonnées</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Téléphone
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Adresse
                  </label>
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
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-4 h-4 text-white" />
                </div>
                <span>Informations Professionnelles</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Matières enseignées
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Diplôme principal
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Années d'expérience
                  </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Établissements précédents
                  </label>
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
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-4 h-4 text-white" />
                </div>
                <span>Informations Administratives</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Date d'embauche
                  </label>
                  <input
                    type="date"
                    name="hire_date"
                    value={formData.hire_date}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Type de rémunération
                  </label>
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
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Salaire mensuel (FCFA)
                    </label>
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
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Tarif horaire (FCFA)
                    </label>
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
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Type de contrat
                  </label>
                  <select
                    name="contract_type"
                    value={formData.contract_type}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    {contractTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Statut
                  </label>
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
            <div className="flex space-x-4 pt-6 border-t border-gray-200 dark:border-gray-600">
              <motion.button
                type="button"
                onClick={resetForm}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Réinitialiser
              </motion.button>
              
              <motion.button
                type="submit"
                disabled={loading || indexBuilding}
                whileHover={{ scale: (loading || indexBuilding) ? 1 : 1.02 }}
                whileTap={{ scale: (loading || indexBuilding) ? 1 : 0.98 }}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-xl font-medium hover:shadow-lg transition-shadow flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Inscription en cours...</span>
                  </>
                ) : indexBuilding ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>En attente de l'index...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    <span>Inscrire le Professeur</span>
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default TeacherRegistration;
