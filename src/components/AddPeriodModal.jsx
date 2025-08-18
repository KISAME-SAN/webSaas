import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, FileText, Users, CheckSquare, Square, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useRealClassesAndStudents } from '../hooks/useRealClassesAndStudents';

const AddPeriodModal = ({ isOpen, onClose, onSubmit, editMode = false, initialData = null }) => {
  const { user } = useAuth();
  
  // Hook pour récupérer les vraies classes depuis Firebase
  const { 
    classes: realClasses, 
    getClassNames, 
    loading: classesLoading 
  } = useRealClassesAndStudents(user?.uid);
  const [formData, setFormData] = useState({
    name: '',
    type: 'semestre',
    classes: []
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Transformation des vraies classes Firebase en format utilisable
  const availableClasses = realClasses.map(cls => ({
    id: cls.id,
    name: cls.name,
    level: cls.level,
    schoolYear: cls.school_year,
    maxStudents: cls.max_students,
    studentCount: cls.student_count || 0
  }));

  // Grouper les classes par niveau
  const classLevels = availableClasses.reduce((acc, cls) => {
    const level = cls.level;
    if (!acc[level]) {
      acc[level] = [];
    }
    acc[level].push(cls);
    return acc;
  }, {});

  // Mapper les niveaux pour un affichage plus lisible
  const levelDisplayNames = {
    'CI': 'Cours d\'Initiation',
    'CP': 'Cours Préparatoire', 
    'CE1': 'Cours Élémentaire 1ère année',
    'CE2': 'Cours Élémentaire 2ème année',
    'CM1': 'Cours Moyen 1ère année',
    'CM2': 'Cours Moyen 2ème année',
    '6e': 'Sixième',
    '5e': 'Cinquième',
    '4e': 'Quatrième', 
    '3e': 'Troisième',
    '2nde': 'Seconde',
    '1ère': 'Première',
    'Terminale': 'Terminale'
  };

  useEffect(() => {
    if (isOpen) {
      if (editMode && initialData) {
        // Mode édition : pré-remplir avec les données existantes
        const classIds = [];
        if (initialData.classes && Array.isArray(initialData.classes)) {
          // Trouver les IDs des classes à partir des noms
          initialData.classes.forEach(className => {
            const classObj = availableClasses.find(c => c.name === className);
            if (classObj) {
              classIds.push(classObj.id);
            }
          });
        }
        
        setFormData({
          name: initialData.name || '',
          type: initialData.type || 'semestre',
          classes: classIds
        });
      } else {
        // Mode création : formulaire vide
        setFormData({
          name: '',
          type: 'semestre',
          classes: []
        });
      }
      setErrors({});
    }
  }, [isOpen, editMode, initialData, availableClasses]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Le nom est requis';
    } else if (formData.name.trim().length < 3) {
      newErrors.name = 'Le nom doit contenir au moins 3 caractères';
    }

    if (formData.classes.length === 0) {
      newErrors.classes = 'Veuillez sélectionner au moins une classe';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    
    try {
      // Simulation d'un appel API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const selectedClassNames = formData.classes.map(classId => {
        const classObj = availableClasses.find(c => c.id === classId);
        return classObj ? classObj.name : classId;
      });

      onSubmit({
        ...formData,
        classes: selectedClassNames
      });

      setFormData({
        name: '',
        type: 'semestre',
        classes: []
      });
    } catch (error) {
      console.error('Erreur lors de la création:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleClass = (classId) => {
    setFormData(prev => ({
      ...prev,
      classes: prev.classes.includes(classId)
        ? prev.classes.filter(id => id !== classId)
        : [...prev.classes, classId]
    }));
    
    // Clear error when user starts selecting classes
    if (errors.classes) {
      setErrors(prev => ({ ...prev, classes: null }));
    }
  };

  const toggleAllInLevel = (level) => {
    const levelClasses = classLevels[level] || [];
    const allSelected = levelClasses.every(c => formData.classes.includes(c.id));
    
    if (allSelected) {
      // Deselect all classes in this level
      setFormData(prev => ({
        ...prev,
        classes: prev.classes.filter(id => !levelClasses.map(c => c.id).includes(id))
      }));
    } else {
      // Select all classes in this level
      const levelClassIds = levelClasses.map(c => c.id);
      setFormData(prev => ({
        ...prev,
        classes: [...new Set([...prev.classes, ...levelClassIds])]
      }));
    }
  };

  const isLevelFullySelected = (level) => {
    const levelClasses = classLevels[level] || [];
    return levelClasses.length > 0 && levelClasses.every(c => formData.classes.includes(c.id));
  };

  const isLevelPartiallySelected = (level) => {
    const levelClasses = classLevels[level] || [];
    return levelClasses.some(c => formData.classes.includes(c.id)) && !isLevelFullySelected(level);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[100]"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl text-white">
                {formData.type === 'semestre' ? (
                  <Calendar className="w-6 h-6" />
                ) : (
                  <FileText className="w-6 h-6" />
                )}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {editMode ? 'Modifier la période' : 'Nouvelle période'}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  {editMode ? 'Modifiez les paramètres de cette période' : 'Créez un semestre ou un examen interne'}
                </p>
              </div>
            </div>
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6 max-h-[calc(90vh-200px)] overflow-y-auto">
            {/* Nom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nom de la période *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, name: e.target.value }));
                  if (errors.name) {
                    setErrors(prev => ({ ...prev, name: null }));
                  }
                }}
                placeholder="Ex: Premier Semestre 2024-2025, Examen de Noël 2024..."
                className={`w-full px-4 py-3 rounded-2xl border transition-colors ${
                  errors.name
                    ? 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-600'
                    : 'border-gray-300 dark:border-gray-600'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500`}
              />
              {errors.name && (
                <div className="mt-2 flex items-center space-x-2 text-red-600 dark:text-red-400">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">{errors.name}</span>
                </div>
              )}
            </div>

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Type de période *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'semestre' }))}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    formData.type === 'semestre'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-blue-300'
                  }`}
                >
                  <Calendar className="w-8 h-8 mx-auto mb-2" />
                  <div className="text-sm font-medium">Semestre</div>
                  <div className="text-xs opacity-75">Période d'évaluation longue</div>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'examen' }))}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    formData.type === 'examen'
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                      : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-purple-300'
                  }`}
                >
                  <FileText className="w-8 h-8 mx-auto mb-2" />
                  <div className="text-sm font-medium">Examen interne</div>
                  <div className="text-xs opacity-75">Évaluation ponctuelle</div>
                </motion.button>
              </div>
            </div>

            {/* Classes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Classes concernées *
              </label>
              {errors.classes && (
                <div className="mb-3 flex items-center space-x-2 text-red-600 dark:text-red-400">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">{errors.classes}</span>
                </div>
              )}
              
              {classesLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500 mx-auto mb-4"></div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Chargement des classes...</p>
                </div>
              ) : Object.keys(classLevels).length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                    <Users className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Aucune classe disponible
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Vous devez d'abord créer des classes dans la section "Gestion des Classes".
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(classLevels).map(([level, levelClasses]) => {
                    const fullySelected = isLevelFullySelected(level);
                    const partiallySelected = isLevelPartiallySelected(level);
                    const displayName = levelDisplayNames[level] || level;

                    return (
                      <div key={level} className="border border-gray-200 dark:border-gray-600 rounded-2xl p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                            {displayName} ({levelClasses.length} classe{levelClasses.length > 1 ? 's' : ''})
                          </h4>
                          {levelClasses.length > 1 && (
                            <motion.button
                              type="button"
                              onClick={() => toggleAllInLevel(level)}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="text-xs text-violet-600 hover:text-violet-800 dark:text-violet-400 dark:hover:text-violet-300 font-medium"
                            >
                              {fullySelected ? 'Tout désélectionner' : 'Tout sélectionner'}
                            </motion.button>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {levelClasses.map((classItem) => {
                            const isSelected = formData.classes.includes(classItem.id);
                            return (
                              <motion.button
                                key={classItem.id}
                                type="button"
                                onClick={() => toggleClass(classItem.id)}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className={`p-3 rounded-xl border transition-all text-sm font-medium flex items-center justify-between ${
                                  isSelected
                                    ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300'
                                    : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-violet-300'
                                }`}
                              >
                                <div className="flex items-center space-x-2">
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                  <span>{classItem.name}</span>
                                </div>
                                <span className="text-xs opacity-75">
                                  {classItem.studentCount}/{classItem.maxStudents}
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {formData.classes.length > 0 && (
                <div className="mt-4 p-3 bg-violet-50 dark:bg-violet-900/20 rounded-xl">
                  <div className="flex items-center space-x-2 text-violet-700 dark:text-violet-300">
                    <Users className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {formData.classes.length} classe{formData.classes.length > 1 ? 's' : ''} sélectionnée{formData.classes.length > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <form onSubmit={handleSubmit}>
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
              <motion.button
                type="button"
                onClick={onClose}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-6 py-2.5 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Annuler
              </motion.button>
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                className="px-6 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Création...</span>
                  </>
                ) : (
                  <span>{editMode ? 'Modifier la période' : 'Enregistrer la période'}</span>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AddPeriodModal;
