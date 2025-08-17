-- Migration pour corriger les politiques RLS

-- Supprimer les anciennes politiques de contacts
DROP POLICY IF EXISTS "Permettre insertion publique" ON contacts;
DROP POLICY IF EXISTS "Permettre lecture aux admins" ON contacts;
DROP POLICY IF EXISTS "Permettre mise à jour aux admins" ON contacts;

-- Nouvelle politique pour permettre l'insertion publique (formulaire de contact)
CREATE POLICY "Enable insert for all users" ON contacts
    FOR INSERT WITH CHECK (true);

-- Politique pour permettre la lecture aux utilisateurs authentifiés
CREATE POLICY "Enable read for authenticated users" ON contacts
    FOR SELECT USING (auth.role() = 'authenticated');

-- Politique pour permettre la mise à jour aux utilisateurs authentifiés
CREATE POLICY "Enable update for authenticated users" ON contacts
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Politique pour permettre la suppression aux utilisateurs authentifiés
CREATE POLICY "Enable delete for authenticated users" ON contacts
    FOR DELETE USING (auth.role() = 'authenticated');

-- Vérifier que RLS est activé
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques de user_profiles s'il y en a
DROP POLICY IF EXISTS "Utilisateurs peuvent voir leur propre profil" ON user_profiles;
DROP POLICY IF EXISTS "Utilisateurs peuvent modifier leur propre profil" ON user_profiles;
DROP POLICY IF EXISTS "Permettre création de profils" ON user_profiles;

-- Nouvelles politiques pour user_profiles
CREATE POLICY "Users can view own profile" ON user_profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON user_profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Enable insert for authenticated users" ON user_profiles
    FOR INSERT WITH CHECK (auth.uid() = id OR auth.role() = 'service_role');

-- Vérifier que RLS est activé pour user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
