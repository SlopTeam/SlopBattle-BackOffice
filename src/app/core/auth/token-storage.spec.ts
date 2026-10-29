import { TokenStorage } from './token-storage';

function jwt(exp: number): string {
  const payload = btoa(JSON.stringify({ sub: 1, exp })).replace(/=+$/, '');
  return `header.${payload}.signature`;
}

describe('TokenStorage', () => {
  const storage = new TokenStorage();

  beforeEach(() => localStorage.clear());

  it('returns a valid token', () => {
    const token = jwt(Math.floor(Date.now() / 1000) + 3600);
    storage.set(token);
    expect(storage.get()).toBe(token);
  });

  it('drops an expired token', () => {
    storage.set(jwt(Math.floor(Date.now() / 1000) - 10));
    expect(storage.get()).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it('drops a malformed token', () => {
    storage.set('not-a-jwt');
    expect(storage.get()).toBeNull();
  });
});
