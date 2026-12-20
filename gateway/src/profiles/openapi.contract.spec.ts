import contract from './profile-service-openapi.json';
import { BAZAAR_PROFILES_UPSTREAM } from './profiles.openapi';

type Contract = {
  paths: Record<string, Record<string, unknown> | undefined>;
};

function hasOperation(c: Contract, path: string, method: string): boolean {
  const p = c.paths[path];
  if (!p) return false;
  return Object.prototype.hasOwnProperty.call(p, method) === true;
}

describe('bazaar-profiles OpenAPI contract', () => {
  it('incluye los paths/métodos que usa el gateway hacia el upstream', () => {
    const c = contract as unknown as Contract;

    for (const op of Object.values(BAZAAR_PROFILES_UPSTREAM)) {
      expect(hasOperation(c, op.path, op.method)).toBe(true);
    }
  });
});
