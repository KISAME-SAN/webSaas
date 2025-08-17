// Utilitaires pour Firebase Realtime Database
import { realtimeDb } from '../lib/firebase';
import { 
  ref, 
  push, 
  set, 
  get, 
  update, 
  remove, 
  onValue, 
  off,
  query,
  orderByChild,
  orderByKey,
  limitToFirst,
  limitToLast,
  equalTo
} from 'firebase/database';

// Créer une référence
export const createRef = (path) => ref(realtimeDb, path);

// Écrire des données
export const writeData = async (path, data) => {
  try {
    const dbRef = ref(realtimeDb, path);
    await set(dbRef, data);
    return { success: true };
  } catch (error) {
    console.error('Erreur lors de l\'écriture:', error);
    return { success: false, error };
  }
};

// Ajouter des données avec un ID généré automatiquement
export const pushData = async (path, data) => {
  try {
    const dbRef = ref(realtimeDb, path);
    const newRef = push(dbRef, data);
    return { success: true, id: newRef.key };
  } catch (error) {
    console.error('Erreur lors du push:', error);
    return { success: false, error };
  }
};

// Lire des données une fois
export const readData = async (path) => {
  try {
    const dbRef = ref(realtimeDb, path);
    const snapshot = await get(dbRef);
    if (snapshot.exists()) {
      return { success: true, data: snapshot.val() };
    } else {
      return { success: true, data: null };
    }
  } catch (error) {
    console.error('Erreur lors de la lecture:', error);
    return { success: false, error };
  }
};

// Mettre à jour des données
export const updateData = async (path, updates) => {
  try {
    const dbRef = ref(realtimeDb, path);
    await update(dbRef, updates);
    return { success: true };
  } catch (error) {
    console.error('Erreur lors de la mise à jour:', error);
    return { success: false, error };
  }
};

// Supprimer des données
export const deleteData = async (path) => {
  try {
    const dbRef = ref(realtimeDb, path);
    await remove(dbRef);
    return { success: true };
  } catch (error) {
    console.error('Erreur lors de la suppression:', error);
    return { success: false, error };
  }
};

// Écouter les changements en temps réel
export const subscribeToData = (path, callback) => {
  const dbRef = ref(realtimeDb, path);
  onValue(dbRef, (snapshot) => {
    const data = snapshot.exists() ? snapshot.val() : null;
    callback(data);
  });
  return () => off(dbRef, 'value', callback);
};

// Requêtes avancées
export const queryData = async (path, options = {}) => {
  try {
    const dbRef = ref(realtimeDb, path);
    let queryRef = dbRef;

    // Ajouter les options de requête
    if (options.orderByChild) {
      queryRef = query(queryRef, orderByChild(options.orderByChild));
    } else if (options.orderByKey) {
      queryRef = query(queryRef, orderByKey());
    }

    if (options.equalTo) {
      queryRef = query(queryRef, equalTo(options.equalTo));
    }

    if (options.limitToFirst) {
      queryRef = query(queryRef, limitToFirst(options.limitToFirst));
    } else if (options.limitToLast) {
      queryRef = query(queryRef, limitToLast(options.limitToLast));
    }

    const snapshot = await get(queryRef);
    return { success: true, data: snapshot.exists() ? snapshot.val() : null };
  } catch (error) {
    console.error('Erreur lors de la requête:', error);
    return { success: false, error };
  }
};

// Fonctions spécialisées pour votre application

// Gestion des utilisateurs en ligne
export const setUserOnline = (userId) => {
  const userStatusRef = ref(realtimeDb, `status/${userId}`);
  const isOnlineForDatabase = {
    state: 'online',
    last_changed: Date.now(),
  };

  return set(userStatusRef, isOnlineForDatabase);
};

export const setUserOffline = (userId) => {
  const userStatusRef = ref(realtimeDb, `status/${userId}`);
  const isOfflineForDatabase = {
    state: 'offline',
    last_changed: Date.now(),
  };

  return set(userStatusRef, isOfflineForDatabase);
};

// Notifications en temps réel
export const sendNotification = async (userId, notification) => {
  const notificationData = {
    ...notification,
    timestamp: Date.now(),
    read: false,
    id: Date.now().toString()
  };

  return await pushData(`notifications/${userId}`, notificationData);
};

// Messages/Chat en temps réel
export const sendMessage = async (chatId, message) => {
  const messageData = {
    ...message,
    timestamp: Date.now(),
    id: Date.now().toString()
  };

  return await pushData(`chats/${chatId}/messages`, messageData);
};

// Données de session utilisateur pour des chargements rapides
export const saveUserSession = async (userId, sessionData) => {
  const sessionRef = `sessions/${userId}`;
  const data = {
    ...sessionData,
    lastActivity: Date.now(),
    timestamp: Date.now()
  };

  return await writeData(sessionRef, data);
};

export const getUserSession = async (userId) => {
  return await readData(`sessions/${userId}`);
};

// Compteurs en temps réel (likes, vues, etc.)
export const incrementCounter = async (path) => {
  try {
    const counterRef = ref(realtimeDb, path);
    const snapshot = await get(counterRef);
    const currentValue = snapshot.exists() ? snapshot.val() : 0;
    await set(counterRef, currentValue + 1);
    return { success: true, value: currentValue + 1 };
  } catch (error) {
    console.error('Erreur lors de l\'incrémentation:', error);
    return { success: false, error };
  }
};

// Mettre à jour les statistiques en temps réel
export const updateStats = async (path, stats) => {
  const timestamp = Date.now();
  const statsWithTimestamp = {
    ...stats,
    lastUpdated: timestamp
  };
  
  return await writeData(path, statsWithTimestamp);
};
