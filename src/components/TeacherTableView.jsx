import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  List,
  Eye,
  Edit3,
  Trash2,
  Phone,
  Mail,
  Calendar,
  GraduationCap,
  MapPin,
  User,
  BookOpen,
  Briefcase,
  Award
} from 'lucide-react';

const TeacherTableView = ({ 
  teachers, 
  onViewProfile, 
  onEdit, 
  onDelete, 
  statusOptions, 
  getStatusColor,
  contractTypes 
}) => {
  const [sortField, setSortField] = useState('last_name');
  const [sortDirection, setSortDirection] = useState('asc');

  // Fonction pour calculer l'âge correctement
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

  // Fonction de tri
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Trier les professeurs
  const sortedTeachers = [...teachers].sort((a, b) => {
    let aValue = a[sortField];
    let bValue = b[sortField];
    
    // Gestion des valeurs spéciales
    if (sortField === 'status') {
      aValue = statusOptions.find(opt => opt.value === a.status)?.label || '';
      bValue = statusOptions.find(opt => opt.value === b.status)?.label || '';
    } else if (sortField === 'full_name') {
      aValue = `${a.first_name} ${a.last_name}`;
      bValue = `${b.first_name} ${b.last_name}`;
    } else if (sortField === 'age') {
      aValue = calculateAge(a.date_of_birth) || 0;
      bValue = calculateAge(b.date_of_birth) || 0;
    } else if (sortField === 'contract_type') {
      aValue = contractTypes?.find(ct => ct.value === a.contract_type)?.label || a.contract_type || '';
      bValue = contractTypes?.find(ct => ct.value === b.contract_type)?.label || b.contract_type || '';
    } else if (sortField === 'class_count') {
      aValue = a.assigned_class_count || 0;
      bValue = b.assigned_class_count || 0;
    }
    
    if (aValue === null || aValue === undefined) aValue = '';
    if (bValue === null || bValue === undefined) bValue = '';
    
    if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = bValue.toLowerCase();
    }
    
    if (sortDirection === 'asc') {
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    } else {
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    }
  });

  const SortButton = ({ field, children }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center space-x-1 hover:text-primary-600 dark:hover:text-primary-400 transition-colors group"
    >
      <span>{children}</span>
      <div className="flex flex-col">
        <motion.div
          animate={{ 
            opacity: sortField === field && sortDirection === 'asc' ? 1 : 0.3,
            scale: sortField === field && sortDirection === 'asc' ? 1.2 : 1
          }}
          className="w-0 h-0 border-l-[3px] border-r-[3px] border-b-[4px] border-transparent border-b-current mb-[1px]"
        />
        <motion.div
          animate={{ 
            opacity: sortField === field && sortDirection === 'desc' ? 1 : 0.3,
            scale: sortField === field && sortDirection === 'desc' ? 1.2 : 1
          }}
          className="w-0 h-0 border-l-[3px] border-r-[3px] border-t-[4px] border-transparent border-t-current"
        />
      </div>
    </button>
  );

  return (
    <motion.div
      key="table"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 overflow-hidden"
    >
      {/* En-tête du tableau */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
          <List className="w-5 h-5 text-primary-500" />
          <span>Vue tableau ({teachers.length} professeur{teachers.length > 1 ? 's' : ''})</span>
        </h3>
      </div>

      {/* Tableau responsive */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-900/30 border-b border-gray-200 dark:border-gray-700">
            <tr className="h-12">
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="first_name">PRÉNOM</SortButton>
              </th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="last_name">NOM</SortButton>
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="subject_specialties">MATIÈRES</SortButton>
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="experience_years">EXPÉRIENCE</SortButton>
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="contract_type">CONTRAT</SortButton>
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                TÉLÉPHONE
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="hire_date">EMBAUCHE</SortButton>
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                <SortButton field="status">STATUT</SortButton>
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">
                ACTIONS
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {sortedTeachers.map((teacher, index) => {
              const age = calculateAge(teacher.date_of_birth);
              
              return (
                <motion.tr
                  key={teacher.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group"
                >
                  {/* Prénom */}
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {teacher.first_name || '-'}
                    </div>
                  </td>
                  
                  {/* Nom */}
                  <td className="px-6 py-4">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white uppercase">
                      {teacher.last_name || '-'}
                    </div>
                  </td>
                  
                  {/* Matières */}
                  <td className="px-6 py-4 text-center">
                    {teacher.subject_specialties ? (
                      <div className="text-sm text-gray-900 dark:text-white max-w-32 truncate" title={teacher.subject_specialties}>
                        {teacher.subject_specialties}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </td>
                  
                  {/* Années d'expérience */}
                  <td className="px-6 py-4 text-center">
                    {teacher.experience_years !== null && teacher.experience_years !== undefined ? (
                      <div className="text-sm text-gray-900 dark:text-white font-medium">
                        {teacher.experience_years} ans
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </td>
                  
                  {/* Type de contrat */}
                  <td className="px-6 py-4 text-center">
                    {teacher.contract_type ? (
                      <span className="inline-flex px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                        {contractTypes?.find(ct => ct.value === teacher.contract_type)?.label || teacher.contract_type}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </td>
                  
                  {/* Téléphone */}
                  <td className="px-6 py-4 text-center">
                    {teacher.phone ? (
                      <div className="text-sm text-gray-900 dark:text-white font-mono">
                        {teacher.phone}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </td>
                  
                  {/* Date d'embauche */}
                  <td className="px-6 py-4 text-center">
                    {teacher.hire_date ? (
                      <div className="text-sm text-gray-900 dark:text-white">
                        {new Date(teacher.hire_date).toLocaleDateString('fr-FR')}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </td>
                  
                  {/* Statut */}
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wide ${
                      getStatusColor(teacher.status) === 'green' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                      getStatusColor(teacher.status) === 'blue' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                      getStatusColor(teacher.status) === 'yellow' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
                      getStatusColor(teacher.status) === 'red' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
                    }`}>
                      {statusOptions.find(opt => opt.value === teacher.status)?.label || teacher.status}
                    </span>
                  </td>
                  
                  {/* Actions */}
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <motion.button
                        onClick={() => onViewProfile(teacher)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-1.5 text-gray-400 hover:text-purple-600 rounded transition-colors"
                        title="Voir le profil"
                      >
                        <Eye className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        onClick={() => onEdit(teacher)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded transition-colors"
                        title="Modifier"
                      >
                        <Edit3 className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        onClick={() => onDelete(teacher.id)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* Pied de tableau avec informations */}
      <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
          <div className="flex items-center space-x-4">
            <span>{teachers.length} professeur{teachers.length > 1 ? 's' : ''} affiché{teachers.length > 1 ? 's' : ''}</span>
            {sortField && (
              <span className="flex items-center space-x-1">
                <span>Trié par:</span>
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {sortField === 'full_name' ? 'Nom' :
                   sortField === 'subject_specialties' ? 'Matières' :
                   sortField === 'experience_years' ? 'Expérience' :
                   sortField === 'contract_type' ? 'Contrat' :
                   sortField === 'hire_date' ? 'Embauche' :
                   sortField === 'status' ? 'Statut' : sortField
                  }
                </span>
                <span className="text-xs">
                  ({sortDirection === 'asc' ? 'croissant' : 'décroissant'})
                </span>
              </span>
            )}
          </div>
          <div className="text-xs text-gray-400">
            Cliquez sur les en-têtes pour trier
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default TeacherTableView;
