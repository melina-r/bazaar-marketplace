jest.mock('./firebase/firebase-admin', () => {
  const revokeRefreshTokens = jest.fn();
  return {
    getFirebaseAuth: () => ({ revokeRefreshTokens }),
    __mock: { revokeRefreshTokens },
  };
});

import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RequestWithUser } from './request-with-user';
import { RolesGuard } from './roles.guard';
import type { Role } from './roles';

const firebaseAdminMock = jest.requireMock('./firebase/firebase-admin') as {
  __mock: { revokeRefreshTokens: jest.Mock };
};

function createHttpContext(req: Partial<RequestWithUser>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req as RequestWithUser }),
    getClass: jest.fn(),
    getHandler: jest.fn(),
    getArgs: jest.fn(),
    getArgByIndex: jest.fn(),
    getType: () => 'http',
    switchToRpc: jest.fn(),
    switchToWs: jest.fn(),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  function withRequiredRoles(roles: Role[] | undefined) {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  }

  it('allows when no roles metadata is set', async () => {
    withRequiredRoles(undefined);
    const ctx = createHttpContext({ user: { uid: 'u1' } });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(firebaseAdminMock.__mock.revokeRefreshTokens).not.toHaveBeenCalled();
  });

  it('allows when user role matches one of the required roles', async () => {
    withRequiredRoles(['admin', 'superadmin']);
    const ctx = createHttpContext({ user: { uid: 'u1', role: 'admin' } });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(firebaseAdminMock.__mock.revokeRefreshTokens).not.toHaveBeenCalled();
  });

  it('throws Forbidden and revokes refresh tokens when role does not match', async () => {
    withRequiredRoles(['admin']);
    const ctx = createHttpContext({ user: { uid: 'u1', role: 'customer' } });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('u1');
  });

  it('throws Forbidden and revokes when user has no role at all', async () => {
    withRequiredRoles(['admin']);
    const ctx = createHttpContext({ user: { uid: 'u2' } });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('u2');
  });

  it('throws Forbidden when there is no user in the request', async () => {
    withRequiredRoles(['admin']);
    const ctx = createHttpContext({});
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    expect(firebaseAdminMock.__mock.revokeRefreshTokens).not.toHaveBeenCalled();
  });

  it('still throws Forbidden if revoking refresh tokens fails', async () => {
    withRequiredRoles(['admin']);
    firebaseAdminMock.__mock.revokeRefreshTokens.mockRejectedValueOnce(new Error('boom'));
    const ctx = createHttpContext({ user: { uid: 'u3', role: 'customer' } });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });
});
