-- Création de la table user_profiles pour gérer les profils utilisateurs
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(255),
  school_name VARCHAR(255),
  status VARCHAR(50) DEFAULT 'directeur' CHECK (status IN ('directeur', 'gestionnaire', 'professeur', 'eleve', 'parent')),
  
  -- Informations abonnement
  subscription_plan VARCHAR(50) DEFAULT 'test' CHECK (subscription_plan IN ('test', 'essentiel', 'professionnel', 'complet')),
  subscription_status VARCHAR(50) DEFAULT 'trial' CHECK (subscription_status IN ('trial', 'active', 'expired', 'cancelled')),
  subscription_start_date TIMESTAMPTZ,
  subscription_end_date TIMESTAMPTZ,
  trial_end_date TIMESTAMPTZ,
  
  -- Informations de paiement
  payment_method VARCHAR(50),
  last_payment_date TIMESTAMPTZ,
  next_payment_date TIMESTAMPTZ,
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_login TIMESTAMPTZ,
  
  -- Préférences
  preferences JSONB DEFAULT '{}',
  
  -- Informations école (pour les directeurs)
  school_address TEXT,
  school_phone VARCHAR(50),
  school_email VARCHAR(255),
  school_website VARCHAR(255)
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_status ON user_profiles(status);
CREATE INDEX IF NOT EXISTS idx_user_profiles_subscription_plan ON user_profiles(subscription_plan);
CREATE INDEX IF NOT EXISTS idx_user_profiles_subscription_status ON user_profiles(subscription_status);
CREATE INDEX IF NOT EXISTS idx_user_profiles_trial_end_date ON user_profiles(trial_end_date);

-- Trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour créer automatiquement un profil utilisateur lors de l'inscription
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (
    id,
    email,
    full_name,
    school_name,
    status,
    subscription_plan,
    subscription_status,
    trial_end_date,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'school_name', ''),
    'directeur',
    'test',
    'trial',
    NOW() + INTERVAL '14 days',
    NOW(),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour créer automatiquement un profil lors de l'inscription
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Politiques RLS (Row Level Security)
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre aux utilisateurs de voir leur propre profil
CREATE POLICY "Utilisateurs peuvent voir leur propre profil" ON user_profiles
    FOR SELECT USING (auth.uid() = id);

-- Politique pour permettre aux utilisateurs de modifier leur propre profil
CREATE POLICY "Utilisateurs peuvent modifier leur propre profil" ON user_profiles
    FOR UPDATE USING (auth.uid() = id);

-- Politique pour permettre la création de profils (via trigger)
CREATE POLICY "Permettre création de profils" ON user_profiles
    FOR INSERT WITH CHECK (true);

-- Fonction utilitaire pour vérifier si l'essai est expiré
CREATE OR REPLACE FUNCTION is_trial_expired(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT 
      subscription_status = 'trial' AND trial_end_date < NOW()
    FROM user_profiles 
    WHERE id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour calculer les jours restants d'essai
CREATE OR REPLACE FUNCTION get_trial_days_remaining(user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT 
      CASE 
        WHEN subscription_status != 'trial' THEN 0
        WHEN trial_end_date < NOW() THEN 0
        ELSE EXTRACT(DAY FROM trial_end_date - NOW())::INTEGER
      END
    FROM user_profiles 
    WHERE id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Vue pour les statistiques utilisateurs (pour les admins)
CREATE OR REPLACE VIEW user_stats AS
SELECT 
  subscription_plan,
  subscription_status,
  COUNT(*) as user_count,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as new_users_week,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as new_users_month
FROM user_profiles 
GROUP BY subscription_plan, subscription_status;

-- Commentaires sur la table et les colonnes
COMMENT ON TABLE user_profiles IS 'Profils des utilisateurs avec informations d''abonnement et école';
COMMENT ON COLUMN user_profiles.id IS 'Référence vers auth.users(id)';
COMMENT ON COLUMN user_profiles.status IS 'Rôle de l''utilisateur dans le système';
COMMENT ON COLUMN user_profiles.subscription_plan IS 'Plan d''abonnement actuel';
COMMENT ON COLUMN user_profiles.subscription_status IS 'Statut de l''abonnement';
COMMENT ON COLUMN user_profiles.trial_end_date IS 'Date de fin de l''essai gratuit (14 jours)';
COMMENT ON COLUMN user_profiles.preferences IS 'Préférences utilisateur au format JSON';

-- Exemples de requêtes utiles :
-- 
-- -- Voir tous les utilisateurs en période d'essai
-- SELECT * FROM user_profiles WHERE subscription_status = 'trial';
-- 
-- -- Voir les essais qui expirent dans les 3 prochains jours
-- SELECT * FROM user_profiles 
-- WHERE subscription_status = 'trial' 
-- AND trial_end_date BETWEEN NOW() AND NOW() + INTERVAL '3 days';
-- 
-- -- Mettre à jour un abonnement vers un plan payant
-- UPDATE user_profiles 
-- SET subscription_plan = 'professionnel',
--     subscription_status = 'active',
--     subscription_start_date = NOW(),
--     subscription_end_date = NOW() + INTERVAL '1 month'
-- WHERE id = 'user-uuid-here';
