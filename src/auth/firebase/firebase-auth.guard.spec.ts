import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { RequestWithUser } from '../request-with-user';
import type { TokenVerifier } from '../token-verifier.interface';
import { FirebaseAuthGuard } from './firebase-auth.guard';

function createHttpContext(req: Partial<RequestWithUser>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req as RequestWithUser,
    }),
    getClass: jest.fn(),
    getHandler: jest.fn(),
    getArgs: jest.fn(),
    getArgByIndex: jest.fn(),
    getType: () => 'http',
    switchToRpc: jest.fn(),
    switchToWs: jest.fn(),
  } as unknown as ExecutionContext;
}

describe('FirebaseAuthGuard', () => {
  let guard: FirebaseAuthGuard;
  let verifier: jest.Mocked<Pick<TokenVerifier, 'verifyIdToken'>>;

  beforeEach(() => {
    verifier = { verifyIdToken: jest.fn() };
    guard = new FirebaseAuthGuard(verifier);
  });

  it('rejects when Authorization is missing', async () => {
    await expect(guard.canActivate(createHttpContext({ headers: {} }))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects when Authorization is not Bearer', async () => {
    await expect(
      guard.canActivate(createHttpContext({ headers: { authorization: 'Basic x' } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects when Bearer token is empty', async () => {
    await expect(
      guard.canActivate(createHttpContext({ headers: { authorization: 'Bearer ' } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects when verifyIdToken fails', async () => {
    verifier.verifyIdToken.mockRejectedValue(new Error('bad'));
    await expect(
      guard.canActivate(createHttpContext({ headers: { authorization: 'Bearer tok' } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('sets req.user and returns true when token is valid', async () => {
    verifier.verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'a@b.com' });
    const req: Partial<RequestWithUser> = { headers: { authorization: 'Bearer valid' } };
    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect(req.user).toEqual({ uid: 'u1', email: 'a@b.com' });
    expect(verifier.verifyIdToken).toHaveBeenCalledWith('valid');
  });
});
