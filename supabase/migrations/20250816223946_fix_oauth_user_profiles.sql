-- =========================================
-- CORRECTION DES PROBLÈMES OAUTH USER_PROFILES
-- =========================================
-- Cette migration corrige les problèmes de Row Level Security (RLS) et 
-- améliore la gestion des utilisateurs OAuth pour la table user_profiles

-- 1. SUPPRIMER LES ANCIENNES POLITIQUES PROBLÉMATIQUES
DROP POLICY IF EXISTS "Utilisateurs peuvent voir leur propre profil" ON user_profiles;
DROP POLICY IF EXISTS "Utilisateurs peuvent modifier leur propre profil" ON user_profiles;
DROP POLICY IF EXISTS "Permettre création de profils" ON user_profiles;

-- 2. RECRÉER LES POLITIQUES RLS AMÉLIORÉES
-- Politique SELECT - Permettre aux utilisateurs de voir leur propre profil
CREATE POLICY "users_can_view_own_profile" ON user_profiles
    FOR SELECT 
    USING (auth.uid() = id);

-- Politique INSERT - Permettre la création de profils (pour le trigger et les nouvelles inscriptions)
CREATE POLICY "users_can_insert_own_profile" ON user_profiles
    FOR INSERT 
    WITH CHECK (auth.uid() = id OR auth.uid() IS NULL);

-- Politique UPDATE - Permettre aux utilisateurs de modifier leur propre profil
CREATE POLICY "users_can_update_own_profile" ON user_profiles
    FOR UPDATE 
    USING (auth.uid() = id);

-- Politique DELETE - Permettre aux utilisateurs de supprimer leur propre profil (optionnel)
CREATE POLICY "users_can_delete_own_profile" ON user_profiles
    FOR DELETE 
    USING (auth.uid() = id);

-- 3. AMÉLIORER LA FONCTION DE CRÉATION AUTOMATIQUE DES PROFILS
-- Cette fonction sera appelée par le trigger ET manuellement pour OAuth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    full_name_value TEXT;
    school_name_value TEXT;
BEGIN
    -- Extraire les métadonnées utilisateur de différentes sources possibles
    full_name_value := COALESCE(
        NEW.raw_user_meta_data->>'full_name',
        NEW.raw_user_meta_data->>'name',
        NEW.raw_user_meta_data->>'display_name',
        ''
    );
    
    school_name_value := COALESCE(
        NEW.raw_user_meta_data->>'school_name',
        'École (à configurer)'
    );
    
    -- Insérer le profil utilisateur avec gestion des erreurs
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
            updated_at,
            last_login
        )
        VALUES (
            NEW.id,
            NEW.email,
            full_name_value,
            school_name_value,
            'directeur',
            'test',
            'trial',
            NOW() + INTERVAL '14 days',
            NOW(),
            NOW(),
            NOW()
        );
    EXCEPTION WHEN unique_violation THEN
        -- Si le profil existe déjà, le mettre à jour
        UPDATE public.user_profiles 
        SET 
            email = NEW.email,
            full_name = COALESCE(full_name_value, full_name),
            school_name = COALESCE(school_name_value, school_name),
            updated_at = NOW(),
            last_login = NOW()
        WHERE id = NEW.id;
    END;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. FONCTION POUR CRÉER/RÉCUPÉRER UN PROFIL MANUELLEMENT (POUR OAUTH)
CREATE OR REPLACE FUNCTION public.ensure_user_profile(user_id UUID)
RETURNS user_profiles AS $$
DECLARE
    profile_record user_profiles%ROWTYPE;
    user_record auth.users%ROWTYPE;
    full_name_value TEXT;
    school_name_value TEXT;
BEGIN
    -- Vérifier si le profil existe déjà
    SELECT * INTO profile_record FROM user_profiles WHERE id = user_id;
    
    -- Si le profil existe, le retourner
    IF FOUND THEN
        -- Mettre à jour last_login
        UPDATE user_profiles 
        SET 
            last_login = NOW(),
            updated_at = NOW()
        WHERE id = user_id;
        
        SELECT * INTO profile_record FROM user_profiles WHERE id = user_id;
        RETURN profile_record;
    END IF;
    
    -- Si le profil n'existe pas, le créer
    -- D'abord récupérer les infos utilisateur
    SELECT * INTO user_record FROM auth.users WHERE id = user_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur non trouvé: %', user_id;
    END IF;
    
    -- Extraire les métadonnées
    full_name_value := COALESCE(
        user_record.raw_user_meta_data->>'full_name',
        user_record.raw_user_meta_data->>'name',
        user_record.raw_user_meta_data->>'display_name',
        'Utilisateur'
    );
    
    school_name_value := COALESCE(
        user_record.raw_user_meta_data->>'school_name',
        'École (à configurer)'
    );
    
    -- Créer le nouveau profil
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
        updated_at,
        last_login
    )
    VALUES (
        user_id,
        user_record.email,
        full_name_value,
        school_name_value,
        'directeur',
        'test',
        'trial',
        NOW() + INTERVAL '14 days',
        NOW(),
        NOW(),
        NOW()
    )
    RETURNING * INTO profile_record;
    
    RETURN profile_record;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. FONCTION RPC POUR L'APPLICATION FRONTEND
CREATE OR REPLACE FUNCTION public.get_or_create_user_profile()
RETURNS user_profiles AS $$
DECLARE
    current_user_id UUID;
    profile_record user_profiles%ROWTYPE;
BEGIN
    -- Récupérer l'ID de l'utilisateur actuel
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Utilisateur non authentifié';
    END IF;
    
    -- Utiliser la fonction ensure_user_profile
    SELECT * INTO profile_record FROM ensure_user_profile(current_user_id);
    
    RETURN profile_record;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. RECRÉER LE TRIGGER AVEC LA FONCTION AMÉLIORÉE
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. PERMISSIONS POUR LES NOUVELLES FONCTIONS
GRANT EXECUTE ON FUNCTION public.ensure_user_profile(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_or_create_user_profile() TO authenticated;

-- 8. CRÉATION D'INDEX SUPPLÉMENTAIRES POUR LES PERFORMANCES
CREATE INDEX IF NOT EXISTS idx_user_profiles_last_login ON user_profiles(last_login);
CREATE INDEX IF NOT EXISTS idx_user_profiles_created_at ON user_profiles(created_at);

-- 9. VÉRIFICATION ET CORRECTION DES PROFILS EXISTANTS
-- Mettre à jour les profils existants qui pourraient avoir des données manquantes
UPDATE user_profiles 
SET 
    full_name = COALESCE(NULLIF(full_name, ''), 'Utilisateur'),
    school_name = COALESCE(NULLIF(school_name, ''), 'École (à configurer)'),
    updated_at = NOW()
WHERE 
    full_name IS NULL OR full_name = '' OR
    school_name IS NULL OR school_name = '';

-- 10. COMMENTAIRES SUR LES NOUVELLES FONCTIONS
COMMENT ON FUNCTION public.ensure_user_profile(UUID) IS 'Crée ou récupère un profil utilisateur, idéal pour OAuth';
COMMENT ON FUNCTION public.get_or_create_user_profile() IS 'RPC function - Crée ou récupère le profil de l''utilisateur connecté';

-- =========================================
-- VÉRIFICATIONS FINALES
-- =========================================

-- Vérifier que les politiques sont bien en place
SELECT schemaname, tablename, policyname, roles, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- Vérifier que RLS est activé
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- Afficher le résumé des fonctions créées
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('handle_new_user', 'ensure_user_profile', 'get_or_create_user_profile');
