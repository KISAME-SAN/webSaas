-- =========================================
-- MIGRATION: SYSTÈME DE GESTION DES PROFESSEURS
-- =========================================
-- Description: Création complète du système de gestion des professeurs
-- Compatible avec le système existant des élèves et classes

-- Table Professeurs
-- Chaque utilisateur a ses propres professeurs
CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Informations personnelles
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE,
  place_of_birth VARCHAR(100),
  gender VARCHAR(10) CHECK (gender IN ('M', 'F')),
  
  -- Contact
  phone VARCHAR(20),
  email VARCHAR(255),
  address TEXT,
  
  -- Informations professionnelles
  subject_specialties TEXT, -- Matières enseignées
  diploma VARCHAR(200), -- Diplôme principal
  experience_years INTEGER DEFAULT 0,
  previous_schools TEXT, -- Établissements précédents
  
  -- Informations administratives
  employee_id VARCHAR(50) NOT NULL, -- Numéro d'employé unique
  teacher_number INTEGER NOT NULL, -- Numéro d'ordre pour ce user
  teacher_sequence_id INTEGER NOT NULL, -- ID séquentiel par utilisateur
  hire_date DATE DEFAULT CURRENT_DATE,
  salary DECIMAL(12,2), -- Pour salaire mensuel
  hourly_rate DECIMAL(10,2), -- Pour salaire horaire
  salary_type VARCHAR(20) DEFAULT 'monthly' CHECK (salary_type IN ('monthly', 'hourly')),
  contract_type VARCHAR(20) DEFAULT 'cdi' CHECK (contract_type IN ('cdi', 'cdd', 'vacation', 'stage')),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'on_leave', 'terminated')),
  
  -- Classes assignées (sera géré via une table de liaison)
  assigned_classes JSONB DEFAULT '[]'::jsonb,
  
  -- Métadonnées
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  
  -- Contraintes
  UNIQUE(user_id, employee_id),
  UNIQUE(user_id, teacher_number)
);

-- Table de liaison professeurs-classes (optionnelle pour gestion avancée)
CREATE TABLE IF NOT EXISTS public.teacher_classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  
  -- Éviter les doublons
  UNIQUE(teacher_id, class_id)
);

-- =========================================
-- SÉCURITÉ RLS (ROW LEVEL SECURITY)
-- =========================================

-- Activer RLS sur les tables
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_classes ENABLE ROW LEVEL SECURITY;

-- Policies pour les professeurs
CREATE POLICY "Users can view own teachers" ON public.teachers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own teachers" ON public.teachers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own teachers" ON public.teachers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own teachers" ON public.teachers
  FOR DELETE USING (auth.uid() = user_id);

-- Policies pour les relations professeurs-classes
CREATE POLICY "Users can view own teacher_classes" ON public.teacher_classes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own teacher_classes" ON public.teacher_classes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own teacher_classes" ON public.teacher_classes
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own teacher_classes" ON public.teacher_classes
  FOR DELETE USING (auth.uid() = user_id);

-- =========================================
-- FONCTIONS ET TRIGGERS
-- =========================================

