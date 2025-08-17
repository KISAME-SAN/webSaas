import { motion } from 'framer-motion';
import { 
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  GraduationCap,
  Briefcase,
  Award,
  Building,
  Clock,
  DollarSign,
  FileText
} from 'lucide-react';

const TeacherProfileModal = ({ 
  isOpen, 
  onClose, 
  teacher, 
  statusOptions, 
  contractTypes 
}) => {
  if (!isOpen || !teacher) return null;

  // Fonction pour calculer l'âge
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
  const statusOption = statusOptions.find(opt => opt.value === teacher.status);
  const contractOption = contractTypes.find(ct => ct.value === teacher.contract_type);

  const formatTeacherNumber = (number) => {
    return String(number || 0).padStart(3, '0');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const formatCurrency = (amount) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA';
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
        {/* Header */}
        <div className="flex justify-between items-center p-8 pb-6 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              {formatTeacherNumber(teacher.teacher_number)}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {teacher.first_name} {teacher.last_name}
              </h2>
              <div className="flex items-center space-x-2 mt-1">
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                  statusOption?.color === 'green' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                  statusOption?.color === 'blue' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                  statusOption?.color === 'yellow' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
                  statusOption?.color === 'red' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}>
                  {statusOption?.label || teacher.status}
                </span>
                {teacher.subject_specialties && (
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    • {teacher.subject_specialties}
                  </span>
                )}
              </div>
            </div>
          </div>
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </motion.button>
        </div>

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Informations personnelles */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                  <User className="w-5 h-5 text-primary-500" />
                  <span>Informations personnelles</span>
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Date de naissance</span>
                      <p className="text-gray-900 dark:text-white">
                        {teacher.date_of_birth ? (
                          <>
                            {formatDate(teacher.date_of_birth)}
                            {age && <span className="text-gray-500 dark:text-gray-400 ml-2">({age} ans)</span>}
                          </>
                        ) : '-'}
                      </p>
                    </div>
                  </div>

                  {teacher.place_of_birth && (
                    <div className="flex items-center space-x-3">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Lieu de naissance</span>
                        <p className="text-gray-900 dark:text-white">{teacher.place_of_birth}</p>
                      </div>
                    </div>
                  )}

                  {teacher.gender && (
                    <div className="flex items-center space-x-3">
                      <User className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Sexe</span>
                        <p className="text-gray-900 dark:text-white">
                          {teacher.gender === 'M' ? 'Masculin' : teacher.gender === 'F' ? 'Féminin' : teacher.gender}
                        </p>
                      </div>
                    </div>
                  )}

                  {teacher.phone && (
                    <div className="flex items-center space-x-3">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Téléphone</span>
                        <p className="text-gray-900 dark:text-white font-mono">{teacher.phone}</p>
                      </div>
                    </div>
                  )}

                  {teacher.email && (
                    <div className="flex items-center space-x-3">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Email</span>
                        <p className="text-gray-900 dark:text-white">{teacher.email}</p>
                      </div>
                    </div>
                  )}

                  {teacher.address && (
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Adresse</span>
                        <p className="text-gray-900 dark:text-white">{teacher.address}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Informations professionnelles */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                  <GraduationCap className="w-5 h-5 text-primary-500" />
                  <span>Informations professionnelles</span>
                </h3>
                <div className="space-y-4">
                  {teacher.diploma && (
                    <div className="flex items-center space-x-3">
                      <Award className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Diplôme principal</span>
                        <p className="text-gray-900 dark:text-white">{teacher.diploma}</p>
                      </div>
                    </div>
                  )}

                  {teacher.experience_years !== null && teacher.experience_years !== undefined && (
                    <div className="flex items-center space-x-3">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Expérience</span>
                        <p className="text-gray-900 dark:text-white">
                          {teacher.experience_years} {teacher.experience_years > 1 ? 'années' : 'année'}
                        </p>
                      </div>
                    </div>
                  )}

                  {teacher.previous_schools && (
                    <div className="flex items-start space-x-3">
                      <Building className="w-4 h-4 text-gray-400 mt-1" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Établissements précédents</span>
                        <p className="text-gray-900 dark:text-white">{teacher.previous_schools}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Informations administratives */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                  <Briefcase className="w-5 h-5 text-primary-500" />
                  <span>Informations administratives</span>
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Date d'embauche</span>
                      <p className="text-gray-900 dark:text-white">{formatDate(teacher.hire_date)}</p>
                    </div>
                  </div>

                  {teacher.contract_type && (
                    <div className="flex items-center space-x-3">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Type de contrat</span>
                        <p className="text-gray-900 dark:text-white">
                          {contractOption?.fullLabel || contractOption?.label || teacher.contract_type}
                        </p>
                      </div>
                    </div>
                  )}

                  {teacher.salary_type && (
                    <div className="flex items-center space-x-3">
                      <DollarSign className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Rémunération</span>
                        <div className="text-gray-900 dark:text-white">
                          {teacher.salary_type === 'monthly' ? (
                            <div>
                              <p>Salaire mensuel: {formatCurrency(teacher.salary)}</p>
                            </div>
                          ) : teacher.salary_type === 'hourly' ? (
                            <div>
                              <p>Tarif horaire: {formatCurrency(teacher.hourly_rate)}</p>
                            </div>
                          ) : (
                            <p>Non spécifié</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Métadonnées */}
              {(teacher.created_at || teacher.updated_at) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Clock className="w-5 h-5 text-primary-500" />
                    <span>Historique</span>
                  </h3>
                  <div className="space-y-4">
                    {teacher.created_at && (
                      <div className="flex items-center space-x-3">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Créé le</span>
                          <p className="text-gray-900 dark:text-white">
                            {formatDate(teacher.created_at)} à {new Date(teacher.created_at).toLocaleTimeString('fr-FR')}
                          </p>
                        </div>
                      </div>
                    )}

                    {teacher.updated_at && teacher.updated_at !== teacher.created_at && (
                      <div className="flex items-center space-x-3">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Dernière modification</span>
                          <p className="text-gray-900 dark:text-white">
                            {formatDate(teacher.updated_at)} à {new Date(teacher.updated_at).toLocaleTimeString('fr-FR')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end items-center p-8 pt-6 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
          >
            Fermer
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default TeacherProfileModal;
