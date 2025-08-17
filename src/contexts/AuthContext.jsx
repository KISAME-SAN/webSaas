import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from '../lib/firebase';
import { usersService } from '../lib/firestore';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadUserProfile = async (userId) => {
    if (!userId) return;
    
    console.log('👤 [DEBUG] Chargement du profil pour:', userId);
    
    try {
      const { data, error } = await usersService.getById(userId);
      
      if (error && error !== 'User not found') {
        console.error('Error loading user profile:', error);
        setError(error);
        return;
      }
      
      if (data) {
        console.log('✅ [DEBUG] Profil existant trouvé:', data.email);
        setUserProfile({
          id: data.id,
          email: data.email,
          full_name: data.fullName || data.name,
          school_name: data.schoolName,
          subscription_status: data.subscriptionStatus,
          trial_end_date: data.trialEndDate,
          created_at: data.createdAt,
        });
      }
    } catch (err) {
      console.error('Error in loadUserProfile:', err);
      setError(err.message);
    }
  };

  const createUserProfile = async (firebaseUser) => {
    try {
      console.log('🆕 [DEBUG] Création du profil utilisateur pour:', firebaseUser.email);
      
      const { data: existingUser } = await usersService.getById(firebaseUser.uid);
      if (existingUser) {
        return;
      }

      const userData = {
        email: firebaseUser.email,
        name: firebaseUser.displayName || firebaseUser.email,
        fullName: firebaseUser.displayName || firebaseUser.email,
        photoURL: firebaseUser.photoURL,
        subscriptionStatus: 'trial',
        trialEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await setDoc(doc(db, 'users', firebaseUser.uid), userData);
      
      console.log('✅ [DEBUG] Profil utilisateur créé avec succès');
      await loadUserProfile(firebaseUser.uid);
    } catch (err) {
      console.error('Error creating user profile:', err);
    }
  };

  const signIn = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔑 [DEBUG] Tentative de connexion Google...');
      
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;
      
      console.log('✅ [DEBUG] Connexion Firebase réussie pour:', firebaseUser.email);
      
      return { success: true, user: firebaseUser };
    } catch (err) {
      let errorMessage = 'Une erreur est survenue lors de la connexion';
      
      if (err.code === 'auth/popup-closed-by-user') {
        errorMessage = 'Connexion annulée';
      } else if (err.code === 'auth/popup-blocked') {
        errorMessage = 'Popup bloquée. Veuillez autoriser les popups pour ce site.';
      }
      
      console.error('❌ [DEBUG] Erreur de connexion:', err.code, err.message);
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = signIn;

  const signOut = async () => {
    try {
      setLoading(true);
      console.log('🚪 [DEBUG] Déconnexion...');
      
      await firebaseSignOut(auth);
      
      setUser(null);
      setUserProfile(null);
      
      console.log('✅ [DEBUG] Déconnexion réussie');
      return { success: true };
    } catch (err) {
      const errorMessage = err.message || 'Une erreur est survenue lors de la déconnexion';
      console.error('❌ [DEBUG] Erreur de déconnexion:', err);
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      setLoading(true);
      setError(null);
      
      if (!user?.uid) {
        throw new Error('Utilisateur non authentifié');
      }
      
      console.log('🔄 [DEBUG] Mise à jour du profil pour:', user.email);
      
      const { data, error } = await usersService.update(user.uid, {
        fullName: profileData.full_name,
        schoolName: profileData.school_name,
        phone: profileData.phone,
        address: profileData.address,
      });
      
      if (error) {
        setError(error);
        return { success: false, error };
      }
      
      await loadUserProfile(user.uid);
      
      console.log('✅ [DEBUG] Profil mis à jour avec succès');
      return { success: true, profile: data };
    } catch (err) {
      const errorMessage = err.message || 'Une erreur est survenue lors de la mise à jour';
      console.error('❌ [DEBUG] Erreur de mise à jour du profil:', err);
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const updateUserProfile = async (updates) => {
    return updateProfile(updates);
  };

  useEffect(() => {
    console.log('🔄 [DEBUG] Initialisation de l\'écoute des changements d\'auth...');
    
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('🔐 [DEBUG] Auth state changed:', firebaseUser?.email || 'null');
      
      setUser(firebaseUser);
      
      if (firebaseUser) {
        console.log('👤 [DEBUG] Utilisateur connecté, chargement du profil...');
        
        await loadUserProfile(firebaseUser.uid);
        
        const { data: existingProfile } = await usersService.getById(firebaseUser.uid);
        if (!existingProfile) {
          console.log('🆕 [DEBUG] Aucun profil trouvé, création automatique...');
          await createUserProfile(firebaseUser);
        }
        
        // Redirection automatique si on est sur une page d'auth
        if (window.location.pathname === '/login' || window.location.pathname === '/register') {
          console.log('🔄 [DEBUG] Redirection automatique vers dashboard');
          window.location.href = '/dashboard';
        }
      } else {
        console.log('🚫 [DEBUG] Aucun utilisateur connecté');
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    return () => {
      console.log('🧹 [DEBUG] Nettoyage de l\'écoute des changements d\'auth');
      unsubscribe();
    };
  }, []);

  const value = {
    user,
    userProfile,
    loading,
    error,
    signIn,
    signInWithGoogle,
    signOut,
    updateProfile,
    updateUserProfile,
    clearError: () => setError(null),
    isAuthenticated: !!user,
    fetchUserProfile: loadUserProfile,
    createUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
