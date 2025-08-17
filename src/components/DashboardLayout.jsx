import { motion } from 'framer-motion';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSidebar } from '../contexts/SidebarContext';
import { useTheme } from '../contexts/ThemeContext';
import Sidebar from './Sidebar';

const DashboardLayout = ({ children, title, subtitle, headerActions }) => {
  const { user, userProfile } = useAuth();
  const { isCollapsed } = useSidebar();
  const { theme, setTheme } = useTheme();

  const [profileOpen, setProfileOpen] = useState(false);

  // Calculer les jours restants d'essai
  const getDaysRemaining = () => {
    if (!userProfile?.trial_end_date) return 0;
    const trialEnd = new Date(userProfile.trial_end_date);
    const now = new Date();
    const diffTime = trialEnd - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };


  const daysRemaining = getDaysRemaining();
  const isTrialExpired = daysRemaining <= 0 && userProfile?.subscription_status === 'trial';

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50 to-accent-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900">
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main Content */}
      <motion.div 
        animate={{ marginLeft: isCollapsed ? '80px' : '280px' }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="flex flex-col min-h-screen"
      >
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/80 dark:bg-gray-900/70 backdrop-blur-lg border-b border-gray-200/50 dark:border-gray-800 sticky top-0 z-40"
        >
          <div className="px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <motion.h1 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                  className="text-3xl font-bold text-gray-900 dark:text-gray-100"
                >
                  {title || 'Dashboard'}
                </motion.h1>
                {subtitle && (
                  <motion.p 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="text-gray-600 dark:text-gray-400 mt-1"
                  >
                    {subtitle}
                  </motion.p>
                )}
              </div>

              {/* User Info & Actions */}
              <div className="relative flex items-center space-x-4">
                {headerActions}
                
                <motion.button 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                  onClick={() => setProfileOpen((o) => !o)}
                  className="flex items-center space-x-3 px-4 py-2 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-sm"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
                    <span className="text-sm font-bold text-white">
                      {userProfile?.full_name ? userProfile.full_name.charAt(0) : user?.email?.charAt(0)}
                    </span>
                  </div>
                  <div className="text-sm text-left">
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {userProfile?.full_name || 'Utilisateur'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {userProfile?.school_name || 'École'}
                    </p>
                  </div>
                </motion.button>

                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 top-14 w-64 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl p-2 z-50"
                  >
                    <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">Thèmes</div>
                    <button onClick={() => setTheme('light')} className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${theme==='light'?'bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100':'text-gray-700 dark:text-gray-200'}`}>Clair</button>
                    <button onClick={() => setTheme('dark')} className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${theme==='dark'?'bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100':'text-gray-700 dark:text-gray-200'}`}>Sombre</button>
                    <button onClick={() => setTheme('system')} className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${theme==='system'?'bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100':'text-gray-700 dark:text-gray-200'}`}>Système</button>
                    <div className="my-2 border-t border-gray-200 dark:border-gray-700" />
                    <Link to="/upgrade" onClick={() => setProfileOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200">Mettre à niveau</Link>
                    <Link to="/settings" onClick={() => setProfileOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200">Paramètres</Link>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Trial Status Banner */}
            {userProfile?.subscription_status === 'trial' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className={`mt-4 p-4 rounded-2xl flex items-center justify-between ${
                  isTrialExpired 
                    ? 'bg-red-50 border border-red-200' 
                    : daysRemaining <= 3 
                      ? 'bg-yellow-50 border border-yellow-200'
                      : 'bg-blue-50 border border-blue-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    isTrialExpired ? 'bg-red-500' : daysRemaining <= 3 ? 'bg-yellow-500' : 'bg-blue-500'
                  } animate-pulse`}></div>
                  <span className={`text-sm font-medium ${
                    isTrialExpired ? 'text-red-800' : daysRemaining <= 3 ? 'text-yellow-800' : 'text-blue-800'
                  }`}>
                    {isTrialExpired 
                      ? 'Période d\'essai expirée' 
                      : `${daysRemaining} jour${daysRemaining > 1 ? 's' : ''} d'essai restant${daysRemaining > 1 ? 's' : ''}`
                    }
                  </span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`px-4 py-2 rounded-xl text-sm font-medium text-white transition-colors bg-gradient-to-r from-primary-500 to-secondary-500 hover:shadow-lg`}
                >
                  {isTrialExpired ? 'Choisir un plan' : 'Voir les forfaits'}
                </motion.button>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Content */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex-1 p-8 overflow-auto"
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
};

export default DashboardLayout;
