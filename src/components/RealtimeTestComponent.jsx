import React, { useState, useEffect } from 'react';
import { 
  writeData, 
  readData, 
  subscribeToData, 
  incrementCounter,
  sendNotification,
  setUserOnline,
  setUserOffline
} from '../utils/realtimeDatabase';

const RealtimeTestComponent = () => {
  const [message, setMessage] = useState('');
  const [realTimeData, setRealTimeData] = useState(null);
  const [counter, setCounter] = useState(0);
  const [status, setStatus] = useState('Prêt à tester');

  useEffect(() => {
    // S'abonner aux changements en temps réel
    const unsubscribe = subscribeToData('test/messages', (data) => {
      setRealTimeData(data);
    });

    // Marquer l'utilisateur comme en ligne (pour demo)
    setUserOnline('test-user-1');

    return () => {
      unsubscribe();
      setUserOffline('test-user-1');
    };
  }, []);

  const handleWriteTest = async () => {
    setStatus('Écriture en cours...');
    const result = await writeData('test/messages', {
      text: message,
      timestamp: Date.now(),
      author: 'Test User'
    });
    
    if (result.success) {
      setStatus('✅ Données écrites avec succès!');
      setMessage('');
    } else {
      setStatus('❌ Erreur lors de l\'écriture');
    }
  };

  const handleReadTest = async () => {
    setStatus('Lecture en cours...');
    const result = await readData('test/messages');
    
    if (result.success) {
      setStatus('✅ Données lues avec succès!');
      console.log('Données lues:', result.data);
    } else {
      setStatus('❌ Erreur lors de la lecture');
    }
  };

  const handleCounterTest = async () => {
    setStatus('Incrémentation du compteur...');
    const result = await incrementCounter('test/counter');
    
    if (result.success) {
      setCounter(result.value);
      setStatus(`✅ Compteur incrémenté: ${result.value}`);
    } else {
      setStatus('❌ Erreur lors de l\'incrémentation');
    }
  };

  const handleNotificationTest = async () => {
    setStatus('Envoi de notification...');
    const result = await sendNotification('test-user-1', {
      title: 'Test Notification',
      body: 'Ceci est un test de notification en temps réel',
      type: 'info'
    });
    
    if (result.success) {
      setStatus('✅ Notification envoyée!');
    } else {
      setStatus('❌ Erreur lors de l\'envoi');
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">
        🔥 Test Firebase Realtime Database
      </h1>
      
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
        <strong>Status:</strong> {status}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Test d'écriture */}
        <div className="border p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Test d'écriture</h3>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tapez votre message..."
            className="w-full border p-2 rounded mb-2"
          />
          <button 
            onClick={handleWriteTest}
            className="w-full bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Écrire dans la DB
          </button>
        </div>

        {/* Test de lecture */}
        <div className="border p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Test de lecture</h3>
          <button 
            onClick={handleReadTest}
            className="w-full bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
          >
            Lire depuis la DB
          </button>
        </div>

        {/* Test de compteur */}
        <div className="border p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Test de compteur</h3>
          <p className="mb-2">Compteur actuel: <strong>{counter}</strong></p>
          <button 
            onClick={handleCounterTest}
            className="w-full bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600"
          >
            Incrémenter
          </button>
        </div>

        {/* Test de notification */}
        <div className="border p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Test de notification</h3>
          <button 
            onClick={handleNotificationTest}
            className="w-full bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600"
          >
            Envoyer Notification
          </button>
        </div>
      </div>

      {/* Affichage des données en temps réel */}
      <div className="mt-6 border p-4 rounded-lg bg-gray-50">
        <h3 className="font-semibold mb-2">Données en temps réel:</h3>
        <pre className="text-sm overflow-auto">
          {realTimeData ? JSON.stringify(realTimeData, null, 2) : 'Aucune donnée'}
        </pre>
      </div>

      <div className="mt-4 text-sm text-gray-600">
        <p>
          <strong>Instructions:</strong>
        </p>
        <ul className="list-disc ml-4">
          <li>Tapez un message et cliquez sur "Écrire" pour tester l'écriture</li>
          <li>Cliquez sur "Lire" pour récupérer les données</li>
          <li>Les données en temps réel se mettent à jour automatiquement</li>
          <li>Le compteur s'incrémente à chaque clic</li>
          <li>Les notifications sont stockées dans la base</li>
        </ul>
      </div>
    </div>
  );
};

export default RealtimeTestComponent;
