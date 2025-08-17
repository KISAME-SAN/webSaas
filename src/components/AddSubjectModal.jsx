import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, Calculator, AlertCircle } from 'lucide-react';

const AddSubjectModal = ({ isOpen, onClose, onSubmit, className }) => {
  const [formData, setFormData] = useState({
    name: '',
    coefficient: 1
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Matières communes suggérées
  const commonSubjects = [
    { name: 'Mathématiques', coefficient: 4 },
    { name: 'Français', coefficient: 4 },
    { name: 'Anglais', coefficient: 3 },
    { name: 'Histoire-Géographie', coefficient: 3 },
    { name: 'Sciences Physiques', coefficient: 3 },
    { name: 'Sciences de la Vie et de la Terre', coefficient: 3 },
    { name: 'Éducation Civique et Morale', coefficient: 2 },
    { name: 'Arts Plastiques', coefficient: 2 },
    { name: 'Éducation Musicale', coefficient: 2 },
    { name: 'Éducation Physique et Sportive', coefficient: 2 },
    { name: 'Informatique', coefficient: 2 },
    { name: 'Travaux Pratiques', coefficient: 2 }
  ];

  // Coefficients suggérés selon le niveau de classe
  const getCoefficientSuggestions = (className) => {
    if (['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'].includes(className)) {
      // Niveau primaire
      return [
        { value: 1, label: '1 (Matière secondaire)' },
        { value: 2, label: '2 (Matière importante)' },
        { value: 3, label: '3 (Matière principale)' },
        { value: 4, label: '4 (Matière fondamentale)' }
      ];
    } else {
      // Niveau secondaire
      return [
        { value: 1, label: '1 (Coefficient faible)' },
        { value: 2, label: '2 (Coefficient moyen)' },
        { value: 3, label: '3 (Coefficient élevé)' },
        { value: 4, label: '4 (Coefficient maximum)' },
        { value: 5, label: '5 (Matière spéciale)' }
      ];
    }
  };

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: '',
        coefficient: 1
      });
      setErrors({});
    }
  }, [isOpen]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Le nom de la matière est requis';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Le nom doit contenir au moins 2 caractères';
    }

    if (formData.coefficient < 1 || formData.coefficient > 10) {
      newErrors.coefficient = 'Le coefficient doit être entre 1 et 10';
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
      await new Promise(resolve => setTimeout(resolve, 800));
      
      onSubmit({
        ...formData,
        name: formData.name.trim()
      });

      setFormData({
        name: '',
        coefficient: 1
      });
    } catch (error) {
      console.error('Erreur lors de la création:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setFormData({
      name: suggestion.name,
      coefficient: suggestion.coefficient
    });
    // Clear errors when user selects a suggestion
    if (errors.name) {
      setErrors(prev => ({ ...prev, name: null }));
    }
  };

  const coefficientSuggestions = getCoefficientSuggestions(className);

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
          className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Nouvelle matière
                </h2>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  Classe de {className}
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
          <div className="p-6 max-h-[calc(90vh-140px)] overflow-y-auto">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nom de la matière */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nom de la matière *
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
                  placeholder="Ex: Mathématiques, Français, Histoire..."
                  className={`w-full px-4 py-3 rounded-2xl border transition-colors ${
                    errors.name
                      ? 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-600'
                      : 'border-gray-300 dark:border-gray-600'
                  } bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                />
                {errors.name && (
                  <div className="mt-2 flex items-center space-x-2 text-red-600 dark:text-red-400">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">{errors.name}</span>
                  </div>
                )}
              </div>

              {/* Suggestions de matières */}
              {formData.name === '' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Suggestions de matières
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {commonSubjects.slice(0, 8).map((subject, index) => (
                      <motion.button
                        key={index}
                        type="button"
                        onClick={() => handleSuggestionClick(subject)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="p-3 text-left text-sm bg-gray-50 dark:bg-gray-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-indigo-300 transition-all"
                      >
                        {subject.name}
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* Coefficient */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Coefficient *
                </label>
                
                {/* Sélection rapide des coefficients */}
                <div className="grid grid-cols-4 gap-2 mb-4">
                  {coefficientSuggestions.map((coeff) => (
                    <motion.button
                      key={coeff.value}
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, coefficient: coeff.value }));
                        if (errors.coefficient) {
                          setErrors(prev => ({ ...prev, coefficient: null }));
                        }
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`p-3 rounded-xl border-2 transition-all text-center ${
                        formData.coefficient === coeff.value
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300'
                          : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center justify-center space-x-1">
                        <Calculator className="w-4 h-4" />
                        <span className="font-bold">{coeff.value}</span>
                      </div>
                    </motion.button>
                  ))}
                </div>

                {/* Input manuel pour coefficient personnalisé */}
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-2">
                    Ou saisir un coefficient personnalisé :
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.coefficient}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, coefficient: parseInt(e.target.value) || 1 }));
                      if (errors.coefficient) {
                        setErrors(prev => ({ ...prev, coefficient: null }));
                      }
                    }}
                    className={`w-full px-4 py-3 rounded-2xl border transition-colors ${
                      errors.coefficient
                        ? 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-600'
                        : 'border-gray-300 dark:border-gray-600'
                    } bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                  />
                  {errors.coefficient && (
                    <div className="mt-2 flex items-center space-x-2 text-red-600 dark:text-red-400">
                      <AlertCircle className="w-4 h-4" />
                      <span className="text-sm">{errors.coefficient}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Résumé */}
              {formData.name && (
                <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl">
                  <h4 className="text-sm font-medium text-indigo-900 dark:text-indigo-100 mb-2">
                    Résumé de la matière
                  </h4>
                  <div className="text-sm text-indigo-700 dark:text-indigo-300 space-y-1">
                    <p><span className="font-medium">Nom :</span> {formData.name}</p>
                    <p><span className="font-medium">Coefficient :</span> {formData.coefficient}</p>
                    <p><span className="font-medium">Classe :</span> {className}</p>
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Footer */}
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
              onClick={handleSubmit}
              disabled={loading || !formData.name.trim()}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Création...</span>
                </>
              ) : (
                <span>Créer la matière</span>
              )}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AddSubjectModal;