-- Fonction pour générer automatiquement le numéro professeur
CREATE OR REPLACE FUNCTION get_next_teacher_number(user_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
  next_number INTEGER;
BEGIN
  -- Récupère le prochain numéro pour ce user
  SELECT COALESCE(MAX(teacher_number), 0) + 1
  INTO next_number
  FROM public.teachers
  WHERE user_id = user_uuid;
  
  RETURN next_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour générer l'employee_id automatiquement
CREATE OR REPLACE FUNCTION generate_teacher_employee_id()
RETURNS TRIGGER AS $$
BEGIN
  -- Si employee_id n'est pas fourni, le générer
  IF NEW.employee_id IS NULL OR NEW.employee_id = '' THEN
    NEW.employee_id := 'PROF' || EXTRACT(YEAR FROM CURRENT_DATE)::text || 
                      LPAD(NEW.teacher_number::text, 4, '0');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour l'employee_id
CREATE TRIGGER trigger_generate_teacher_employee_id
  BEFORE INSERT ON public.teachers
  FOR EACH ROW
  EXECUTE FUNCTION generate_teacher_employee_id();

-- Vérifier si la fonction update_updated_at_column existe déjà
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    -- Créer la fonction si elle n'existe pas
    EXECUTE '
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $trigger$
    BEGIN
      NEW.updated_at = TIMEZONE(''utc''::text, NOW());
      RETURN NEW;
    END;
    $trigger$ LANGUAGE plpgsql;
    ';
  END IF;
END $$;

-- Trigger pour updated_at
CREATE TRIGGER update_teachers_updated_at
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teacher_classes_updated_at
  BEFORE UPDATE ON public.teacher_classes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =========================================
-- INDEX POUR PERFORMANCES
-- =========================================

-- Index pour les professeurs
CREATE INDEX IF NOT EXISTS idx_teachers_user_id ON public.teachers(user_id);
CREATE INDEX IF NOT EXISTS idx_teachers_employee_id ON public.teachers(employee_id);
CREATE INDEX IF NOT EXISTS idx_teachers_teacher_number ON public.teachers(teacher_number);
CREATE INDEX IF NOT EXISTS idx_teachers_last_name ON public.teachers(last_name);
CREATE INDEX IF NOT EXISTS idx_teachers_status ON public.teachers(status);
CREATE INDEX IF NOT EXISTS idx_teachers_subject ON public.teachers USING GIN (to_tsvector('french', subject_specialties));

-- Index pour les relations professeurs-classes
CREATE INDEX IF NOT EXISTS idx_teacher_classes_teacher_id ON public.teacher_classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_classes_class_id ON public.teacher_classes(class_id);
CREATE INDEX IF NOT EXISTS idx_teacher_classes_user_id ON public.teacher_classes(user_id);

-- =========================================
-- VUES UTILES
-- =========================================

-- Vue pour les professeurs avec nombre de classes
CREATE OR REPLACE VIEW public.teachers_with_class_count AS
SELECT 
  t.*,
  COALESCE(tc.class_count, 0) as assigned_class_count,
  COALESCE(tc.class_names, '[]'::jsonb) as class_names
FROM public.teachers t
LEFT JOIN (
  SELECT 
    tc.teacher_id,
    COUNT(tc.class_id) as class_count,
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'level', c.level
      )
    ) as class_names
  FROM public.teacher_classes tc
  LEFT JOIN public.classes c ON tc.class_id = c.id
  GROUP BY tc.teacher_id
) tc ON t.id = tc.teacher_id;

-- Vue pour les statistiques des professeurs
CREATE OR REPLACE VIEW public.teacher_stats AS
SELECT 
  user_id,
  COUNT(*) as total_teachers,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_teachers,
  COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive_teachers,
  COUNT(CASE WHEN status = 'on_leave' THEN 1 END) as on_leave_teachers,
  COUNT(CASE WHEN salary_type = 'monthly' THEN 1 END) as monthly_salary_teachers,
  COUNT(CASE WHEN salary_type = 'hourly' THEN 1 END) as hourly_salary_teachers,
  AVG(CASE WHEN salary_type = 'monthly' THEN salary END) as avg_monthly_salary,
  AVG(CASE WHEN salary_type = 'hourly' THEN hourly_rate END) as avg_hourly_rate,
  AVG(experience_years) as avg_experience_years
FROM public.teachers
GROUP BY user_id;

-- =========================================
-- PERMISSIONS
-- =========================================

-- Autoriser l'accès aux utilisateurs authentifiés
GRANT ALL ON public.teachers TO authenticated;
GRANT ALL ON public.teacher_classes TO authenticated;
GRANT EXECUTE ON FUNCTION get_next_teacher_number(UUID) TO authenticated;

-- Permissions sur les vues
GRANT SELECT ON public.teachers_with_class_count TO authenticated;
GRANT SELECT ON public.teacher_stats TO authenticated;

-- =========================================
-- COMMENTAIRES
-- =========================================

COMMENT ON TABLE public.teachers IS 'Table des professeurs avec informations personnelles, professionnelles et administratives';
COMMENT ON TABLE public.teacher_classes IS 'Table de liaison entre professeurs et classes assignées';
COMMENT ON FUNCTION get_next_teacher_number(UUID) IS 'Génère le prochain numéro de professeur pour un utilisateur donné';
COMMENT ON VIEW public.teachers_with_class_count IS 'Vue des professeurs avec le nombre et les détails de leurs classes assignées';
COMMENT ON VIEW public.teacher_stats IS 'Vue des statistiques globales des professeurs par utilisateur';
