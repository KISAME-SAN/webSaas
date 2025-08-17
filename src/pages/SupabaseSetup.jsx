import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Database, 
  Key, 
  CheckCircle, 
  AlertCircle, 
  Copy, 
  ExternalLink,
  ArrowRight
} from 'lucide-react';

const SupabaseSetup = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [isValid, setIsValid] = useState(false);

  const validateAndSave = () => {
    if (supabaseUrl && supabaseKey && supabaseUrl.includes('supabase.co')) {
      // Créer le fichier .env
      const envContent = `# Supabase Configuration
VITE_SUPABASE_URL=${supabaseUrl}
VITE_SUPABASE_ANON_KEY=${supabaseKey}`;
      
      // Ici on pourrait utiliser une API ou demander à l'utilisateur de copier
      setIsValid(true);
      alert('Configuration validée ! Copiez le contenu suivant dans votre fichier .env et redémarrez le serveur :\n\n' + envContent);
    } else {
      alert('Veuillez vérifier vos clés Supabase');
    }
  };

  const steps = [
    {
      title: "Créer un projet Supabase",
      description: "Rendez-vous sur supabase.com et créez un nouveau projet",
      action: "https://supabase.com/dashboard"
    },
    {
      title: "Récupérer les clés d'API",
      description: "Dans Settings > API, copiez votre URL et votre clé anon",
      action: null
    },
    {
      title: "Configurer les tables",
      description: "Exécuter les scripts SQL fournis dans votre projet",
      action: null
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50 to-accent-50 flex items-center justify-center py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full"
      >
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-3xl flex items-center justify-center"
          >
            <Database className="w-10 h-10 text-white" />
          </motion.div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Configuration Supabase
          </h1>
          <p className="text-xl text-gray-600">
            Configurons votre base de données pour EcolaManager
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-6 mb-12">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.2 }}
              className={`p-6 rounded-2xl border-2 transition-all ${
                currentStep > index + 1 
                  ? 'bg-green-50 border-green-200' 
                  : currentStep === index + 1
                    ? 'bg-white border-primary-300 shadow-lg'
                    : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-start space-x-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  currentStep > index + 1
                    ? 'bg-green-500 text-white'
                    : currentStep === index + 1
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-300 text-gray-600'
                }`}>
                  {currentStep > index + 1 ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <span className="text-sm font-bold">{index + 1}</span>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 mb-4">
                    {step.description}
                  </p>
                  
                  {step.action && currentStep === index + 1 && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        window.open(step.action, '_blank');
                        setTimeout(() => setCurrentStep(2), 1000);
                      }}
                      className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                    >
                      Ouvrir Supabase
                      <ExternalLink className="w-4 h-4 ml-2" />
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Configuration Form */}
        {currentStep >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100"
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <Key className="w-6 h-6 mr-3 text-primary-500" />
              Configuration des clés
            </h3>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL du projet Supabase *
                </label>
                <input
                  type="url"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="https://votre-project-id.supabase.co"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Trouvez cette URL dans Settings > API > Project URL
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clé publique anon *
                </label>
                <textarea
                  value={supabaseKey}
                  onChange={(e) => setSupabaseKey(e.target.value)}
                  placeholder="eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Trouvez cette clé dans Settings > API > Project API keys > anon public
                </p>
              </div>

              <motion.button
                onClick={validateAndSave}
                disabled={!supabaseUrl || !supabaseKey}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full py-3 px-6 rounded-xl font-semibold text-white transition-all ${
                  supabaseUrl && supabaseKey
                    ? 'bg-gradient-to-r from-primary-500 to-secondary-500 hover:shadow-lg'
                    : 'bg-gray-400 cursor-not-allowed'
                }`}
              >
                Valider la configuration
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* SQL Scripts */}
        {currentStep >= 3 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 bg-white rounded-3xl p-8 shadow-xl border border-gray-100"
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              Scripts SQL à exécuter
            </h3>
            
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-800">1. Table des contacts</h4>
                  <button className="text-primary-600 hover:text-primary-700">
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-gray-600">
                  Fichier: <code>supabase/create_contacts_table.sql</code>
                </p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-800">2. Tables utilisateurs</h4>
                  <button className="text-primary-600 hover:text-primary-700">
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-gray-600">
                  Fichier: <code>supabase/create_user_tables.sql</code>
                </p>
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-blue-900">Instructions</h4>
                  <p className="text-sm text-blue-800 mt-1">
                    1. Allez dans votre dashboard Supabase<br />
                    2. Cliquez sur "SQL Editor"<br />
                    3. Copiez et exécutez chaque script dans l'ordre<br />
                    4. Redémarrez votre serveur de développement
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Success */}
        {isValid && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-8 text-center p-8 bg-green-50 rounded-3xl border border-green-200"
          >
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-green-900 mb-2">
              Configuration terminée !
            </h3>
            <p className="text-green-800 mb-6">
              Votre système d'authentification est maintenant prêt.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors"
            >
              Recharger l'application
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default SupabaseSetup;
