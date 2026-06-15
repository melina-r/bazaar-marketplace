jest.mock('../auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({ getUser: jest.fn(), setCustomUserClaims: jest.fn() }),
}));

import { HttpException } from '@nestjs/common';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import type { NotificationsClient } from './notifications.client';
import { DevicesController } from './devices.controller';
import type { RegisterDeviceTokenRequestDto } from './dto';

describe('DevicesController', () => {
  let controller: DevicesController;
  let notifications: jest.Mocked<Pick<NotificationsClient, 'registerDevice' | 'unregisterDevice'>>;

  const req = { profileId: 42 } as unknown as RequestWithProfile;

  beforeEach(() => {
    notifications = { registerDevice: jest.fn(), unregisterDevice: jest.fn() };
    controller = new DevicesController(notifications as unknown as NotificationsClient);
  });

  describe('registerDevice', () => {
    const body: RegisterDeviceTokenRequestDto = { pushToken: 'token-abc' };

    it('delegates to NotificationsClient with profileId and body', async () => {
      notifications.registerDevice.mockResolvedValue(undefined);
      await controller.registerDevice(req, body);
      expect(notifications.registerDevice).toHaveBeenCalledWith(42, body);
    });

    it('propagates errors from the notifications service', async () => {
      const err = new HttpException('Service Unavailable', 503);
      notifications.registerDevice.mockRejectedValue(err);
      await expect(controller.registerDevice(req, body)).rejects.toBe(err);
    });
  });

  describe('unregisterDevice', () => {
    const pushToken = 'token-xyz';

    it('delegates to NotificationsClient with profileId and push token', async () => {
      notifications.unregisterDevice.mockResolvedValue(undefined);
      await controller.unregisterDevice(req, pushToken);
      expect(notifications.unregisterDevice).toHaveBeenCalledWith(42, pushToken);
    });

    it('propagates errors from the notifications service', async () => {
      const err = new HttpException('Not Found', 404);
      notifications.unregisterDevice.mockRejectedValue(err);
      await expect(controller.unregisterDevice(req, pushToken)).rejects.toBe(err);
    });
  });
});
