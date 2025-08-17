import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  Eye, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  Globe,
  Clock,
  Filter,
  Search,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  MapPin,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import DashboardLayout from '../components/DashboardLayout';

const AuthLogs = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedLog, setExpandedLog] = useState(null);
  
  // Filtres
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEventType, setFilterEventType] = useState('');
  const [filterSuccess, setFilterSuccess] = useState('');
  const [dateRange, setDateRange] = useState('7'); // 7 derniers jours par défaut
  
  // Statistiques
  const [stats, setStats] = useState({
    totalEvents: 0,
    successfulEvents: 0,
    failedEvents: 0,
    uniqueUsers: 0
  });

  // Types d'événements avec leurs couleurs et icônes
  const eventTypes = {
    register_attempt: { label: 'Tentative d\'inscription', color: 'blue', icon: User },
    register_success: { label: 'Inscription réussie', color: 'green', icon: CheckCircle },
    register_failure: { label: 'Inscription échouée', color: 'red', icon: XCircle },
    login_attempt: { label: 'Tentative de connexion', color: 'blue', icon: User },
    login_success: { label: 'Connexion réussie', color: 'green', icon: CheckCircle },
    login_failure: { label: 'Connexion échouée', color: 'red', icon: XCircle },
    logout: { label: 'Déconnexion', color: 'gray', icon: User },
    oauth_login_attempt: { label: 'Tentative OAuth', color: 'purple', icon: Globe },
    oauth_login_success: { label: 'OAuth réussie', color: 'green', icon: CheckCircle },
    oauth_login_failure: { label: 'OAuth échouée', color: 'red', icon: XCircle },
    suspicious_activity: { label: 'Activité suspecte', color: 'orange', icon: AlertTriangle }
  };

  useEffect(() => {
    if (user) {
      fetchLogs();
      fetchStats();
    }
  }, [user, filterEventType, filterSuccess, dateRange, searchTerm]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('auth_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      // Filtrer par date
      if (dateRange !== 'all') {
        const days = parseInt(dateRange);
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        query = query.gte('created_at', startDate.toISOString());
      }

      // Filtrer par type d'événement
      if (filterEventType) {
        query = query.eq('event_type', filterEventType);
      }

      // Filtrer par succès/échec
      if (filterSuccess !== '') {
        query = query.eq('success', filterSuccess === 'true');
      }

      // Filtrer par terme de recherche
      if (searchTerm) {
        query = query.ilike('email', `%${searchTerm}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setLogs(data || []);
    } catch (err) {
      setError('Erreur lors du chargement des logs');
      console.error('Error fetching auth logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Obtenir les statistiques de base
      let query = supabase
        .from('auth_logs')
        .select('success, user_id');

      // Appliquer le même filtre de date
      if (dateRange !== 'all') {
        const days = parseInt(dateRange);
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        query = query.gte('created_at', startDate.toISOString());
      }

      const { data, error } = await query;

      if (error) throw error;

      const totalEvents = data.length;
      const successfulEvents = data.filter(log => log.success).length;
      const failedEvents = totalEvents - successfulEvents;
      const uniqueUsers = new Set(data.filter(log => log.user_id).map(log => log.user_id)).size;

      setStats({
        totalEvents,
        successfulEvents,
        failedEvents,
        uniqueUsers
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const getEventTypeInfo = (eventType) => {
    return eventTypes[eventType] || { 
      label: eventType, 
      color: 'gray', 
      icon: Shield 
    };
  };

  const getStatusColor = (success) => {
    return success ? 'text-green-600' : 'text-red-600';
  };

  const getStatusBg = (success) => {
    return success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getDeviceIcon = (deviceInfo) => {
    if (!deviceInfo || !deviceInfo.deviceType) return Monitor;
    
    switch (deviceInfo.deviceType) {
      case 'mobile': return Smartphone;
      case 'tablet': return Tablet;
      default: return Monitor;
    }
  };

  const exportLogs = () => {
    const csvContent = [
      ['Date', 'Email', 'Type d\'événement', 'Succès', 'IP', 'Navigateur', 'Message d\'erreur'],
      ...logs.map(log => [
        formatDate(log.created_at),
        log.email || '',
        getEventTypeInfo(log.event_type).label,
        log.success ? 'Oui' : 'Non',
        log.ip_address || '',
        log.device_info?.browser || '',
        log.error_message || ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auth_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const headerActions = (
    <div className="flex items-center space-x-4">
      <motion.button
        onClick={fetchLogs}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center space-x-2 bg-blue-500 text-white px-4 py-2 rounded-xl font-medium shadow-lg hover:shadow-xl transition-shadow"
      >
        <RefreshCw className="w-4 h-4" />
        <span>Actualiser</span>
      </motion.button>
      
      <motion.button
        onClick={exportLogs}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center space-x-2 bg-green-500 text-white px-4 py-2 rounded-xl font-medium shadow-lg hover:shadow-xl transition-shadow"
      >
        <Download className="w-4 h-4" />
        <span>Exporter</span>
      </motion.button>
    </div>
  );

  return (
    <DashboardLayout 
      title="Logs d'Authentification" 
      subtitle="Monitoring des connexions et inscriptions"
      headerActions={headerActions}
    >
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Total Événements</h3>
              <p className="text-2xl font-bold text-blue-600">{stats.totalEvents}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Succès</h3>
              <p className="text-2xl font-bold text-green-600">{stats.successfulEvents}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
              <XCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Échecs</h3>
              <p className="text-2xl font-bold text-red-600">{stats.failedEvents}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Utilisateurs Uniques</h3>
              <p className="text-2xl font-bold text-purple-600">{stats.uniqueUsers}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filtres */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Rechercher par email
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="email@example.com"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Type d'événement
            </label>
            <select
              value={filterEventType}
              onChange={(e) => setFilterEventType(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white"
            >
              <option value="">Tous</option>
              {Object.entries(eventTypes).map(([key, info]) => (
                <option key={key} value={key}>{info.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Statut
            </label>
            <select
              value={filterSuccess}
              onChange={(e) => setFilterSuccess(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white"
            >
              <option value="">Tous</option>
              <option value="true">Succès</option>
              <option value="false">Échec</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Période
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 dark:text-white"
            >
              <option value="1">Dernières 24h</option>
              <option value="7">7 derniers jours</option>
              <option value="30">30 derniers jours</option>
              <option value="90">90 derniers jours</option>
              <option value="all">Tout</option>
            </select>
          </div>
        </div>
      </div>

      {/* Messages d'erreur */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-center space-x-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <span className="text-red-800 dark:text-red-200 font-medium">{error}</span>
        </motion.div>
      )}

      {/* Liste des logs */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-300">Chargement des logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Aucun log trouvé
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Aucun événement d'authentification ne correspond aux critères sélectionnés.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {logs.map((log, index) => {
              const eventInfo = getEventTypeInfo(log.event_type);
              const IconComponent = eventInfo.icon;
              const DeviceIcon = getDeviceIcon(log.device_info);
              const isExpanded = expandedLog === log.id;

              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 flex-1 min-w-0">
                      {/* Icône et statut */}
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          log.success ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'
                        }`}>
                          <IconComponent className={`w-5 h-5 ${getStatusColor(log.success)}`} />
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBg(log.success)}`}>
                          {log.success ? 'Succès' : 'Échec'}
                        </span>
                      </div>

                      {/* Informations principales */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {log.email || 'Utilisateur inconnu'}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          {eventInfo.label}
                        </p>
                      </div>

                      {/* Informations techniques */}
                      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                        {log.ip_address && (
                          <div className="flex items-center space-x-1">
                            <Globe className="w-4 h-4" />
                            <span>{log.ip_address}</span>
                          </div>
                        )}
                        
                        {log.device_info?.browser && (
                          <div className="flex items-center space-x-1">
                            <DeviceIcon className="w-4 h-4" />
                            <span className="truncate max-w-32">{log.device_info.browser}</span>
                          </div>
                        )}

                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(log.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Bouton d'expansion */}
                    <motion.button
                      onClick={() => setExpandedLog(isExpanded ? null : log.id)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="ml-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </motion.button>
                  </div>

                  {/* Détails étendus */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-600"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {/* Informations de localisation */}
                          {(log.country || log.city) && (
                            <div>
                              <h5 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center space-x-2">
                                <MapPin className="w-4 h-4" />
                                <span>Localisation</span>
                              </h5>
                              <p className="text-sm text-gray-600 dark:text-gray-300">
                                {log.city && `${log.city}, `}{log.country}
                              </p>
                            </div>
                          )}

                          {/* Informations de l'appareil */}
                          {log.device_info && (
                            <div>
                              <h5 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center space-x-2">
                                <Monitor className="w-4 h-4" />
                                <span>Appareil</span>
                              </h5>
                              <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                                {log.device_info.os && <p>OS: {log.device_info.os}</p>}
                                {log.device_info.browser && <p>Navigateur: {log.device_info.browser}</p>}
                                {log.device_info.deviceType && <p>Type: {log.device_info.deviceType}</p>}
                              </div>
                            </div>
                          )}

                          {/* Message d'erreur */}
                          {log.error_message && (
                            <div className="md:col-span-2 lg:col-span-1">
                              <h5 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center space-x-2">
                                <AlertTriangle className="w-4 h-4 text-red-500" />
                                <span>Erreur</span>
                              </h5>
                              <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                                {log.error_message}
                              </p>
                            </div>
                          )}

                          {/* Métadonnées */}
                          {log.metadata && Object.keys(log.metadata).length > 0 && (
                            <div className="md:col-span-2 lg:col-span-3">
                              <h5 className="font-semibold text-gray-900 dark:text-white mb-2">
                                Métadonnées
                              </h5>
                              <pre className="text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 p-3 rounded-lg overflow-x-auto">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AuthLogs;
