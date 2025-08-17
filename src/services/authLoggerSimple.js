import { supabase } from '../lib/supabase';

// Types d'événements d'authentification
export const AUTH_EVENT_TYPES = {
  REGISTER_ATTEMPT: 'register_attempt',
  REGISTER_SUCCESS: 'register_success', 
  REGISTER_FAILURE: 'register_failure',
  LOGIN_ATTEMPT: 'login_attempt',
  LOGIN_SUCCESS: 'login_success',
  LOGIN_FAILURE: 'login_failure',
  LOGOUT: 'logout',
  OAUTH_LOGIN_ATTEMPT: 'oauth_login_attempt',
  OAUTH_LOGIN_SUCCESS: 'oauth_login_success',
  OAUTH_LOGIN_FAILURE: 'oauth_login_failure'
};

/**
 * Version simplifiée du service de logging d'authentification
 */
class SimpleAuthLogger {
  constructor() {
    this.clientInfo = this.getClientInfo();
  }

  /**
   * Obtient les informations basiques sur le client
   */
  getClientInfo() {
    try {
      const userAgent = navigator.userAgent || 'Unknown';
      return {
        userAgent,
        language: navigator.language || 'Unknown',
        platform: navigator.platform || 'Unknown',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.warn('Erreur lors de la récupération des infos client:', error);
      return {
        userAgent: 'Unknown',
        language: 'Unknown',
        platform: 'Unknown',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Génère un ID de session unique
   */
  getSessionId() {
    try {
      let sessionId = sessionStorage.getItem('auth_session_id');
      if (!sessionId) {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('auth_session_id', sessionId);
      }
      return sessionId;
    } catch (error) {
      return `session_${Date.now()}_fallback`;
    }
  }

  /**
   * Enregistre un événement d'authentification (version simplifiée)
   */
  async logAuthEvent({
    eventType,
    success = false,
    userId = null,
    email = null,
    errorMessage = null,
    metadata = {}
  }) {
    try {
      // Métadonnées simplifiées
      const enrichedMetadata = {
        ...metadata,
        sessionId: this.getSessionId(),
        timestamp: new Date().toISOString(),
        url: typeof window !== 'undefined' ? window.location.href : null,
        simplified: true
      };

      // Insérer directement dans la table
      const { data, error } = await supabase
        .from('auth_logs')
        .insert([{
          user_id: userId,
          email: email,
          event_type: eventType,
          success: success,
          error_message: errorMessage,
          user_agent: navigator.userAgent || null,
          device_info: this.clientInfo,
          metadata: enrichedMetadata,
          created_at: new Date().toISOString()
        }])
        .select();

      if (error) {
        console.error('Erreur lors de l\'enregistrement du log:', error);
        return null;
      }

      console.log(`✅ Log simplifié enregistré: ${eventType}`, {
        userId,
        email,
        success,
        eventType
      });

      return data;
    } catch (error) {
      console.error('Erreur dans le logging simplifié:', error);
      return null;
    }
  }

  // Méthodes de convenance simplifiées
  async logRegisterAttempt(email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.REGISTER_ATTEMPT,
      success: false,
      email,
      metadata: { ...metadata, action: 'register_attempt' }
    });
  }

  async logRegisterSuccess(userId, email, userData = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.REGISTER_SUCCESS,
      success: true,
      userId,
      email,
      metadata: { 
        action: 'register_success',
        userProfile: userData
      }
    });
  }

  async logRegisterFailure(email, errorMessage, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.REGISTER_FAILURE,
      success: false,
      email,
      errorMessage,
      metadata: { ...metadata, action: 'register_failure' }
    });
  }

  async logLoginAttempt(email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGIN_ATTEMPT,
      success: false,
      email,
      metadata: { ...metadata, action: 'login_attempt' }
    });
  }

  async logLoginSuccess(userId, email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGIN_SUCCESS,
      success: true,
      userId,
      email,
      metadata: { ...metadata, action: 'login_success' }
    });
  }

  async logLoginFailure(email, errorMessage, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGIN_FAILURE,
      success: false,
      email,
      errorMessage,
      metadata: { ...metadata, action: 'login_failure' }
    });
  }

  async logLogout(userId, email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGOUT,
      success: true,
      userId,
      email,
      metadata: { ...metadata, action: 'logout' }
    });
  }

  async logOAuthAttempt(provider, email = null, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.OAUTH_LOGIN_ATTEMPT,
      success: false,
      email,
      metadata: { 
        ...metadata, 
        action: 'oauth_login_attempt',
        provider 
      }
    });
  }

  async logOAuthSuccess(userId, email, provider, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.OAUTH_LOGIN_SUCCESS,
      success: true,
      userId,
      email,
      metadata: { 
        ...metadata, 
        action: 'oauth_login_success',
        provider 
      }
    });
  }

  async logOAuthFailure(provider, errorMessage, email = null, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.OAUTH_LOGIN_FAILURE,
      success: false,
      email,
      errorMessage,
      metadata: { 
        ...metadata, 
        action: 'oauth_login_failure',
        provider 
      }
    });
  }
}

// Créer une instance unique du logger simplifié
const simpleAuthLogger = new SimpleAuthLogger();

export default simpleAuthLogger;
