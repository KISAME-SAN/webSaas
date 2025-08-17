# 🎯 Guide Visuel Google OAuth - Configuration Complète

## 📋 **Récapitulatif de votre Configuration Supabase**

Dans Supabase, vous devez remplir ces champs :
- **URL de rappel** : `https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback` ✅ *Déjà configuré*
- **Client ID** : À récupérer de Google Cloud Console ⏳
- **Client Secret** : À récupérer de Google Cloud Console ⏳

---

## 🚀 **ÉTAPE 1 : Google Cloud Console - Créer le Projet**

### **1.1 Aller sur Google Cloud Console**
```
🌐 https://console.cloud.google.com/
```

### **1.2 Créer un Nouveau Projet**
1. Cliquez sur le **sélecteur de projet** (en haut à gauche)
2. Cliquez sur **"NOUVEAU PROJET"**
3. **Nom du projet** : `EcolaManager-Auth` ou `EcolaManager`
4. Cliquez sur **"CRÉER"**
5. **Attendez** que le projet soit créé (1-2 minutes)

---

## 🔧 **ÉTAPE 2 : Activer l'API Google**

### **2.1 Navigation**
1. Menu hamburger ☰ (en haut à gauche)
2. **"APIs et services"** > **"Bibliothèque"**

### **2.2 Rechercher et Activer**
1. Dans la barre de recherche, tapez : `google identity`
2. Cliquez sur **"Google Identity Toolkit API"**
3. Cliquez sur **"ACTIVER"**

*Alternative si pas trouvé :*
- Recherchez **"Google+ API"** et activez-la
- Ou **"People API"**

---

## 🛡️ **ÉTAPE 3 : Configurer l'Écran de Consentement**

### **3.1 Navigation**
1. **"APIs et services"** > **"Écran de consentement OAuth"**

### **3.2 Configuration**
1. **Type d'utilisateur** : `Externe` *(obligatoire si pas d'organisation)*
2. Cliquez sur **"CRÉER"**

### **3.3 Remplir les Informations**
**Informations sur l'application :**
- **Nom de l'application** : `EcolaManager`
- **E-mail d'assistance utilisateur** : `votre-email@gmail.com`

**Domaine autorisé :**
- **Domaines autorisés** : `syyzarstnvnerknzgxik.supabase.co`

**Coordonnées du développeur :**
- **Adresses e-mail** : `votre-email@gmail.com`

3. Cliquez sur **"ENREGISTRER ET CONTINUER"**
4. **Portées** : Cliquez sur **"ENREGISTRER ET CONTINUER"** *(pas de changement)*
5. **Utilisateurs de test** : Cliquez sur **"ENREGISTRER ET CONTINUER"** *(pas nécessaire)*

---

## 🔑 **ÉTAPE 4 : Créer les Identifiants OAuth**

### **4.1 Navigation**
1. **"APIs et services"** > **"Identifiants"**
2. Cliquez sur **"+ CRÉER DES IDENTIFIANTS"**
3. Sélectionnez **"ID client OAuth 2.0"**

### **4.2 Configuration de l'ID Client**

**Type d'application** : `Application Web`

**Nom** : `EcolaManager Web Client`

**Origines JavaScript autorisées** :
```
http://localhost:5174
http://localhost:3000
```

**URI de redirection autorisés** :
```
https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback
```

### **4.3 Créer et Récupérer**
1. Cliquez sur **"CRÉER"**
2. Une popup s'ouvre avec vos identifiants

**COPIEZ IMMÉDIATEMENT** :
- **ID client** : `123456789-abcdef.apps.googleusercontent.com`
- **Code secret** : `GOCSPX-AbCdEfGhIjKlMnOpQr`

---

## ⚙️ **ÉTAPE 5 : Configuration Supabase**

### **5.1 Retourner dans Supabase**
1. Allez sur [app.supabase.com](https://app.supabase.com)
2. Votre projet > **Authentication** > **Settings** > **Auth Providers**
3. Trouvez **Google** dans la liste

### **5.2 Configuration Google Provider**

**✅ Enabled** : Cocher cette case

**🔑 Client ID (for OAuth)** :
```
[Coller votre Client ID ici]
```
*Exemple : `123456789-abcdef.apps.googleusercontent.com`*

**🔐 Client Secret (for OAuth)** :
```
[Coller votre Client Secret ici]
```
*Exemple : `GOCSPX-AbCdEfGhIjKlMnOpQr`*

**🔗 Redirect URL (for OAuth)** : *(Déjà rempli)*
```
https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback
```

**🔄 Skip nonce check** : ❌ Laisser décoché

### **5.3 Sauvegarder**
Cliquez sur **"SAVE"** en bas

---

## 🧪 **ÉTAPE 6 : Test Final**

### **6.1 Attendre la Propagation**
⏱️ **Attendez 2-3 minutes** que la configuration se propage

### **6.2 Test via Script**
```bash
node test-google-oauth.js
```

### **6.3 Test Réel**
1. Allez sur `http://localhost:5174/login`
2. Cliquez sur **"Continuer avec Google"**
3. Vérifiez que la page Google s'ouvre

---

## ❌ **Dépannage Erreurs Communes**

### **Erreur : "provider is not enabled"**
- ✅ Vérifiez que **Enabled** est coché dans Supabase
- ✅ Attendez 2-3 minutes après la sauvegarde

### **Erreur : "redirect_uri_mismatch"**
- ✅ Vérifiez que l'URL de redirection est exactement :
  ```
  https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback
  ```
- ✅ Pas d'espace, pas de faute de frappe

### **Erreur : "invalid_client"**
- ✅ Vérifiez Client ID et Client Secret
- ✅ Pas d'espaces au début/fin
- ✅ Régénérez les identifiants si nécessaire

### **Page blanche ou pas de redirection**
- ✅ Vérifiez que JavaScript origins inclut `http://localhost:5174`
- ✅ Vérifiez que le projet Google Cloud est bien sélectionné

---

## 📋 **Checklist de Vérification**

Avant de tester, assurez-vous que :

**Google Cloud Console :**
- [ ] Projet créé
- [ ] API activée (Google Identity ou Google+ API)
- [ ] Écran de consentement configuré
- [ ] ID client OAuth créé
- [ ] JavaScript Origins : `http://localhost:5174`
- [ ] Redirect URI : `https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback`

**Supabase Dashboard :**
- [ ] Google Provider **Enabled**
- [ ] **Client ID** copié correctement
- [ ] **Client Secret** copié correctement
- [ ] **SAVE** cliqué

**Test Final :**
- [ ] Attendu 2-3 minutes
- [ ] Test script réussi
- [ ] Test réel sur `/login` réussi

---

## 🎯 **Résultat Attendu**

Après configuration complète :
1. Clic sur **"Continuer avec Google"**
2. ➡️ Redirection vers Google
3. ➡️ Page de consentement Google
4. ➡️ Retour vers `http://localhost:5174/dashboard`
5. ✅ Utilisateur connecté dans votre app

🎉 **C'est parti !** Suivez ces étapes une par une et votre Google OAuth fonctionnera parfaitement !
