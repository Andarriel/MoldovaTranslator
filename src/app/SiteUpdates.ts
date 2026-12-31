type Container = Pick<ServiceWorkerContainer, 'controller' | 'register' | 'addEventListener'>;

/** Stores the site in the browser for offline use and notices when a newer version has replaced the stored one. */
export class SiteUpdates {
  private registration: ServiceWorkerRegistration | null = null;

  constructor(private readonly container: Container) {}

  /** Calls back each time a newer version is stored. The page itself is old until it is reloaded. */
  start(onUpdated: () => void): void {
    // Storing the site for the first time is not an update.
    let isStored = this.container.controller !== null;
    this.container.addEventListener('controllerchange', () => {
      if (isStored) onUpdated();
      isStored = true;
    });
    this.container
      .register('./sw.js', { updateViaCache: 'none' })
      .then((registration) => (this.registration = registration))
      .catch(() => {
        // Without storage the site still works, but only online.
      });
  }

  check(): void {
    this.registration?.update().catch(() => {
      // No internet now; the next check will find it.
    });
  }
}
