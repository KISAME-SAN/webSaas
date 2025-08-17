-- =========================================
-- MIGRATION COMPLÈTE - FORMULAIRE D'INSCRIPTION ÉLÈVES
-- =========================================
-- Cette migration s'assure que tous les champs du formulaire d'inscription sont supportés

-- 1. Ajouter tous les champs manquants pour le formulaire d'inscription
ALTER TABLE public.students 
ADD COLUMN IF NOT EXISTS place_of_birth VARCHAR(200),
ADD COLUMN IF NOT EXISTS student_phone VARCHAR(20),
ADD COLUMN IF NOT EXISTS student_email VARCHAR(255),
ADD COLUMN IF NOT EXISTS parent1_first_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS parent1_last_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS parent1_relationship VARCHAR(50),
ADD COLUMN IF NOT EXISTS parent2_first_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS parent2_last_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS parent2_relationship VARCHAR(50),
ADD COLUMN IF NOT EXISTS student_sequence_id INTEGER,
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';

-- 2. Modifier les colonnes existantes si nécessaire
-- Renommer date_of_birth en birth_date pour compatibilité avec l'ancien code
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS birth_date DATE;

-- Copier les données de date_of_birth vers birth_date si nécessaire
UPDATE public.students 
SET birth_date = date_of_birth 
WHERE birth_date IS NULL AND date_of_birth IS NOT NULL;

-- 3. Ajouter les contraintes de validation
ALTER TABLE public.students 
ADD CONSTRAINT chk_gender CHECK (gender IN ('M', 'F', 'Masculin', 'Féminin', 'Autre')),
ADD CONSTRAINT chk_status CHECK (status IN ('active', 'inactive', 'transferred', 'graduated'));

-- 4. Ajouter les champs pour la compatibilité avec l'ancien système
ALTER TABLE public.students 
ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(200),
ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(20);

-- 5. Index pour les performances
CREATE INDEX IF NOT EXISTS idx_students_sequence_id ON public.students(student_sequence_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON public.students(status);
CREATE INDEX IF NOT EXISTS idx_students_birth_date ON public.students(birth_date);
CREATE INDEX IF NOT EXISTS idx_students_date_of_birth ON public.students(date_of_birth);

-- 6. Fonction pour générer l'ID séquentiel par utilisateur
CREATE OR REPLACE FUNCTION generate_student_sequence_id()
RETURNS TRIGGER AS $$
BEGIN
  -- Générer le prochain ID séquentiel pour cet utilisateur (commence à 0)
  SELECT COALESCE(MAX(student_sequence_id), -1) + 1 
  INTO NEW.student_sequence_id
  FROM public.students 
  WHERE user_id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. Trigger pour l'ID séquentiel (supprimer l'ancien s'il existe)
DROP TRIGGER IF EXISTS trigger_generate_student_sequence_id ON public.students;
CREATE TRIGGER trigger_generate_student_sequence_id
  BEFORE INSERT ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION generate_student_sequence_id();

-- 8. Mettre à jour les élèves existants avec des IDs séquentiels
WITH numbered_students AS (
  SELECT 
    id,
    user_id,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) - 1 as sequence_id
  FROM public.students 
  WHERE student_sequence_id IS NULL
)
UPDATE public.students s
SET student_sequence_id = ns.sequence_id
FROM numbered_students ns
WHERE s.id = ns.id;

-- 9. Ajouter la contrainte unique pour l'ID séquentiel par utilisateur
ALTER TABLE public.students 
DROP CONSTRAINT IF EXISTS unique_sequence_id_per_user;
ALTER TABLE public.students 
ADD CONSTRAINT unique_sequence_id_per_user 
UNIQUE (user_id, student_sequence_id);

