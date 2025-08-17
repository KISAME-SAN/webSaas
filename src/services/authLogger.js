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
  PASSWORD_RESET_REQUEST: 'password_reset_request',
  PASSWORD_RESET_SUCCESS: 'password_reset_success',
  OAUTH_LOGIN_ATTEMPT: 'oauth_login_attempt',
  OAUTH_LOGIN_SUCCESS: 'oauth_login_success',
  OAUTH_LOGIN_FAILURE: 'oauth_login_failure',
  TOKEN_REFRESH: 'token_refresh',
  SESSION_EXPIRED: 'session_expired',
  ACCOUNT_LOCKED: 'account_locked',
  SUSPICIOUS_ACTIVITY: 'suspicious_activity'
};

/**
 * Classe pour gérer le logging des événements d'authentification
 */
class AuthLogger {
  constructor() {
    this.clientInfo = this.getClientInfo();
  }

  /**
   * Obtient les informations sur le client (navigateur, OS, etc.)
   */
  getClientInfo() {
    const userAgent = navigator.userAgent;
    const deviceInfo = {
      userAgent,
      language: navigator.language,
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
      screenResolution: `${screen.width}x${screen.height}`,
      colorDepth: screen.colorDepth,
      pixelDepth: screen.pixelDepth,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timestamp: new Date().toISOString()
    };

    // Détection basique du navigateur
    let browserName = 'Unknown';
    let browserVersion = 'Unknown';
    let osName = 'Unknown';

    // Détection du navigateur
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
      browserName = 'Chrome';
      const match = userAgent.match(/Chrome\/(\d+\.\d+)/);
      browserVersion = match ? match[1] : 'Unknown';
    } else if (userAgent.includes('Firefox')) {
      browserName = 'Firefox';
      const match = userAgent.match(/Firefox\/(\d+\.\d+)/);
      browserVersion = match ? match[1] : 'Unknown';
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
      browserName = 'Safari';
      const match = userAgent.match(/Version\/(\d+\.\d+)/);
      browserVersion = match ? match[1] : 'Unknown';
    } else if (userAgent.includes('Edg')) {
      browserName = 'Edge';
      const match = userAgent.match(/Edg\/(\d+\.\d+)/);
      browserVersion = match ? match[1] : 'Unknown';
    }

    // Détection de l'OS
    if (userAgent.includes('Windows NT')) {
      osName = 'Windows';
      const match = userAgent.match(/Windows NT (\d+\.\d+)/);
      if (match) {
        const version = match[1];
        if (version === '10.0') osName = 'Windows 10/11';
        else if (version === '6.3') osName = 'Windows 8.1';
        else if (version === '6.1') osName = 'Windows 7';
        else osName = `Windows NT ${version}`;
      }
    } else if (userAgent.includes('Mac OS X')) {
      osName = 'macOS';
      const match = userAgent.match(/Mac OS X (\d+[._]\d+[._]?\d*)/);
      if (match) osName = `macOS ${match[1].replace(/_/g, '.')}`;
    } else if (userAgent.includes('Linux')) {
      osName = 'Linux';
      if (userAgent.includes('Ubuntu')) osName = 'Ubuntu Linux';
      else if (userAgent.includes('Android')) osName = 'Android';
    } else if (userAgent.includes('iOS') || userAgent.includes('iPhone') || userAgent.includes('iPad')) {
      osName = 'iOS';
      const match = userAgent.match(/OS (\d+[._]\d+[._]?\d*)/);
      if (match) osName = `iOS ${match[1].replace(/_/g, '.')}`;
    }

    // Détection du type d'appareil
    let deviceType = 'desktop';
    if (userAgent.includes('Mobile') || userAgent.includes('Android')) {
      deviceType = 'mobile';
    } else if (userAgent.includes('Tablet') || userAgent.includes('iPad')) {
      deviceType = 'tablet';
    }

    deviceInfo.browser = `${browserName} ${browserVersion}`;
    deviceInfo.os = osName;
    deviceInfo.deviceType = deviceType;

