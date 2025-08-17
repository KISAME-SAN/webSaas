import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UserPlus, 
  Save, 
  X, 
  AlertCircle,
  Users,
  Mail,
  Phone,
  MapPin,
  Calendar,
  User
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { classesService, studentsService } from '../lib/firestore';
import DashboardLayout from '../components/DashboardLayout';

const StudentRegistration = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    // Informations élève
    first_name: '',
    last_name: '',
    date_of_birth: '',
    place_of_birth: '',
    gender: '',
    class_id: '',
    student_phone: '',
    student_email: '',
    
    // Adresse
    address: '',
    
    // Contact parent 1
    parent1_first_name: '',
    parent1_last_name: '',
    parent1_relationship: 'père',
    parent1_phone: '',
    parent1_email: '',
    
    // Contact parent 2 (optionnel)
    parent2_first_name: '',
    parent2_last_name: '',
    parent2_relationship: 'mère',
    parent2_phone: '',
    parent2_email: '',
    
    // Informations médicales
    medical_notes: '',
    allergies: ''
  });

  const [studentNumber, setStudentNumber] = useState('');
  const [studentId, setStudentId] = useState(0);

  // Charger les classes disponibles et générer le numéro étudiant
  useEffect(() => {
    if (user) {
      fetchClasses();
      generateNextStudentId();
      generateNextStudentNumber();
    }
  }, [user]);

  const generateNextStudentId = async () => {
    try {
      // Récupérer tous les élèves pour cet utilisateur
      const { data, error } = await studentsService.getByUserId(user.uid);

      if (error) throw new Error(error);
      
      // Le prochain ID sera le nombre total d'élèves (ou 0 si aucun élève)
      const nextId = data ? data.length : 0;
      setStudentId(nextId);
    } catch (err) {
      console.error('Error generating student ID:', err);
      setStudentId(0);
    }
  };

  const generateNextStudentNumber = async () => {
    try {
      // Récupérer tous les élèves pour cet utilisateur
      const { data, error } = await studentsService.getByUserId(user.uid);

      if (error) throw new Error(error);

      let nextNumber;
      if (data && data.length > 0) {
        // Trouver le numéro le plus élevé
        const studentNumbers = data.map(s => s.student_number || 0);
        const maxNumber = Math.max(...studentNumbers);
        nextNumber = maxNumber + 1;
      } else {
        // Premier étudiant pour cet utilisateur
        nextNumber = 1;
      }
      
      setStudentNumber(nextNumber.toString());
    } catch (err) {
      console.error('Error generating student number:', err);
      // En cas d'erreur, utiliser un nombre aléatoire
      const random = Math.floor(Math.random() * 1000) + 1;
      setStudentNumber(random.toString());
    }
  };

  const fetchClasses = async () => {
    try {
      console.log('🏫 [DEBUG] Récupération des classes pour StudentRegistration');
      const { data, error } = await classesService.getByUserId(user.uid);

      if (error) throw new Error(error);
      
      console.log('🏫 [DEBUG] Classes récupérées:', data);
      setClasses(data || []);
    } catch (err) {
      console.error('❌ Error fetching classes:', err);
      setError('Erreur lors du chargement des classes');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const generateStudentNumber = () => {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `${year}${random}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    console.log('🎓 [DEBUG] Creating student with data:', formData);
    console.log('🎓 [DEBUG] User UID:', user?.uid);

    if (!user || !user.uid) {
      setError('Utilisateur non connecté');
      setLoading(false);
      return;
    }

    try {
      // Obtenir le prochain numéro d'élève
      const nextNumber = await getNextStudentNumber();
      
      // Préparer les données de l'élève pour Firebase
      const studentData = {
        // Informations élève
        first_name: formData.first_name,
        last_name: formData.last_name,
        date_of_birth: formData.date_of_birth,
        place_of_birth: formData.place_of_birth || null,
        gender: formData.gender,
        classId: formData.class_id, // Firebase utilise classId
        address: formData.address,

        // Coordonnées élève
        student_phone: formData.student_phone || null,
        student_email: formData.student_email || null,
        // compat héritage
        phone: formData.student_phone || null,
        email: formData.student_email || null,

        // Parents
        parent1_first_name: formData.parent1_first_name,
        parent1_last_name: formData.parent1_last_name,
        parent1_relationship: formData.parent1_relationship,
        parent1_phone: formData.parent1_phone,
        parent1_email: formData.parent1_email || null,
        parent2_first_name: formData.parent2_first_name || null,
        parent2_last_name: formData.parent2_last_name || null,
        parent2_relationship: formData.parent2_relationship || null,
        parent2_phone: formData.parent2_phone || null,
        parent2_email: formData.parent2_email || null,
        parent1_name: `${formData.parent1_first_name} ${formData.parent1_last_name}`,
        parent2_name: formData.parent2_first_name ? `${formData.parent2_first_name} ${formData.parent2_last_name}` : null,

        // Médical
        medical_notes: formData.medical_notes || null,
        allergies: formData.allergies || null,

        // Divers
        userId: user.uid, // Firebase utilise userId
        student_number: nextNumber,
        status: 'active',
        enrollment_date: new Date().toISOString()
      };

      console.log('🎓 [DEBUG] Creating student with final data:', studentData);
      
      const { data, error } = await studentsService.create(studentData);

      if (error) throw new Error(error);

      console.log('🎓 [DEBUG] Student created successfully:', data);
      setSuccess('Élève inscrit avec succès !');
      
      // Réinitialiser le formulaire et générer un nouveau numéro
      setTimeout(() => {
        setFormData({
          first_name: '', last_name: '', date_of_birth: '', place_of_birth: '',
          gender: '', class_id: '', student_phone: '', student_email: '', address: '',
          parent1_first_name: '', parent1_last_name: '', parent1_relationship: 'père',
          parent1_phone: '', parent1_email: '', parent2_first_name: '',
          parent2_last_name: '', parent2_relationship: 'mère', parent2_phone: '',
          parent2_email: '', medical_notes: '', allergies: ''
        });
        generateNextStudentId();
        generateNextStudentNumber();
        setSuccess('');
      }, 3000);
      
    } catch (err) {
      console.error('❌ Full error details:', err);
      setError(`Erreur lors de l'inscription de l'élève: ${err.message}`);
    } finally {
      setLoading(false);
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

  const resetForm = () => {
    setFormData({
      first_name: '', last_name: '', date_of_birth: '', place_of_birth: '',
      gender: '', class_id: '', student_phone: '', student_email: '', address: '',
      parent1_first_name: '', parent1_last_name: '', parent1_relationship: 'père',
      parent1_phone: '', parent1_email: '', parent2_first_name: '',
      parent2_last_name: '', parent2_relationship: 'mère', parent2_phone: '',
      parent2_email: '', medical_notes: '', allergies: ''
    });
    generateNextStudentId();
    generateNextStudentNumber();
    setError('');
    setSuccess('');
  };

  return (
    <DashboardLayout 
      title="Inscription Élèves" 
      subtitle="Inscrivez de nouveaux élèves dans votre établissement"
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

      {/* ID Élève simple en haut à droite */}
      <div className="mb-6 flex justify-end">
        <div className="w-32">
          <label className="block text-sm font-medium text-gray-700 mb-2">ID Élève</label>
          <input
            type="text"
            value={studentId.toString().padStart(3, '0')}
            readOnly
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-not-allowed text-center"
            placeholder="000"
          />
        </div>
      </div>

      {/* Formulaire d'inscription */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100">
        <form onSubmit={handleSubmit} className="p-8">
          <div className="space-y-8">
            {/* Section Informations Élève */}
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Informations de l'élève</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prénom *</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Prénom de l'élève"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom *</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Nom de famille"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date de naissance *</label>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Lieu de naissance</label>
                  <input
                    type="text"
                    name="place_of_birth"
                    value={formData.place_of_birth}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Ville de naissance"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sexe *</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Classe *</label>
                  <select
                    name="class_id"
                    value={formData.class_id}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Choisir une classe</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} - {cls.level} ({cls.school_year})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone élève 
                    <span className="text-gray-400 text-xs font-normal">(optionnel)</span>
                  </label>
                  <input
                    type="tel"
                    name="student_phone"
                    value={formData.student_phone}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="06 12 34 56 78 (optionnel)"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email élève 
                    <span className="text-gray-400 text-xs font-normal">(optionnel)</span>
                  </label>
                  <input
                    type="email"
                    name="student_email"
                    value={formData.student_email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="eleve@example.com (optionnel)"
                  />
                </div>
              </div>
            </div>

            {/* Section Adresse */}
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Adresse</h3>
              </div>
              
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Adresse complète *</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Adresse complète avec ville et code postal"
                  />
                </div>
              </div>
            </div>

            {/* Section Contact Parent 1 */}
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Contact Parent 1 *</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prénom *</label>
                  <input
                    type="text"
                    name="parent1_first_name"
                    value={formData.parent1_first_name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Prénom du parent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom *</label>
                  <input
                    type="text"
                    name="parent1_last_name"
                    value={formData.parent1_last_name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Nom du parent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Lien de parenté *</label>
                  <select
                    name="parent1_relationship"
                    value={formData.parent1_relationship}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="père">Père</option>
                    <option value="mère">Mère</option>
                    <option value="tuteur">Tuteur</option>
                    <option value="grand-parent">Grand-parent</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone *</label>
                  <input
                    type="tel"
                    name="parent1_phone"
                    value={formData.parent1_phone}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="06 12 34 56 78"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email 
                    <span className="text-gray-400 text-xs font-normal">(optionnel)</span>
                  </label>
                  <input
                    type="email"
                    name="parent1_email"
                    value={formData.parent1_email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="parent@example.com (optionnel)"
                  />
                </div>
              </div>
            </div>

            {/* Section Contact Parent 2 (optionnel) */}
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Contact Parent 2 
                  <span className="text-sm font-normal text-gray-500">(optionnel)</span>
                </h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                  <input
                    type="text"
                    name="parent2_first_name"
                    value={formData.parent2_first_name}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Prénom du parent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                  <input
                    type="text"
                    name="parent2_last_name"
                    value={formData.parent2_last_name}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Nom du parent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Lien de parenté</label>
                  <select
                    name="parent2_relationship"
                    value={formData.parent2_relationship}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="mère">Mère</option>
                    <option value="père">Père</option>
                    <option value="tuteur">Tuteur</option>
                    <option value="grand-parent">Grand-parent</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                  <input
                    type="tel"
                    name="parent2_phone"
                    value={formData.parent2_phone}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="06 12 34 56 78"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email 
                    <span className="text-gray-400 text-xs font-normal">(optionnel)</span>
                  </label>
                  <input
                    type="email"
                    name="parent2_email"
                    value={formData.parent2_email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="parent@example.com (optionnel)"
                  />
                </div>
              </div>
            </div>

            {/* Section Informations médicales */}
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Informations médicales
                  <span className="text-sm font-normal text-gray-500">(optionnel)</span>
                </h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Allergies</label>
                  <textarea
                    name="allergies"
                    value={formData.allergies}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                    placeholder="Allergies connues..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes médicales</label>
                  <textarea
                    name="medical_notes"
                    value={formData.medical_notes}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                    placeholder="Informations médicales importantes..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex justify-end space-x-4 mt-8 pt-8 border-t border-gray-200">
            <motion.button
              type="button"
              onClick={resetForm}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center space-x-2"
            >
              <X className="w-4 h-4" />
              <span>Réinitialiser</span>
            </motion.button>
            
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-xl font-medium hover:shadow-lg transition-shadow flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{loading ? 'Inscription...' : 'Inscrire l\'élève'}</span>
            </motion.button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default StudentRegistration;