-- 10. Mettre à jour la vue des élèves
DROP VIEW IF EXISTS public.students_with_class;
CREATE VIEW public.students_with_class AS
SELECT 
  s.id,
  s.student_number,
  s.student_sequence_id,
  LPAD(s.student_sequence_id::text, 3, '0') as formatted_sequence_id,
  
  -- Informations personnelles
  s.first_name,
  s.last_name,
  COALESCE(s.date_of_birth, s.birth_date) as date_of_birth,
  s.birth_date,
  s.place_of_birth,
  s.gender,
  s.address,
  s.postal_code,
  s.city,
  
  -- Contact élève
  COALESCE(s.student_phone, s.phone) as student_phone,
  s.phone,
  COALESCE(s.student_email, s.email) as student_email,
  s.email,
  
  -- Parents détaillés (nouveau format)
  s.parent1_first_name,
  s.parent1_last_name,
  s.parent1_relationship,
  s.parent1_phone,
  s.parent1_email,
  s.parent2_first_name,
  s.parent2_last_name,
  s.parent2_relationship,
  s.parent2_phone,
  s.parent2_email,
  
  -- Parents (ancien format pour compatibilité)
  s.parent1_name,
  s.parent2_name,
  
  -- Contact d'urgence
  s.emergency_contact_name,
  s.emergency_contact_phone,
  
  -- Informations médicales
  s.medical_notes,
  s.allergies,
  
  -- Informations classe
  s.class_id,
  c.name as class_name,
  c.level as class_level,
  c.school_year,
  
  -- Métadonnées
  s.user_id,
  s.status,
  s.enrollment_date,
  s.created_at,
  s.updated_at
  
FROM public.students s
LEFT JOIN public.classes c ON s.class_id = c.id;

-- 11. Fonction utilitaire pour obtenir le prochain numéro d'étudiant
CREATE OR REPLACE FUNCTION get_next_student_number(user_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    next_id INTEGER;
BEGIN
    SELECT COALESCE(MAX(student_sequence_id), -1) + 1 
    INTO next_id
    FROM public.students 
    WHERE user_id = user_uuid;
    
    RETURN next_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Permissions pour la nouvelle fonction
GRANT EXECUTE ON FUNCTION get_next_student_number(UUID) TO authenticated;

-- 13. Commentaires pour la documentation
COMMENT ON TABLE public.students IS 'Table des élèves avec support complet du formulaire d''inscription';
COMMENT ON COLUMN public.students.student_sequence_id IS 'ID séquentiel par utilisateur (0, 1, 2, ...)';
COMMENT ON COLUMN public.students.place_of_birth IS 'Lieu de naissance (optionnel)';
COMMENT ON COLUMN public.students.student_phone IS 'Téléphone élève (optionnel)';
COMMENT ON COLUMN public.students.student_email IS 'Email élève (optionnel)';
COMMENT ON COLUMN public.students.parent1_first_name IS 'Prénom parent 1';
COMMENT ON COLUMN public.students.parent1_last_name IS 'Nom parent 1';
COMMENT ON COLUMN public.students.parent1_relationship IS 'Relation parent 1 (père, mère, tuteur, etc.)';
COMMENT ON COLUMN public.students.parent1_phone IS 'Téléphone parent 1';
COMMENT ON COLUMN public.students.parent1_email IS 'Email parent 1 (optionnel)';
COMMENT ON COLUMN public.students.parent2_first_name IS 'Prénom parent 2 (optionnel)';
COMMENT ON COLUMN public.students.parent2_last_name IS 'Nom parent 2 (optionnel)';
COMMENT ON COLUMN public.students.parent2_relationship IS 'Relation parent 2 (optionnel)';
COMMENT ON COLUMN public.students.parent2_phone IS 'Téléphone parent 2 (optionnel)';
COMMENT ON COLUMN public.students.parent2_email IS 'Email parent 2 (optionnel)';
COMMENT ON COLUMN public.students.emergency_contact_name IS 'Contact d''urgence (généré automatiquement depuis parent1)';
COMMENT ON COLUMN public.students.emergency_contact_phone IS 'Téléphone contact urgence';
COMMENT ON COLUMN public.students.status IS 'Statut élève (active, inactive, transferred, graduated)';

-- =========================================
-- VERIFICATION DES COLONNES
-- =========================================
-- Cette requête permet de vérifier que toutes les colonnes existent
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'students'
ORDER BY ordinal_position;
