import { describe, expect, it } from 'vitest';
import { APP_NAME } from '@/lib/constants';

describe('scaffold smoke', () => {
  it('exposes the app name', () => {
    expect(APP_NAME).toBe('BCA Sem-6 Hub');
  });
});
