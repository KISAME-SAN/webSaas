-- MIGRATION URGENTE - Ajouter les colonnes manquantes
-- Exécutez ceci dans Supabase Dashboard > SQL Editor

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

-- 3. Fonction pour l'ID séquentiel
CREATE OR REPLACE FUNCTION generate_student_sequence_id()
RETURNS TRIGGER AS $$
BEGIN
  SELECT COALESCE(MAX(student_sequence_id), -1) + 1 
  INTO NEW.student_sequence_id
  FROM public.students 
  WHERE user_id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Trigger pour l'ID séquentiel
DROP TRIGGER IF EXISTS trigger_generate_student_sequence_id ON public.students;
CREATE TRIGGER trigger_generate_student_sequence_id
  BEFORE INSERT ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION generate_student_sequence_id();

-- 5. Fonction pour obtenir le prochain ID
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

-- 6. Permissions
GRANT EXECUTE ON FUNCTION get_next_student_number(UUID) TO authenticated;

-- 7. Mettre à jour les élèves existants avec des IDs séquentiels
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

-- 8. Contrainte unique
ALTER TABLE public.students 
DROP CONSTRAINT IF EXISTS unique_sequence_id_per_user;
ALTER TABLE public.students 
ADD CONSTRAINT unique_sequence_id_per_user 
UNIQUE (user_id, student_sequence_id);
