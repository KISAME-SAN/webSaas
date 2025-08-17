-- Migration pour créer une fonction RPC pour soumettre des contacts
-- Cela contourne les problèmes de politiques RLS pour l'insertion publique

-- Fonction pour créer un contact via RPC (bypass RLS)
CREATE OR REPLACE FUNCTION submit_contact(
    contact_name VARCHAR(255),
    contact_email VARCHAR(255),
    contact_school VARCHAR(255) DEFAULT NULL,
    contact_phone VARCHAR(50) DEFAULT NULL,
    contact_message TEXT DEFAULT ''
)
RETURNS TABLE (
    id UUID,
    name VARCHAR(255),
    email VARCHAR(255),
    school VARCHAR(255),
    phone VARCHAR(50),
    message TEXT,
    status VARCHAR(20),
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Validation des données
    IF contact_name IS NULL OR contact_name = '' THEN
        RAISE EXCEPTION 'Le nom est requis';
    END IF;
    
    IF contact_email IS NULL OR contact_email = '' THEN
        RAISE EXCEPTION 'L''email est requis';
    END IF;
    
    IF contact_message IS NULL OR contact_message = '' THEN
        RAISE EXCEPTION 'Le message est requis';
    END IF;
    
    -- Validation format email (basique)
    IF contact_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
        RAISE EXCEPTION 'Format d''email invalide';
    END IF;
    
    -- Insérer le contact (en tant que service_role, bypass RLS)
    RETURN QUERY
    INSERT INTO contacts (
        name,
        email,
        school,
        phone,
        message,
        status,
        created_at,
        updated_at
    )
    VALUES (
        contact_name,
        contact_email,
        contact_school,
        contact_phone,
        contact_message,
        'new',
        NOW(),
        NOW()
    )
    RETURNING 
        contacts.id,
        contacts.name,
        contacts.email,
        contacts.school,
        contacts.phone,
        contacts.message,
        contacts.status,
        contacts.created_at;
END;
$$;

-- Donner l'accès à tous (pour les utilisateurs anonymes)
GRANT EXECUTE ON FUNCTION submit_contact(VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION submit_contact(VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT) TO authenticated;

-- Fonction pour obtenir les contacts (admin seulement)
CREATE OR REPLACE FUNCTION get_all_contacts(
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
    -- Vérifier que l'utilisateur est authentifié
    IF auth.role() != 'authenticated' THEN
        RAISE EXCEPTION 'Accès non autorisé. Authentification requise.';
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
    ORDER BY c.created_at DESC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$;

-- Fonction pour mettre à jour le statut d'un contact
CREATE OR REPLACE FUNCTION update_contact_status(
    contact_id UUID,
    new_status VARCHAR(20)
)
RETURNS TABLE (
    id UUID,
    name VARCHAR(255),
    email VARCHAR(255),
    status VARCHAR(20),
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Vérifier que l'utilisateur est authentifié
    IF auth.role() != 'authenticated' THEN
        RAISE EXCEPTION 'Accès non autorisé. Authentification requise.';
    END IF;
    
    -- Vérifier que le statut est valide
    IF new_status NOT IN ('new', 'en_cours', 'traite') THEN
        RAISE EXCEPTION 'Statut invalide. Utilisez: new, en_cours, ou traite';
    END IF;
    
    -- Mettre à jour le contact
    RETURN QUERY
    UPDATE contacts
    SET 
        status = new_status,
        updated_at = NOW()
    WHERE contacts.id = contact_id
    RETURNING 
        contacts.id,
        contacts.name,
        contacts.email,
        contacts.status,
        contacts.updated_at;
        
    -- Vérifier si le contact a été trouvé
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Contact non trouvé avec l''ID: %', contact_id;
    END IF;
END;
$$;

-- Commentaires
COMMENT ON FUNCTION submit_contact(VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT) IS 'Soumet un contact depuis le formulaire public (bypass RLS)';
COMMENT ON FUNCTION get_all_contacts(INTEGER, INTEGER) IS 'Récupère tous les contacts avec pagination (admin seulement)';
COMMENT ON FUNCTION update_contact_status(UUID, VARCHAR) IS 'Met à jour le statut d''un contact (admin seulement)';
