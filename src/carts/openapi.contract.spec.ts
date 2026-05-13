import contract from './carts-service-openapi.json';
import { BAZAAR_CARTS_UPSTREAM } from './carts.openapi';

type Contract = {
  paths: Record<string, Record<string, unknown> | undefined>;
};

function hasOperation(c: Contract, path: string, method: string): boolean {
  const p = c.paths[path];
  if (!p) return false;
  return Object.prototype.hasOwnProperty.call(p, method) === true;
}

describe('bazaar-carts OpenAPI contract', () => {
  it('includes the paths/methods the gateway uses toward the upstream', () => {
    const c = contract as unknown as Contract;

    for (const op of Object.values(BAZAAR_CARTS_UPSTREAM)) {
      expect(hasOperation(c, op.path, op.method)).toBe(true);
    }
  });
});
