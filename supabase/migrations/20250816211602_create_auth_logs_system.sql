-- Migration pour créer le système de logging d'authentification
-- Date: 2025-08-16
-- Description: Table pour enregistrer tous les événements d'authentification (connexions, inscriptions, déconnexions, etc.)

-- Créer le type ENUM pour les types d'événements
CREATE TYPE auth_event_type AS ENUM (
  'register_attempt',
  'register_success', 
  'register_failure',
  'login_attempt',
  'login_success',
  'login_failure',
  'logout',
  'password_reset_request',
  'password_reset_success',
  'oauth_login_attempt',
  'oauth_login_success',
  'oauth_login_failure',
  'token_refresh',
  'session_expired',
  'account_locked',
  'suspicious_activity'
);

-- Table principale pour les logs d'authentification
CREATE TABLE public.auth_logs (
  -- Identifiants
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Informations utilisateur
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email VARCHAR(255),
  
  -- Détails de l'événement
  event_type auth_event_type NOT NULL,
  success BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  
  -- Informations techniques
  ip_address INET,
  user_agent TEXT,
  device_info JSONB DEFAULT '{}'::jsonb,
  
  -- Métadonnées additionnelles
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Géolocalisation (optionnel)
  country VARCHAR(2),
  city VARCHAR(100),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Index pour optimiser les requêtes
  CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Créer les index pour optimiser les performances
CREATE INDEX idx_auth_logs_user_id ON public.auth_logs(user_id);
CREATE INDEX idx_auth_logs_email ON public.auth_logs(email);
CREATE INDEX idx_auth_logs_event_type ON public.auth_logs(event_type);
CREATE INDEX idx_auth_logs_created_at ON public.auth_logs(created_at DESC);
CREATE INDEX idx_auth_logs_ip_address ON public.auth_logs(ip_address);
CREATE INDEX idx_auth_logs_success ON public.auth_logs(success);
CREATE INDEX idx_auth_logs_user_event_date ON public.auth_logs(user_id, event_type, created_at DESC);

-- Index composite pour les recherches complexes
CREATE INDEX idx_auth_logs_composite ON public.auth_logs(user_id, event_type, success, created_at DESC);

-- Politique RLS (Row Level Security)
ALTER TABLE public.auth_logs ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre la lecture seulement aux utilisateurs authentifiés de leurs propres logs
CREATE POLICY "Users can view their own auth logs" 
  ON public.auth_logs FOR SELECT 
  USING (auth.uid() = user_id);

-- Politique pour permettre l'insertion (pour le système)
CREATE POLICY "Allow auth log insertion" 
  ON public.auth_logs FOR INSERT 
  WITH CHECK (true);

-- Politique pour les administrateurs (avec un rôle spécial)
CREATE POLICY "Admins can view all auth logs" 
  ON public.auth_logs FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles 
      WHERE id = auth.uid() 
      AND status = 'directeur'
    )
  );

-- Fonction pour nettoyer les anciens logs (optionnel, garde 1 an)
CREATE OR REPLACE FUNCTION cleanup_old_auth_logs()
RETURNS void AS $$
BEGIN
  DELETE FROM public.auth_logs 
  WHERE created_at < NOW() - INTERVAL '1 year';
END;
$$ LANGUAGE plpgsql;

-- Fonction utilitaire pour enregistrer un log d'authentification
CREATE OR REPLACE FUNCTION log_auth_event(
  p_user_id UUID DEFAULT NULL,
  p_email VARCHAR(255) DEFAULT NULL,
  p_event_type auth_event_type DEFAULT 'login_attempt',
  p_success BOOLEAN DEFAULT false,
  p_error_message TEXT DEFAULT NULL,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_device_info JSONB DEFAULT '{}'::jsonb,
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_country VARCHAR(2) DEFAULT NULL,
  p_city VARCHAR(100) DEFAULT NULL
) 
RETURNS UUID AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO public.auth_logs (
    user_id,
    email, 
    event_type,
    success,
    error_message,
    ip_address,
    user_agent,
    device_info,
    metadata,
    country,
    city,
    created_at
  ) VALUES (
    p_user_id,
    p_email,
    p_event_type,
    p_success,
    p_error_message,
    p_ip_address,
    p_user_agent,
    p_device_info,
    p_metadata,
    p_country,
    p_city,
    NOW()
  ) RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$ LANGUAGE plpgsql;

-- Vue pour les statistiques d'authentification
CREATE OR REPLACE VIEW auth_stats AS
SELECT 
  event_type,
  success,
  COUNT(*) as count,
  DATE_TRUNC('day', created_at) as date
FROM public.auth_logs 
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY event_type, success, DATE_TRUNC('day', created_at)
ORDER BY date DESC;

-- Vue pour les connexions récentes par utilisateur
CREATE OR REPLACE VIEW recent_user_activity AS
SELECT 
  al.user_id,
  up.full_name,
  up.email as user_email,
  al.event_type,
  al.success,
  al.ip_address,
  al.created_at
FROM public.auth_logs al
LEFT JOIN public.user_profiles up ON al.user_id = up.id
WHERE al.created_at >= NOW() - INTERVAL '7 days'
AND al.event_type IN ('login_success', 'login_failure', 'logout')
ORDER BY al.created_at DESC;

-- Vue pour détecter les activités suspectes
CREATE OR REPLACE VIEW suspicious_activity AS
SELECT 
  user_id,
  email,
  ip_address,
  COUNT(*) as failed_attempts,
  MIN(created_at) as first_attempt,
  MAX(created_at) as last_attempt
FROM public.auth_logs 
WHERE event_type = 'login_failure'
AND created_at >= NOW() - INTERVAL '1 hour'
GROUP BY user_id, email, ip_address
HAVING COUNT(*) >= 5
ORDER BY failed_attempts DESC;

-- Trigger pour nettoyer automatiquement les anciens logs (hebdomadaire)
CREATE OR REPLACE FUNCTION trigger_cleanup_auth_logs()
RETURNS trigger AS $$
BEGIN
  -- Exécuter le nettoyage seulement 1% du temps pour éviter la surcharge
  IF random() < 0.01 THEN
    PERFORM cleanup_old_auth_logs();
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auth_logs_cleanup_trigger
  AFTER INSERT ON public.auth_logs
  FOR EACH STATEMENT
  EXECUTE FUNCTION trigger_cleanup_auth_logs();

-- Commentaires pour la documentation
COMMENT ON TABLE public.auth_logs IS 'Table pour enregistrer tous les événements d''authentification et de sécurité';
COMMENT ON COLUMN public.auth_logs.event_type IS 'Type d''événement d''authentification';
COMMENT ON COLUMN public.auth_logs.device_info IS 'Informations sur l''appareil utilisé (OS, navigateur, etc.)';
COMMENT ON COLUMN public.auth_logs.metadata IS 'Données additionnelles spécifiques à l''événement';
COMMENT ON FUNCTION log_auth_event IS 'Fonction utilitaire pour enregistrer facilement un événement d''authentification';
