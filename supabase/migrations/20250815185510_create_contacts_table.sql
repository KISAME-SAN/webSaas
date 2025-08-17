-- Migration pour créer la table contacts pour le formulaire de contact
CREATE TABLE IF NOT EXISTS contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  school VARCHAR(255),
  phone VARCHAR(50),
  message TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'new' CHECK (status IN ('new', 'en_cours', 'traite')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Création d'un index sur l'email pour les recherches rapides
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);

-- Création d'un index sur le statut pour les filtres
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);

-- Création d'un index sur created_at pour trier par date
CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts(created_at DESC);

-- Trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_contacts_updated_at ON contacts;
CREATE TRIGGER update_contacts_updated_at
    BEFORE UPDATE ON contacts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Politique RLS (Row Level Security) - permet la lecture/écriture publique pour les contacts
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre l'insertion publique (formulaire de contact)
CREATE POLICY "Permettre insertion publique" ON contacts
    FOR INSERT WITH CHECK (true);

-- Politique pour permettre la lecture aux utilisateurs authentifiés (admin)
CREATE POLICY "Permettre lecture aux admins" ON contacts
    FOR SELECT USING (auth.role() = 'authenticated');

-- Politique pour permettre la mise à jour aux utilisateurs authentifiés (admin)
CREATE POLICY "Permettre mise à jour aux admins" ON contacts
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Commentaires sur les colonnes
COMMENT ON TABLE contacts IS 'Table pour stocker les demandes de contact depuis le site web';
COMMENT ON COLUMN contacts.name IS 'Nom complet du contact';
COMMENT ON COLUMN contacts.email IS 'Adresse email du contact';
COMMENT ON COLUMN contacts.school IS 'Nom de l''école (optionnel)';
COMMENT ON COLUMN contacts.phone IS 'Numéro de téléphone (optionnel)';
COMMENT ON COLUMN contacts.message IS 'Message du contact';
COMMENT ON COLUMN contacts.status IS 'Statut du traitement: new, en_cours, traite';
COMMENT ON COLUMN contacts.created_at IS 'Date de création de la demande';
COMMENT ON COLUMN contacts.updated_at IS 'Date de dernière mise à jour';
