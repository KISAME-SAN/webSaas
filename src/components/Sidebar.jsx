import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  UserPlus, 
  Users, 
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Settings,
  BookOpen,
  UsersIcon,
  ClipboardList
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSidebar } from '../contexts/SidebarContext';

const Sidebar = () => {
  const { isCollapsed, toggleSidebar } = useSidebar();
  const location = useLocation();
  const { signOut } = useAuth();

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      path: '/dashboard',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      id: 'classes',
      label: 'Gestion Classes',
      icon: GraduationCap,
      path: '/classes',
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      id: 'students',
      label: 'Inscription Élèves',
      icon: UserPlus,
      path: '/add-student',
      gradient: 'from-green-500 to-emerald-500'
    },
    {
      id: 'students-manage',
      label: 'Gestion Élèves',
      icon: Users,
      path: '/students',
      gradient: 'from-orange-500 to-red-500'
    },
    {
      id: 'teachers',
      label: 'Inscription Profs',
      icon: BookOpen,
      path: '/add',
      gradient: 'from-indigo-500 to-blue-500'
    },
    {
      id: 'teachers-manage',
      label: 'Gestion Profs',
      icon: UsersIcon,
      path: '/teachers',
      gradient: 'from-teal-500 to-cyan-500'
    },
    {
      id: 'grades',
      label: 'Gestion des notes',
      icon: ClipboardList,
      path: '/grades',
      gradient: 'from-violet-500 to-purple-500'
    }
  ];

  const handleSignOut = async () => {
    await signOut();
  };

  const isActive = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <motion.div
      initial={false}
      animate={{ 
        width: isCollapsed ? '80px' : '280px' 
      }}
      transition={{ 
        duration: 0.3, 
        ease: [0.4, 0, 0.2, 1] 
      }}
      className="bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 shadow-xl flex flex-col h-screen fixed left-0 top-0 z-50 transition-colors duration-300"
    >
      {/* Header */}
      <div className="p-6 border-b border-gray-100 dark:border-gray-700">
        <motion.div 
          className="flex items-center justify-between"
          layout
        >
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="flex items-center space-x-3"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-lg font-bold text-white">EM</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
                    EcolaManager
                  </h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Gestion Scolaire</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <motion.button
            onClick={toggleSidebar}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className={`p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${
              isCollapsed ? 'mx-auto' : ''
            }`}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
            )}
          </motion.button>
        </motion.div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {menuItems.map((item, index) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <Link
                to={item.path}
                className={`
                  group relative flex items-center space-x-4 px-4 py-3 rounded-2xl transition-all duration-200
                  ${active 
                    ? 'bg-gradient-to-r ' + item.gradient + ' text-white shadow-lg shadow-blue-500/25' 
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                  }
                `}
              >
                {/* Icône */}
                <div className={`
                  relative flex-shrink-0
                  ${active ? 'text-white' : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200'}
                `}>
                  <Icon className={`w-5 h-5 ${active ? 'drop-shadow-sm' : ''}`} />
                  {active && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute inset-0 bg-white/20 rounded-lg -z-10"
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  )}
                </div>

                {/* Label */}
                <AnimatePresence mode="wait">
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className={`
                        font-medium text-sm whitespace-nowrap
                        ${active ? 'text-white drop-shadow-sm' : ''}
                      `}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Glow effect pour les items actifs */}
                {active && (
                  <motion.div
                    layoutId="activeGlow"
                    className={`
                      absolute inset-0 bg-gradient-to-r ${item.gradient} rounded-2xl opacity-100 -z-20
                    `}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </Link>
            </motion.div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-700">
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-4 p-3 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20 rounded-xl border border-primary-100 dark:border-primary-700/30"
          >
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-200">Statut</span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300">
              Essai gratuit actif
            </p>
          </motion.div>
        )}

        <div className="space-y-2">
          <motion.button
            onClick={handleSignOut}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`
              w-full flex items-center space-x-3 px-4 py-3 text-gray-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 
              hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-colors group
              ${isCollapsed ? 'justify-center' : ''}
            `}
          >
            <LogOut className="w-5 h-5" />
            <AnimatePresence mode="wait">
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="font-medium text-sm"
                >
                  Déconnexion
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Collapse tooltip */}
      <AnimatePresence>
        {isCollapsed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute top-4 -right-12 bg-gray-800 dark:bg-gray-700 text-white text-xs px-2 py-1 rounded-lg shadow-lg pointer-events-none z-50"
          >
            EcolaManager
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Sidebar;
