import React from 'react';
import DashboardLayout from '../components/DashboardLayout';

const AuthLogsTemp = () => {
  return (
    <DashboardLayout 
      title="Logs d'Authentification (Version Temporaire)" 
      subtitle="Page temporaire pour déboguer"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-gray-100 dark:border-gray-700">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          🔐 Système de Logging d'Authentification
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          Cette page temporaire confirme que le routage fonctionne. La version complète sera restaurée une fois les erreurs corrigées.
        </p>
        
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
          <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
            ✅ Fonctionnalités implémentées :
          </h3>
          <ul className="text-blue-700 dark:text-blue-300 text-sm space-y-1">
            <li>• Logging automatique dans AuthContext</li>
            <li>• Service authLogger avec détection d'appareil</li>
            <li>• Base de données avec table auth_logs</li>
            <li>• Logs détaillés dans pages Login/Register</li>
          </ul>
        </div>
        
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl">
          <p className="text-yellow-800 dark:text-yellow-200 text-sm">
            <strong>Note :</strong> La version complète de la page d'administration sera restaurée dès que les erreurs de dépendances seront résolues.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuthLogsTemp;
