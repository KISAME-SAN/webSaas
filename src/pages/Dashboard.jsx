import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useStats } from '../hooks/useStats';
import { motion } from 'framer-motion';
import { 
  User, 
  Building, 
  Crown,
  Users,
  GraduationCap,
  UserPlus,
  Calendar,
  BarChart3,
  TrendingUp,
  Zap
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import FirebaseTestComponent from '../components/FirebaseTestComponent';
import { testFirebaseConnection, diagnoseFirebaseConfig } from '../utils/testFirebase';

const Dashboard = () => {
  const { user, userProfile } = useAuth();
  const stats = useStats(user?.uid);
  const [firebaseTest, setFirebaseTest] = useState(null);

  const handleTestFirebase = async () => {
    console.log('🧪 [DASHBOARD] Test Firebase démarré');
    diagnoseFirebaseConfig();
    const result = await testFirebaseConnection();
    setFirebaseTest(result);
  };

  useEffect(() => {
    // Test automatique au chargement si on a des erreurs
    if (stats.error) {
      console.log('🔍 [DASHBOARD] Erreur détectée, test Firebase automatique');
      handleTestFirebase();
    }
  }, [stats.error]);

  return (
    <DashboardLayout 
      title="Tableau de bord" 
      subtitle="Bienvenue dans votre espace de gestion scolaire"
    >
        {/* Firebase Test Component */}
        <FirebaseTestComponent />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Profile Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Profil</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{userProfile?.full_name || 'Non renseigné'}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Directeur</p>
              </div>
            </div>
          </motion.div>

          {/* School Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Building className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">École</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{userProfile?.school_name || 'Non renseignée'}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Établissement</p>
              </div>
            </div>
          </motion.div>

          {/* Classes Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-all duration-300 cursor-pointer group"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Classes</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {stats.loading ? (
                    <span className="animate-pulse bg-gray-200 dark:bg-gray-600 rounded w-16 h-4 inline-block"></span>
                  ) : stats.error ? (
                    <span className="text-red-500 text-xs">Erreur de chargement</span>
                  ) : (
                    `${stats.totalClasses} classe${stats.totalClasses !== 1 ? 's' : ''} créée${stats.totalClasses !== 1 ? 's' : ''}`
                  )}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Gestion des classes</p>
              </div>
            </div>
          </motion.div>

          {/* Students Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-all duration-300 cursor-pointer group"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Élèves</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {stats.loading ? (
                    <span className="animate-pulse bg-gray-200 dark:bg-gray-600 rounded w-16 h-4 inline-block"></span>
                  ) : stats.error ? (
                    <span className="text-red-500 text-xs">Erreur de chargement</span>
                  ) : (
                    `${stats.totalStudents} élève${stats.totalStudents !== 1 ? 's' : ''} inscrit${stats.totalStudents !== 1 ? 's' : ''}`
                  )}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Gestion des élèves</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Quick Start */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-100 dark:border-gray-700"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
                <UserPlus className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Démarrage rapide
              </h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Commencez par créer vos classes et inscrire vos premiers élèves.
            </p>
            
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                  <span className="text-sm font-bold text-purple-600 dark:text-purple-300">1</span>
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Créer vos classes</span>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                  <span className="text-sm font-bold text-green-600 dark:text-green-300">2</span>
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Inscrire des élèves</span>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-300">3</span>
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Gérer votre école</span>
              </div>
            </div>
          </motion.div>

          {/* Account Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-100 dark:border-gray-700"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-accent-500 to-primary-500 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Informations du compte
              </h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                  Plan actuel
                </label>
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                    userProfile?.subscription_status === 'trial' 
                      ? 'bg-blue-100 text-blue-800'
                      : userProfile?.subscription_status === 'active'
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                  }`}>
                    {userProfile?.subscription_status === 'trial' ? 'Essai gratuit' : 
                     userProfile?.subscription_status === 'active' ? 'Actif' : 'Expiré'}
                  </span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                  Date d'inscription
                </label>
                <p className="text-gray-600 dark:text-gray-300">
                  {userProfile?.created_at ? new Date(userProfile.created_at).toLocaleDateString('fr-FR') : 'N/A'}
                </p>
              </div>
              
              {userProfile?.trial_end_date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Fin de l'essai
                  </label>
                  <p className="text-gray-600 dark:text-gray-300">
                    {new Date(userProfile.trial_end_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
        
        {/* Feature Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="text-center p-12 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20 rounded-3xl border border-primary-100 dark:border-primary-700/30"
        >
          <div className="flex justify-center space-x-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Votre système de gestion scolaire complet
          </h3>
          <p className="text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Utilisez la navigation à gauche pour commencer à créer vos classes et inscrire vos élèves. 
            EcolaManager vous accompagne dans la gestion complète de votre établissement.
          </p>
        </motion.div>
      
    </DashboardLayout>
  );
};

export default Dashboard;
