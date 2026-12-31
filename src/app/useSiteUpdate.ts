import { useEffect, useState } from 'react';
import { SiteUpdates } from './SiteUpdates';

const CHECK_EVERY_MS = 30 * 60 * 1000;
const FIRST_ACTIONS = ['pointerdown', 'keydown', 'drop'] as const;

/**
 * Keeps the page on the newest version, so that nobody has to reload it by hand. It reloads itself when the user
 * won't notice: before they do anything, or while they look at another window and nothing here would be lost.
 *
 * @returns true when a newer version waits for the user, who is in the middle of something.
 */
export function useSiteUpdate(isBusy: boolean): boolean {
  const [isWaiting, setIsWaiting] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [isHidden, setIsHidden] = useState(document.hidden);

  useEffect(() => {
    const touch = (): void => setIsTouched(true);
    for (const action of FIRST_ACTIONS) window.addEventListener(action, touch, { once: true, capture: true });
    return () => FIRST_ACTIONS.forEach((action) => window.removeEventListener(action, touch, { capture: true }));
  }, []);

  useEffect(() => {
    // While developing, stored files would only get in the way.
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const updates = new SiteUpdates(navigator.serviceWorker);
    updates.start(() => setIsWaiting(true));
    const timer = setInterval(() => updates.check(), CHECK_EVERY_MS);
    const onVisibility = (): void => {
      setIsHidden(document.hidden);
      if (!document.hidden) updates.check();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const canReload = isWaiting && (!isTouched || (isHidden && !isBusy));
  useEffect(() => {
    if (canReload) window.location.reload();
  }, [canReload]);

  return isWaiting && !canReload;
}
