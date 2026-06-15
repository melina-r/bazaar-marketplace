import { NotificationsClient } from './notifications.client';

describe('NotificationsClient', () => {
  const upstream = {
    post: jest.fn(),
    delete: jest.fn(),
    buildPath: jest.fn((template: string, params: Record<string, string>) =>
      template.replace('{push_token}', params.push_token),
    ),
  };

  const factory = { forUpstream: jest.fn(() => upstream) } as never;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerDevice', () => {
    it('posts to /devices with X-Profile-ID header', async () => {
      upstream.post.mockResolvedValue(undefined);
      const client = new NotificationsClient(factory);

      await client.registerDevice(42, { pushToken: 'token-abc' });

      expect(upstream.post).toHaveBeenCalledWith(
        '/devices',
        { pushToken: 'token-abc' },
        { 'X-Profile-ID': '42' },
      );
    });

    it('propagates upstream errors', async () => {
      upstream.post.mockRejectedValue(new Error('upstream down'));
      const client = new NotificationsClient(factory);

      await expect(client.registerDevice(1, { pushToken: 'tok' })).rejects.toThrow('upstream down');
    });
  });

  describe('unregisterDevice', () => {
    it('deletes /devices/{push_token} with X-Profile-ID header', async () => {
      upstream.delete.mockResolvedValue(undefined);
      const client = new NotificationsClient(factory);

      await client.unregisterDevice(7, 'token-xyz');

      expect(upstream.buildPath).toHaveBeenCalledWith('/devices/{push_token}', {
        push_token: 'token-xyz',
      });
      expect(upstream.delete).toHaveBeenCalledWith('/devices/token-xyz', {
        'X-Profile-ID': '7',
      });
    });

    it('propagates upstream errors', async () => {
      upstream.delete.mockRejectedValue(new Error('upstream down'));
      const client = new NotificationsClient(factory);

      await expect(client.unregisterDevice(1, 'tok')).rejects.toThrow('upstream down');
    });
  });
});
