import { describe, expect, it } from 'vitest';
import {
  AuthorizationError,
  assertPermission,
  canAccessAdminPanel,
  canControlRoom,
  hasPermission,
} from '@/auth/permissions';

describe('Modelo de autorización RBAC (§2.3 y §8.6)', () => {
  it('impide que un anfitrión o jugador acceda al panel administrativo', () => {
    expect(canAccessAdminPanel(['jugador'])).toBe(false);
    expect(canAccessAdminPanel(['anfitrion'])).toBe(false);
    expect(canAccessAdminPanel(['organizador_oficial'])).toBe(false);
  });

  it('permite solo al superadministrador gestionar roles', () => {
    expect(hasPermission(['superadministrador'], 'roles.manage')).toBe(true);
    expect(hasPermission(['administrador'], 'roles.manage')).toBe(false);
    expect(() => assertPermission(['editor'], 'games.publish')).toThrow(AuthorizationError);
  });

  it('restringe al editor a editar contenido sin publicar ni moderar', () => {
    expect(hasPermission(['editor'], 'content.edit')).toBe(true);
    expect(hasPermission(['editor'], 'games.publish')).toBe(false);
    expect(hasPermission(['editor'], 'content.approve_public')).toBe(false);
  });

  it('limita el control de sala del anfitrión exclusivamente a su propia sala', () => {
    expect(
      canControlRoom(
        { userId: 'u-1', roles: ['anfitrion'] },
        { hostUserId: 'u-1' },
      ),
    ).toBe(true);

    expect(
      canControlRoom(
        { userId: 'u-2', roles: ['anfitrion'] },
        { hostUserId: 'u-1' },
      ),
    ).toBe(false);

    expect(
      canControlRoom(
        { userId: null, guestSessionId: 'guest-abc', roles: ['anfitrion'] },
        { hostUserId: null, hostGuestSessionId: 'guest-abc' },
      ),
    ).toBe(true);

    expect(
      canControlRoom(
        { userId: 'mod-1', roles: ['moderador'] },
        { hostUserId: 'u-1' },
      ),
    ).toBe(true);
  });
});
