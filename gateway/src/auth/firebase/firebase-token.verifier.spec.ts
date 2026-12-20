jest.mock('firebase-admin', () => {
  const apps: unknown[] = [];
  const verifyIdToken = jest.fn();
  const getUser = jest.fn();
  const initializeApp = jest.fn(() => {
    apps.push({});
  });
  const auth = jest.fn(() => ({ verifyIdToken, getUser }));
  return { apps, initializeApp, auth };
});

import * as admin from 'firebase-admin';
import { FirebaseTokenVerifier } from './firebase-token.verifier';

describe('FirebaseTokenVerifier', () => {
  let verifier: FirebaseTokenVerifier;

  const verifyIdTokenMock = () =>
    (admin.auth() as unknown as { verifyIdToken: jest.Mock }).verifyIdToken;
  const getUserMock = () => (admin.auth() as unknown as { getUser: jest.Mock }).getUser;

  beforeEach(() => {
    (admin.apps as unknown[]).length = 0;
    jest.clearAllMocks();
    verifier = new FirebaseTokenVerifier();
  });

  it('initializes Firebase when no app exists and delegates verifyIdToken', async () => {
    verifyIdTokenMock().mockResolvedValueOnce({
      uid: 'user-1',
      email: 'user@example.com',
    });

    await expect(verifier.verifyIdToken('id-token')).resolves.toEqual({
      uid: 'user-1',
      email: 'user@example.com',
      role: undefined,
    });

    expect(admin.initializeApp).toHaveBeenCalledTimes(1);
    expect(admin.auth).toHaveBeenCalled();
    expect(verifyIdTokenMock()).toHaveBeenCalledWith('id-token');
  });

  it('does not initialize again when an app already exists', async () => {
    (admin.apps as unknown[]).push({});
    verifyIdTokenMock().mockResolvedValueOnce({ uid: 'u2' });

    await verifier.verifyIdToken('t2');

    expect(admin.initializeApp).not.toHaveBeenCalled();
    expect(verifyIdTokenMock()).toHaveBeenCalledWith('t2');
  });

  it('propagates verifyIdToken errors', async () => {
    verifyIdTokenMock().mockRejectedValueOnce(new Error('invalid token'));

    await expect(verifier.verifyIdToken('bad')).rejects.toThrow('invalid token');
  });

  it('extracts role custom claim when present', async () => {
    verifyIdTokenMock().mockResolvedValueOnce({
      uid: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
    });

    await expect(verifier.verifyIdToken('id-token')).resolves.toEqual({
      uid: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
    });
  });

  it('falls back to user record customClaims when token has no role yet', async () => {
    verifyIdTokenMock().mockResolvedValueOnce({
      uid: 'u5',
      email: 'u5@example.com',
    });
    getUserMock().mockResolvedValueOnce({ customClaims: { role: 'admin' } });

    await expect(verifier.verifyIdToken('id-token')).resolves.toEqual({
      uid: 'u5',
      email: 'u5@example.com',
      role: 'admin',
    });
    expect(getUserMock()).toHaveBeenCalledWith('u5');
  });

  it('ignores non-string role values', async () => {
    verifyIdTokenMock().mockResolvedValueOnce({
      uid: 'u3',
      role: 42,
    });

    await expect(verifier.verifyIdToken('id-token')).resolves.toEqual({
      uid: 'u3',
      email: undefined,
      role: undefined,
    });
  });

  it('ignores unknown role string values', async () => {
    verifyIdTokenMock().mockResolvedValueOnce({
      uid: 'u4',
      role: 'hacker',
    });

    await expect(verifier.verifyIdToken('id-token')).resolves.toEqual({
      uid: 'u4',
      email: undefined,
      role: undefined,
    });
  });
});
