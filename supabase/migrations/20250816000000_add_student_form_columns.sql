-- Migration pour ajouter les colonnes manquantes au formulaire d'inscription élèves
-- Date: 2025-01-16 00:00:00

-- 1. Ajouter les colonnes manquantes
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

-- 2. Ajouter birth_date pour compatibilité
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS birth_date DATE;

-- 3. Ajouter les champs pour la compatibilité avec l'ancien système
ALTER TABLE public.students 
ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(200),
ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(20);

-- 4. Fonction pour générer l'ID séquentiel par utilisateur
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

-- 5. Trigger pour l'ID séquentiel (supprimer l'ancien s'il existe)
DROP TRIGGER IF EXISTS trigger_generate_student_sequence_id ON public.students;
CREATE TRIGGER trigger_generate_student_sequence_id
  BEFORE INSERT ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION generate_student_sequence_id();

-- 6. Fonction utilitaire pour obtenir le prochain numéro d'étudiant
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

-- 7. Permissions pour la nouvelle fonction
GRANT EXECUTE ON FUNCTION get_next_student_number(UUID) TO authenticated;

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

-- 10. Index pour les performances
CREATE INDEX IF NOT EXISTS idx_students_sequence_id ON public.students(student_sequence_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON public.students(status);
CREATE INDEX IF NOT EXISTS idx_students_birth_date ON public.students(birth_date);

-- 11. Commentaires pour la documentation
COMMENT ON COLUMN public.students.student_sequence_id IS 'ID séquentiel par utilisateur (0, 1, 2, ...)';
COMMENT ON COLUMN public.students.place_of_birth IS 'Lieu de naissance (optionnel)';
COMMENT ON COLUMN public.students.student_phone IS 'Téléphone élève (optionnel)';
COMMENT ON COLUMN public.students.student_email IS 'Email élève (optionnel)';
COMMENT ON COLUMN public.students.parent1_first_name IS 'Prénom parent 1';
COMMENT ON COLUMN public.students.parent1_last_name IS 'Nom parent 1';
COMMENT ON COLUMN public.students.parent1_relationship IS 'Relation parent 1 (père, mère, tuteur, etc.)';
COMMENT ON COLUMN public.students.parent2_first_name IS 'Prénom parent 2 (optionnel)';
COMMENT ON COLUMN public.students.parent2_last_name IS 'Nom parent 2 (optionnel)';
COMMENT ON COLUMN public.students.parent2_relationship IS 'Relation parent 2 (optionnel)';
COMMENT ON COLUMN public.students.status IS 'Statut élève (active, inactive, transferred, graduated)';
