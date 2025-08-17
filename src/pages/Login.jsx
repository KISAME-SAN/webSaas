import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import authLogger from '../services/authLoggerSimple';
import Header from '../components/Header';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  
  // Logger l'accès à la page de connexion
  useEffect(() => {
    const logPageAccess = async () => {
      try {
        await authLogger.logAuthEvent({
          eventType: 'login_attempt',
          success: false,
          email: null,
          metadata: {
            action: 'page_access',
            page: 'login',
            referrer: document.referrer || 'direct',
            timestamp: new Date().toISOString()
          }
        });
      } catch (error) {
        console.warn('Erreur lors du logging de l\'accès à la page de connexion:', error);
      }
    };
    
    logPageAccess();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const startTime = Date.now();
    console.log('🔐 Début de la tentative de connexion:', formData.email);

    try {
      // Validation côté client avant tentative
      if (!formData.email || !formData.password) {
        const errorMsg = 'Email et mot de passe requis';
        setError(errorMsg);
        
        await authLogger.logLoginFailure(formData.email || 'unknown', errorMsg, {
          validationError: true,
          missingEmail: !formData.email,
          missingPassword: !formData.password,
          clientSideValidation: true
        });
        
        setLoading(false);
        return;
      }

      const { data, error } = await signIn(formData.email, formData.password);
      
      if (error) {
        const duration = Date.now() - startTime;
        setError(error.message);
        
        // Log supplémentaire pour les échecs côté client
        await authLogger.logLoginFailure(formData.email, error.message, {
          duration,
          formValidation: 'passed',
          errorSource: 'supabase_auth',
          attemptedRedirect: '/dashboard'
        });
        
        console.error('❌ Échec de connexion:', error.message);
      } else if (data?.user) {
        const duration = Date.now() - startTime;
        console.log('✅ Connexion réussie, redirection vers dashboard');
        
        // Log supplémentaire pour les succès
        await authLogger.logLoginSuccess(data.user.id, data.user.email, {
          duration,
          loginSource: 'login_form',
          redirectTo: '/dashboard',
          formData: {
            emailLength: formData.email.length,
            hasRememberMe: false // Si vous ajoutez cette fonctionnalité
          }
        });
        
        navigate('/dashboard');
      }
    } catch (err) {
      const duration = Date.now() - startTime;
      const errorMessage = 'Une erreur est survenue lors de la connexion';
      setError(errorMessage);
      
      console.error('❌ Erreur inattendue:', err);
      
      // Logger les erreurs inattendues
      await authLogger.logLoginFailure(formData.email || 'unknown', err.message || errorMessage, {
        duration,
        unexpectedError: true,
        errorType: err.name || 'Unknown',
        stackTrace: err.stack?.substring(0, 500) // Limiter la taille
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');

    const startTime = Date.now();
    console.log('🔍 Début de la connexion Google Firebase');

    try {
      const { success, error, user } = await signInWithGoogle();
      
      if (error) {
        const duration = Date.now() - startTime;
        setError(error);
        
        console.error('❌ Échec connexion Google Firebase:', error);
      } else if (success && user) {
        const duration = Date.now() - startTime;
        console.log('✅ Connexion Google Firebase réussie, redirection vers dashboard');
        
        // Rediriger immédiatement après le succès
        navigate('/dashboard');
      }
    } catch (err) {
      const duration = Date.now() - startTime;
      const errorMessage = 'Erreur lors de la connexion avec Google';
      setError(errorMessage);
      
      console.error('❌ Erreur inattendue Firebase Auth:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <>
      {/* Header complet comme sur l'accueil */}
      <Header />
      
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50 to-accent-50 flex items-center justify-center py-20 px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-md w-full space-y-8"
        >
          {/* Title Section */}
          <div className="text-center">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl flex items-center justify-center"
            >
              <span className="text-2xl font-bold text-white">EM</span>
            </motion.div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Connexion à EcolaManager
            </h1>
            <p className="text-gray-600">
              Accédez à votre tableau de bord scolaire
            </p>
          </div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100"
        >
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl"
            >
              <p className="text-red-800 text-sm font-medium">❌ {error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  placeholder="votre@email.com"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  placeholder="Votre mot de passe"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-white transition-all duration-200 ${
                loading 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-primary-500 to-secondary-500 hover:shadow-lg'
              }`}
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </motion.button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center">
            <div className="flex-1 border-t border-gray-300"></div>
            <span className="px-4 text-sm text-gray-500">ou</span>
            <div className="flex-1 border-t border-gray-300"></div>
          </div>

          {/* Google Sign In */}
          <motion.button
            onClick={handleGoogleSignIn}
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className="w-full py-3 px-4 border-2 border-gray-300 rounded-xl font-semibold text-gray-700 bg-white hover:bg-gray-50 transition-all duration-200 flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuer avec Google
          </motion.button>

          {/* Links */}
          <div className="mt-6 text-center space-y-2">
            <Link 
              to="/forgot-password" 
              className="text-sm text-primary-600 hover:text-primary-700 block"
            >
              Mot de passe oublié ?
            </Link>
            <div className="text-sm text-gray-600">
              Pas encore de compte ?{' '}
              <Link 
                to="/register" 
                className="text-primary-600 hover:text-primary-700 font-semibold"
              >
                S'inscrire
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Trial Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center p-4 bg-white/60 backdrop-blur-sm rounded-2xl border border-white/50"
        >
          <p className="text-sm text-gray-600">
            🎉 <strong>14 jours d'essai gratuit</strong> pour tous les nouveaux comptes !
          </p>
        </motion.div>
      </motion.div>
    </div>
    </>
  );
};

export default Login;
