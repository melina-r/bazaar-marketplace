jest.mock('firebase-admin', () => {
  const apps: unknown[] = [];
  const verifyIdToken = jest.fn();
  const initializeApp = jest.fn(() => {
    apps.push({});
  });
  const auth = jest.fn(() => ({ verifyIdToken }));
  return { apps, initializeApp, auth };
});

import * as admin from 'firebase-admin';
import { FirebaseTokenVerifier } from './firebase-token.verifier';

describe('FirebaseTokenVerifier', () => {
  let verifier: FirebaseTokenVerifier;

  const verifyIdTokenMock = () =>
    (admin.auth() as unknown as { verifyIdToken: jest.Mock }).verifyIdToken;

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
});
