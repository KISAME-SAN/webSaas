-- Migration pour créer des fonctions RPC utiles pour EcolaManager

-- 1. Fonction pour récupérer le profil utilisateur avec des informations détaillées
CREATE OR REPLACE FUNCTION get_user_profile()
RETURNS TABLE (
    id UUID,
    email VARCHAR(255),
    full_name VARCHAR(255),
    school_name VARCHAR(255),
    status VARCHAR(50),
    subscription_plan VARCHAR(50),
    subscription_status VARCHAR(50),
    trial_days_remaining INTEGER,
    is_trial_expired BOOLEAN,
    created_at TIMESTAMPTZ,
    preferences JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        up.id,
        up.email,
        up.full_name,
        up.school_name,
        up.status,
        up.subscription_plan,
        up.subscription_status,
        get_trial_days_remaining(up.id) as trial_days_remaining,
        is_trial_expired(up.id) as is_trial_expired,
        up.created_at,
        up.preferences
    FROM user_profiles up
    WHERE up.id = auth.uid();
END;
$$;

-- 2. Fonction pour mettre à jour les préférences utilisateur
CREATE OR REPLACE FUNCTION update_user_preferences(new_preferences JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_prefs JSONB;
    updated_prefs JSONB;
BEGIN
    -- Récupérer les préférences actuelles
    SELECT preferences INTO current_prefs
    FROM user_profiles
    WHERE id = auth.uid();
    
    -- Fusionner avec les nouvelles préférences
    updated_prefs := COALESCE(current_prefs, '{}'::jsonb) || new_preferences;
    
    -- Mettre à jour
    UPDATE user_profiles
    SET 
        preferences = updated_prefs,
        updated_at = NOW()
    WHERE id = auth.uid();
    
    RETURN updated_prefs;
END;
$$;

-- 3. Fonction pour upgrader un abonnement
CREATE OR REPLACE FUNCTION upgrade_subscription(
    new_plan VARCHAR(50),
    payment_method_name VARCHAR(50) DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    subscription_end_date TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_status VARCHAR(50);
    end_date TIMESTAMPTZ;
BEGIN
    -- Vérifier le plan demandé
    IF new_plan NOT IN ('essentiel', 'professionnel', 'complet') THEN
        RETURN QUERY SELECT FALSE, 'Plan invalide', NULL::TIMESTAMPTZ;
        RETURN;
    END IF;
    
    -- Calculer la date de fin (1 mois)
    end_date := NOW() + INTERVAL '1 month';
    
    -- Mettre à jour l'abonnement
    UPDATE user_profiles
    SET 
        subscription_plan = new_plan,
        subscription_status = 'active',
        subscription_start_date = NOW(),
        subscription_end_date = end_date,
        payment_method = COALESCE(payment_method_name, payment_method),
        last_payment_date = NOW(),
        next_payment_date = end_date,
        updated_at = NOW()
    WHERE id = auth.uid();
    
    RETURN QUERY SELECT TRUE, 'Abonnement mis à jour avec succès', end_date;
END;
$$;

-- 4. Fonction pour obtenir les statistiques des contacts
CREATE OR REPLACE FUNCTION get_contacts_stats()
RETURNS TABLE (
    total_contacts BIGINT,
    new_contacts BIGINT,
    processed_contacts BIGINT,
    contacts_this_week BIGINT,
    contacts_this_month BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Vérifier que l'utilisateur est authentifié (admin)
    IF auth.role() != 'authenticated' THEN
        RAISE EXCEPTION 'Accès non autorisé';
    END IF;
    
    RETURN QUERY
    SELECT 
        COUNT(*) as total_contacts,
        COUNT(CASE WHEN status = 'new' THEN 1 END) as new_contacts,
        COUNT(CASE WHEN status = 'traite' THEN 1 END) as processed_contacts,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as contacts_this_week,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as contacts_this_month
    FROM contacts;
END;
$$;

-- 5. Fonction pour marquer les essais expirés
CREATE OR REPLACE FUNCTION mark_expired_trials()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    affected_count INTEGER;
BEGIN
    UPDATE user_profiles
    SET 
        subscription_status = 'expired',
        updated_at = NOW()
    WHERE 
        subscription_status = 'trial'
        AND trial_end_date < NOW();
    
    GET DIAGNOSTICS affected_count = ROW_COUNT;
    RETURN affected_count;
END;
$$;

-- 6. Fonction pour rechercher des contacts
CREATE OR REPLACE FUNCTION search_contacts(
    search_term TEXT DEFAULT NULL,
    status_filter VARCHAR(20) DEFAULT NULL,
    limit_count INTEGER DEFAULT 50,
    offset_count INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    name VARCHAR(255),
    email VARCHAR(255),
    school VARCHAR(255),
    phone VARCHAR(50),
    message TEXT,
    status VARCHAR(20),
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Vérifier que l'utilisateur est authentifié (admin)
    IF auth.role() != 'authenticated' THEN
        RAISE EXCEPTION 'Accès non autorisé';
    END IF;
    
    RETURN QUERY
    SELECT 
        c.id,
        c.name,
        c.email,
        c.school,
        c.phone,
        c.message,
        c.status,
        c.created_at,
        c.updated_at
    FROM contacts c
    WHERE 
        (search_term IS NULL OR (
            c.name ILIKE '%' || search_term || '%' OR
            c.email ILIKE '%' || search_term || '%' OR
            c.school ILIKE '%' || search_term || '%' OR
            c.message ILIKE '%' || search_term || '%'
        ))
        AND (status_filter IS NULL OR c.status = status_filter)
    ORDER BY c.created_at DESC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$;

-- 7. Fonction pour obtenir les utilisateurs avec leurs abonnements
CREATE OR REPLACE FUNCTION get_users_with_subscriptions()
RETURNS TABLE (
    id UUID,
    email VARCHAR(255),
    full_name VARCHAR(255),
    school_name VARCHAR(255),
    subscription_plan VARCHAR(50),
    subscription_status VARCHAR(50),
    trial_days_remaining INTEGER,
    created_at TIMESTAMPTZ,
    last_login TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Cette fonction pourrait être restreinte aux super-admins dans une version future
    RETURN QUERY
    SELECT 
        up.id,
        up.email,
        up.full_name,
        up.school_name,
        up.subscription_plan,
        up.subscription_status,
        get_trial_days_remaining(up.id) as trial_days_remaining,
        up.created_at,
        up.last_login
    FROM user_profiles up
    ORDER BY up.created_at DESC;
END;
$$;

-- Commentaires sur les fonctions
COMMENT ON FUNCTION get_user_profile() IS 'Récupère le profil utilisateur complet avec informations d''abonnement';
COMMENT ON FUNCTION update_user_preferences(JSONB) IS 'Met à jour les préférences utilisateur en fusionnant avec les existantes';
COMMENT ON FUNCTION upgrade_subscription(VARCHAR, VARCHAR) IS 'Met à niveau un abonnement utilisateur';
COMMENT ON FUNCTION get_contacts_stats() IS 'Retourne les statistiques des contacts pour les admins';
COMMENT ON FUNCTION mark_expired_trials() IS 'Marque les essais expirés (fonction à exécuter périodiquement)';
COMMENT ON FUNCTION search_contacts(TEXT, VARCHAR, INTEGER, INTEGER) IS 'Recherche les contacts avec filtres et pagination';
COMMENT ON FUNCTION get_users_with_subscriptions() IS 'Récupère tous les utilisateurs avec leurs abonnements (admin)';
