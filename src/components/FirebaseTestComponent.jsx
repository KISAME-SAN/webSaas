import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { testFirebaseConnection, diagnoseFirebaseConfig } from '../utils/testFirebase';
import { AlertCircle, CheckCircle, Zap, RefreshCw } from 'lucide-react';

const FirebaseTestComponent = () => {
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState(null);

  useEffect(() => {
    // Diagnostiquer la configuration au chargement
    const configDiagnosis = diagnoseFirebaseConfig();
    setConfig(configDiagnosis);
  }, []);

  const runTest = async () => {
    setLoading(true);
    console.log('🧪 [FIREBASE_TEST] Démarrage du test de connexion...');
    
    try {
      const result = await testFirebaseConnection();
      setTestResult(result);
      console.log('📊 [FIREBASE_TEST] Résultat du test:', result);
    } catch (error) {
      console.error('❌ [FIREBASE_TEST] Erreur du test:', error);
      setTestResult({
        success: false,
        message: 'Erreur lors du test',
        error: { message: error.message }
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = () => {
    if (loading) {
      return <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />;
    }
    if (!testResult) {
      return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    }
    return testResult.success ? 
      <CheckCircle className="w-5 h-5 text-green-500" /> : 
      <AlertCircle className="w-5 h-5 text-red-500" />;
  };

  const getStatusColor = () => {
    if (!testResult) return 'border-yellow-200 bg-yellow-50';
    return testResult.success ? 
      'border-green-200 bg-green-50' : 
      'border-red-200 bg-red-50';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-6 rounded-2xl border-2 ${getStatusColor()} dark:bg-gray-800 dark:border-gray-600 mb-6`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          {getStatusIcon()}
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            État Firebase
          </h3>
        </div>
        <motion.button
          onClick={runTest}
          disabled={loading}
          whileHover={{ scale: loading ? 1 : 1.05 }}
          whileTap={{ scale: loading ? 1 : 0.95 }}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          <Zap className="w-4 h-4" />
          <span>{loading ? 'Test en cours...' : 'Tester la connexion'}</span>
        </motion.button>
      </div>

      {/* Configuration Status */}
      {config && (
        <div className="mb-4 p-3 bg-white dark:bg-gray-700 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Configuration Firebase
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>Project ID: <span className="font-mono">{config.config?.projectId || 'N/A'}</span></div>
            <div>Status: <span className={`font-semibold ${config.valid ? 'text-green-600' : 'text-red-600'}`}>
              {config.valid ? 'Valide' : 'Invalide'}
            </span></div>
          </div>
          {config.missingVars && config.missingVars.length > 0 && (
            <div className="mt-2 text-xs text-red-600">
              Variables manquantes: {config.missingVars.join(', ')}
            </div>
          )}
        </div>
      )}

      {/* Test Results */}
      {testResult && (
        <div className="space-y-2">
          <div className="flex items-start space-x-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Résultat:</span>
            <span className={`text-sm font-semibold ${
              testResult.success ? 'text-green-600' : 'text-red-600'
            }`}>
              {testResult.message}
            </span>
          </div>
          
          {testResult.error && (
            <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded">
              <strong>Code:</strong> {testResult.error.code}<br />
              <strong>Message:</strong> {testResult.error.message}
            </div>
          )}
          
          {testResult.details && (
            <div className="text-xs text-green-600 dark:text-green-400">
              Documents trouvés: {testResult.details.documentsCount}
            </div>
          )}
        </div>
      )}

      {/* Recommendations */}
      {testResult && !testResult.success && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <h5 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
            Actions recommandées:
          </h5>
          <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
            <li>• Vérifiez les règles de sécurité Firestore</li>
            <li>• Contrôlez votre connexion internet</li>
            <li>• Vérifiez la console Firebase pour les erreurs</li>
            <li>• Redémarrez votre serveur de développement</li>
          </ul>
        </div>
      )}
    </motion.div>
  );
};

export default FirebaseTestComponent;
