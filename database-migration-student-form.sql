-- =========================================
-- MIGRATION DATABASE SCHEMA - STUDENT FORM
-- =========================================
-- Cette migration adapte la table students aux nouveaux champs du formulaire d'inscription

-- Ajouter les nouveaux champs manquants à la table students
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
ADD COLUMN IF NOT EXISTS student_sequence_id INTEGER;

-- Supprimer les anciennes colonnes qui ne correspondent plus
-- Note: Gardons les anciennes colonnes pour compatibilité, mais créons les nouvelles
-- ALTER TABLE public.students DROP COLUMN IF EXISTS postal_code;
-- ALTER TABLE public.students DROP COLUMN IF EXISTS city;
-- ALTER TABLE public.students DROP COLUMN IF EXISTS phone;
-- ALTER TABLE public.students DROP COLUMN IF EXISTS email;

-- Renommer les colonnes existantes pour correspondre au formulaire
-- Nous gardons les colonnes existantes et créons une logique de mapping dans l'application

-- Ajouter un index sur la séquence ID pour performance
CREATE INDEX IF NOT EXISTS idx_students_sequence_id ON public.students(student_sequence_id);

-- Fonction pour générer automatiquement l'ID séquentiel
CREATE OR REPLACE FUNCTION generate_student_sequence_id()
RETURNS TRIGGER AS $$
BEGIN
  -- Générer le prochain ID séquentiel pour cet utilisateur
  SELECT COALESCE(MAX(student_sequence_id), -1) + 1 
  INTO NEW.student_sequence_id
  FROM public.students 
  WHERE user_id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour générer automatiquement l'ID séquentiel
DROP TRIGGER IF EXISTS trigger_generate_student_sequence_id ON public.students;
CREATE TRIGGER trigger_generate_student_sequence_id
  BEFORE INSERT ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION generate_student_sequence_id();

-- Mettre à jour les données existantes avec des IDs séquentiels
-- Cette requête attribue des IDs séquentiels aux élèves existants par utilisateur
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

-- Vue mise à jour pour les élèves avec informations complètes
DROP VIEW IF EXISTS public.students_with_class;
CREATE VIEW public.students_with_class AS
SELECT 
  s.*,
  c.name as class_name,
  c.level as class_level,
  c.school_year,
  LPAD(s.student_sequence_id::text, 3, '0') as formatted_sequence_id
FROM public.students s
LEFT JOIN public.classes c ON s.class_id = c.id;

-- Contrainte pour s'assurer que l'ID séquentiel est unique par utilisateur
ALTER TABLE public.students 
ADD CONSTRAINT unique_sequence_id_per_user 
UNIQUE (user_id, student_sequence_id);

COMMENT ON TABLE public.students IS 'Table des élèves avec ID séquentiel par utilisateur (0, 1, 2, ...)';
COMMENT ON COLUMN public.students.student_sequence_id IS 'ID séquentiel commençant à 0 pour chaque utilisateur';
COMMENT ON COLUMN public.students.place_of_birth IS 'Lieu de naissance de l''élève (optionnel)';
COMMENT ON COLUMN public.students.student_phone IS 'Téléphone de l''élève (optionnel)';
COMMENT ON COLUMN public.students.student_email IS 'Email de l''élève (optionnel)';
COMMENT ON COLUMN public.students.parent1_first_name IS 'Prénom du premier parent/tuteur';
COMMENT ON COLUMN public.students.parent1_last_name IS 'Nom du premier parent/tuteur';
COMMENT ON COLUMN public.students.parent1_relationship IS 'Relation du premier parent (père, mère, tuteur, etc.)';
COMMENT ON COLUMN public.students.parent2_first_name IS 'Prénom du deuxième parent/tuteur (optionnel)';
COMMENT ON COLUMN public.students.parent2_last_name IS 'Nom du deuxième parent/tuteur (optionnel)';
COMMENT ON COLUMN public.students.parent2_relationship IS 'Relation du deuxième parent (optionnel)';
