import { motion } from 'framer-motion';
import { 
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  GraduationCap,
  Heart,
  Users,
  Clock,
  FileText,
  AlertTriangle
} from 'lucide-react';

const StudentProfileModal = ({ 
  isOpen, 
  onClose, 
  student, 
  classes, 
  statusOptions 
}) => {
  if (!isOpen || !student) return null;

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

  const age = calculateAge(student.date_of_birth || student.birth_date);
  const statusOption = statusOptions.find(opt => opt.value === student.status);
  const studentClass = student.class || classes.find(c => c.id === (student.classId || student.class_id));

  const formatStudentNumber = (number) => {
    return String(number || 0).padStart(3, '0');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR');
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
              {formatStudentNumber(student.student_number)}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {student.first_name} {student.last_name}
              </h2>
              <div className="flex items-center space-x-2 mt-1">
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                  statusOption?.color === 'green' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                  statusOption?.color === 'blue' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                  statusOption?.color === 'yellow' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}>
                  {statusOption?.label || student.status}
                </span>
                {studentClass && (
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    • {studentClass.name} ({studentClass.level})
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
            
            {/* Informations de l'élève */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                  <User className="w-5 h-5 text-primary-500" />
                  <span>Informations de l'élève</span>
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Date de naissance</span>
                      <p className="text-gray-900 dark:text-white">
                        {(student.date_of_birth || student.birth_date) ? (
                          <>
                            {formatDate(student.date_of_birth || student.birth_date)}
                            {age && <span className="text-gray-500 dark:text-gray-400 ml-2">({age} ans)</span>}
                          </>
                        ) : '-'}
                      </p>
                    </div>
                  </div>

                  {student.place_of_birth && (
                    <div className="flex items-center space-x-3">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Lieu de naissance</span>
                        <p className="text-gray-900 dark:text-white">{student.place_of_birth}</p>
                      </div>
                    </div>
                  )}

                  {student.gender && (
                    <div className="flex items-center space-x-3">
                      <User className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Sexe</span>
                        <p className="text-gray-900 dark:text-white">
                          {student.gender === 'M' ? 'Masculin' : student.gender === 'F' ? 'Féminin' : student.gender}
                        </p>
                      </div>
                    </div>
                  )}

                  {studentClass && (
                    <div className="flex items-center space-x-3">
                      <GraduationCap className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Classe</span>
                        <p className="text-gray-900 dark:text-white">
                          {studentClass.name} - {studentClass.level}
                        </p>
                      </div>
                    </div>
                  )}

                  {student.address && (
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Adresse</span>
                        <p className="text-gray-900 dark:text-white">{student.address}</p>
                      </div>
                    </div>
                  )}

                  {(student.student_phone || student.phone) && (
                    <div className="flex items-center space-x-3">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Téléphone élève</span>
                        <p className="text-gray-900 dark:text-white font-mono">
                          {student.student_phone || student.phone}
                        </p>
                      </div>
                    </div>
                  )}

                  {(student.student_email || student.email) && (
                    <div className="flex items-center space-x-3">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Email élève</span>
                        <p className="text-gray-900 dark:text-white">
                          {student.student_email || student.email}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Informations médicales */}
              {(student.medical_notes || student.allergies) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Heart className="w-5 h-5 text-red-500" />
                    <span>Informations médicales</span>
                  </h3>
                  <div className="space-y-4">
                    {student.allergies && (
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="w-4 h-4 text-orange-400 mt-1" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Allergies</span>
                          <p className="text-gray-900 dark:text-white">{student.allergies}</p>
                        </div>
                      </div>
                    )}

                    {student.medical_notes && (
                      <div className="flex items-start space-x-3">
                        <FileText className="w-4 h-4 text-gray-400 mt-1" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Notes médicales</span>
                          <p className="text-gray-900 dark:text-white">{student.medical_notes}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Informations des parents */}
            <div className="space-y-6">
              {/* Parent 1 */}
              {(student.parent1_first_name || student.parent1_name) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Users className="w-5 h-5 text-primary-500" />
                    <span>Parent 1</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <User className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Nom</span>
                        <p className="text-gray-900 dark:text-white">
                          {student.parent1_first_name ? 
                            `${student.parent1_first_name} ${student.parent1_last_name || ''}`.trim() : 
                            student.parent1_name || '-'
                          }
                        </p>
                      </div>
                    </div>

                    {student.parent1_relationship && (
                      <div className="flex items-center space-x-3">
                        <Heart className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Relation</span>
                          <p className="text-gray-900 dark:text-white capitalize">{student.parent1_relationship}</p>
                        </div>
                      </div>
                    )}

                    {student.parent1_phone && (
                      <div className="flex items-center space-x-3">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Téléphone</span>
                          <p className="text-gray-900 dark:text-white font-mono">{student.parent1_phone}</p>
                        </div>
                      </div>
                    )}

                    {student.parent1_email && (
                      <div className="flex items-center space-x-3">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Email</span>
                          <p className="text-gray-900 dark:text-white">{student.parent1_email}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Parent 2 */}
              {(student.parent2_first_name || student.parent2_name) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Users className="w-5 h-5 text-secondary-500" />
                    <span>Parent 2</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <User className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Nom</span>
                        <p className="text-gray-900 dark:text-white">
                          {student.parent2_first_name ? 
                            `${student.parent2_first_name} ${student.parent2_last_name || ''}`.trim() : 
                            student.parent2_name || '-'
                          }
                        </p>
                      </div>
                    </div>

                    {student.parent2_relationship && (
                      <div className="flex items-center space-x-3">
                        <Heart className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Relation</span>
                          <p className="text-gray-900 dark:text-white capitalize">{student.parent2_relationship}</p>
                        </div>
                      </div>
                    )}

                    {student.parent2_phone && (
                      <div className="flex items-center space-x-3">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Téléphone</span>
                          <p className="text-gray-900 dark:text-white font-mono">{student.parent2_phone}</p>
                        </div>
                      </div>
                    )}

                    {student.parent2_email && (
                      <div className="flex items-center space-x-3">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Email</span>
                          <p className="text-gray-900 dark:text-white">{student.parent2_email}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Métadonnées */}
              {student.enrollment_date && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Clock className="w-5 h-5 text-primary-500" />
                    <span>Informations d'inscription</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Date d'inscription</span>
                        <p className="text-gray-900 dark:text-white">{formatDate(student.enrollment_date)}</p>
                      </div>
                    </div>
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

export default StudentProfileModal;
