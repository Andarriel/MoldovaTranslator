import { useEffect, useState } from 'react';

/** True once the page is stored in the browser and opens without the internet. */
export function useOfflineReady(): boolean {
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    void navigator.serviceWorker.ready.then(() => setIsReady(true));
  }, []);
  return isReady;
}
