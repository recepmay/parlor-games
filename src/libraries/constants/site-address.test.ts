import { afterEach, describe, expect, it, vi } from 'vitest';

const loadReportAddress = async (basePath: string): Promise<string> => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_BASE_PATH', basePath);

  return (await import('./site-address')).REPORT_ADDRESS;
};

afterEach(() => vi.unstubAllEnvs());

describe('REPORT_ADDRESS', () => {
  it('leads to the repository the site was built from', async () => {
    expect(await loadReportAddress('/another-name')).toBe(
      'https://github.com/recepmay/another-name/issues/new'
    );
  });

  it('knows the repository without a folder as well', async () => {
    expect(await loadReportAddress('')).toBe('https://github.com/recepmay/bentolino/issues/new');
  });
});
