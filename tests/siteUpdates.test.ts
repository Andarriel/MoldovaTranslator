import { describe, expect, it, vi } from 'vitest';
import { SiteUpdates } from '../src/app/SiteUpdates';

const browser = (controller: object | null, register = vi.fn().mockResolvedValue({ update: vi.fn().mockResolvedValue(undefined) })) => {
  let changed = (): void => undefined;
  const container = { controller, register, addEventListener: (_: string, listener: () => void) => void (changed = listener) };
  return { container: container as never, register, storeNewVersion: () => changed() };
};

describe('SiteUpdates', () => {
  it('stays quiet when the site is stored for the first time, but not later', () => {
    const { container, storeNewVersion } = browser(null);
    const onUpdated = vi.fn();
    new SiteUpdates(container).start(onUpdated);
    storeNewVersion();
    expect(onUpdated).not.toHaveBeenCalled();
    storeNewVersion();
    expect(onUpdated).toHaveBeenCalledOnce();
  });

  it('notices a newer version of a stored site', () => {
    const { container, storeNewVersion } = browser({});
    const onUpdated = vi.fn();
    new SiteUpdates(container).start(onUpdated);
    storeNewVersion();
    expect(onUpdated).toHaveBeenCalledOnce();
  });

  it('survives a browser that refuses to store the site', async () => {
    const { container, register } = browser(null, vi.fn().mockRejectedValue(new Error('refused')));
    const updates = new SiteUpdates(container);
    updates.start(() => undefined);
    await Promise.resolve();
    expect(() => updates.check()).not.toThrow();
    expect(register).toHaveBeenCalledOnce();
  });
});