    return deviceInfo;
  }

  /**
   * Obtient l'adresse IP du client (approximative)
   */
  async getClientIP() {
    try {
      // Utiliser un service gratuit pour obtenir l'IP
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch('https://api.ipify.org?format=json', { 
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      const data = await response.json();
      return data.ip;
    } catch (error) {
      console.warn('Impossible de récupérer l\'IP client:', error);
      return null;
    }
  }

  /**
   * Obtient les informations de géolocalisation basées sur l'IP
   */
  async getLocationInfo(ip) {
    if (!ip) return { country: null, city: null };

    try {
      // Utiliser un service gratuit de géolocalisation IP
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch(`https://ipapi.co/${ip}/json/`, {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      const data = await response.json();
      
      return {
        country: data.country_code || null,
        city: data.city || null,
        region: data.region || null,
        countryName: data.country_name || null
      };
    } catch (error) {
      console.warn('Impossible de récupérer la géolocalisation:', error);
      return { country: null, city: null };
    }
  }

  /**
   * Enregistre un événement d'authentification dans la base de données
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
      // Obtenir l'IP du client
      const ipAddress = await this.getClientIP();
      
      // Obtenir les informations de localisation
      const locationInfo = await this.getLocationInfo(ipAddress);

      // Enrichir les métadonnées
      const enrichedMetadata = {
        ...metadata,
        sessionId: this.getSessionId(),
        timestamp: new Date().toISOString(),
        url: window.location.href,
        referrer: document.referrer || null,
        ...locationInfo
      };

      // Appeler la fonction RPC pour enregistrer le log
      const { data, error } = await supabase.rpc('log_auth_event', {
        p_user_id: userId,
        p_email: email,
        p_event_type: eventType,
        p_success: success,
        p_error_message: errorMessage,
        p_ip_address: ipAddress,
        p_user_agent: navigator.userAgent,
        p_device_info: this.clientInfo,
        p_metadata: enrichedMetadata,
        p_country: locationInfo.country,
        p_city: locationInfo.city
      });

      if (error) {
        console.error('Erreur lors de l\'enregistrement du log d\'authentification:', error);
        return null;
      }

      console.log(`✅ Log d'authentification enregistré: ${eventType}`, {
        userId,
        email,
        success,
        eventType
      });

      return data;
    } catch (error) {
      console.error('Erreur lors du logging d\'authentification:', error);
      return null;
    }
  }

  /**
   * Génère ou récupère un ID de session unique
   */
  getSessionId() {
    let sessionId = sessionStorage.getItem('auth_session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('auth_session_id', sessionId);
    }
    return sessionId;
  }

  // Méthodes de convenance pour chaque type d'événement

  /**
   * Enregistre une tentative d'inscription
   */
  async logRegisterAttempt(email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.REGISTER_ATTEMPT,
      success: false,
      email,
      metadata: { ...metadata, action: 'register_attempt' }
    });
  }

  /**
   * Enregistre une inscription réussie
   */
  async logRegisterSuccess(userId, email, userData = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.REGISTER_SUCCESS,
      success: true,
      userId,
      email,
      metadata: { 
        action: 'register_success',
        userProfile: {
          fullName: userData.full_name,
          schoolName: userData.school_name
        }
      }
    });
  }

  /**
   * Enregistre un échec d'inscription
   */
  async logRegisterFailure(email, errorMessage, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.REGISTER_FAILURE,
      success: false,
      email,
      errorMessage,
      metadata: { ...metadata, action: 'register_failure' }
    });
  }

  /**
   * Enregistre une tentative de connexion
   */
  async logLoginAttempt(email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGIN_ATTEMPT,
      success: false,
      email,
      metadata: { ...metadata, action: 'login_attempt' }
    });
  }

  /**
   * Enregistre une connexion réussie
   */
  async logLoginSuccess(userId, email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGIN_SUCCESS,
      success: true,
      userId,
      email,
      metadata: { ...metadata, action: 'login_success' }
    });
  }

  /**
   * Enregistre un échec de connexion
   */
  async logLoginFailure(email, errorMessage, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGIN_FAILURE,
      success: false,
      email,
      errorMessage,
      metadata: { ...metadata, action: 'login_failure' }
    });
  }

  /**
   * Enregistre une déconnexion
   */
  async logLogout(userId, email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.LOGOUT,
      success: true,
      userId,
      email,
      metadata: { ...metadata, action: 'logout' }
    });
  }

  /**
   * Enregistre une tentative de connexion OAuth
   */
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

  /**
   * Enregistre une connexion OAuth réussie
   */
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

  /**
   * Enregistre un échec de connexion OAuth
   */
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

  /**
   * Enregistre une activité suspecte
   */
  async logSuspiciousActivity(description, email = null, userId = null, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.SUSPICIOUS_ACTIVITY,
      success: false,
      userId,
      email,
      errorMessage: description,
      metadata: { 
        ...metadata, 
        action: 'suspicious_activity',
        description,
        securityAlert: true
      }
    });
  }

  /**
   * Enregistre une expiration de session
   */
  async logSessionExpired(userId, email, metadata = {}) {
    return await this.logAuthEvent({
      eventType: AUTH_EVENT_TYPES.SESSION_EXPIRED,
      success: false,
      userId,
      email,
      metadata: { 
        ...metadata, 
        action: 'session_expired',
        reason: 'Token expiré'
      }
    });
  }
}

// Créer une instance unique du logger
const authLogger = new AuthLogger();

export default authLogger;

// Export des fonctions utilitaires
export const {
  logRegisterAttempt,
  logRegisterSuccess,
  logRegisterFailure,
  logLoginAttempt,
  logLoginSuccess,
  logLoginFailure,
  logLogout,
  logOAuthAttempt,
  logOAuthSuccess,
  logOAuthFailure,
  logSuspiciousActivity,
  logSessionExpired
} = authLogger;
