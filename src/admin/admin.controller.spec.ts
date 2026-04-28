jest.mock('../auth/firebase/firebase-admin', () => {
  const getUser = jest.fn();
  const setCustomUserClaims = jest.fn();
  return {
    getFirebaseAuth: () => ({ getUser, setCustomUserClaims }),
    __mock: { getUser, setCustomUserClaims },
  };
});

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminController } from './admin.controller';

const firebaseAdminMock = jest.requireMock('../auth/firebase/firebase-admin') as {
  __mock: { getUser: jest.Mock; setCustomUserClaims: jest.Mock };
};

describe('AdminController.createAdminUser', () => {
  let controller: AdminController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AdminController();
  });

  it('sets the admin role claim on an existing Firebase user', async () => {
    firebaseAdminMock.__mock.getUser.mockResolvedValueOnce({ uid: 'existing-uid' });

    const result = await controller.createAdminUser({ uid: 'existing-uid' });

    expect(firebaseAdminMock.__mock.getUser).toHaveBeenCalledWith('existing-uid');
    expect(firebaseAdminMock.__mock.setCustomUserClaims).toHaveBeenCalledWith('existing-uid', {
      role: 'admin',
    });
    expect(result).toEqual({ uid: 'existing-uid' });
  });

  it('throws BadRequest when uid is missing', async () => {
    await expect(controller.createAdminUser({ uid: '' })).rejects.toThrow(BadRequestException);
    expect(firebaseAdminMock.__mock.getUser).not.toHaveBeenCalled();
    expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
  });

  it('throws NotFound when Firebase user does not exist', async () => {
    firebaseAdminMock.__mock.getUser.mockRejectedValueOnce(
      Object.assign(new Error('not found'), { code: 'auth/user-not-found' }),
    );
    await expect(controller.createAdminUser({ uid: 'missing-uid' })).rejects.toThrow(
      NotFoundException,
    );
    expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
  });

  it('rethrows unknown Firebase errors as-is', async () => {
    firebaseAdminMock.__mock.getUser.mockRejectedValueOnce(new Error('network down'));
    await expect(controller.createAdminUser({ uid: 'any-uid' })).rejects.toThrow('network down');
  });
});

describe('AdminController.checkSession', () => {
  // El gateado por @Roles(ADMIN, SUPERADMIN) lo cubre RolesGuard (test en
  // src/auth/roles.guard.spec.ts). El handler no tiene lógica propia: si llega
  // hasta acá, devuelve 204 sin body.
  it('returns nothing (204 enforced by @HttpCode in the controller)', () => {
    const controller = new AdminController();
    expect(controller.checkSession()).toBeUndefined();
  });
});
