import { useEffect, useState } from 'react';

export default function App() {
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (res.ok) {
          setStatusMessage('La API responde y MongoDB también');
        } else {
          setStatusMessage('La API responde, pero MongoDB no está disponible');
        }
      } catch {
        setStatusMessage('No se ha podido consultar la API');
      }
    };

    checkHealth();
  }, []);

  return (
    <main>
      <h1>AulaFix</h1>
      {statusMessage && <p>{statusMessage}</p>}
    </main>
  );
}
