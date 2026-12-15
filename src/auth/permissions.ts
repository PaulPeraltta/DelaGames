import { AppRole, Permission, ROLE_PERMISSIONS } from './roles';

export interface AuthActor {
  userId: string | null;
  guestSessionId?: string | null;
  roles: readonly AppRole[];
}

export interface RoomOwnership {
  hostUserId: string | null;
  hostGuestSessionId?: string | null;
}

export class AuthorizationError extends Error {
  readonly statusCode = 403;
  readonly permission: Permission;

  constructor(permission: Permission, message?: string) {
    super(message ?? `Permiso denegado: se requiere '${permission}'.`);
    this.name = 'AuthorizationError';
    this.permission = permission;
  }
}

export function getPermissionsForRoles(roles: readonly AppRole[]): Set<Permission> {
  const granted = new Set<Permission>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role]) {
      granted.add(permission);
    }
  }
  return granted;
}

export function hasPermission(roles: readonly AppRole[], permission: Permission): boolean {
  return getPermissionsForRoles(roles).has(permission);
}

export function canAccessAdminPanel(roles: readonly AppRole[]): boolean {
  return hasPermission(roles, 'admin.panel.access');
}

export function assertPermission(roles: readonly AppRole[], permission: Permission): void {
  if (!hasPermission(roles, permission)) {
    throw new AuthorizationError(permission);
  }
}

/**
 * Un anfitrión (incluso invitado) solo controla su propia sala.
 * Crear una sala nunca otorga permisos administrativos.
 */
export function canControlRoom(actor: AuthActor, room: RoomOwnership): boolean {
  if (hasPermission(actor.roles, 'rooms.close_any')) {
    return true;
  }
  if (actor.userId && room.hostUserId && actor.userId === room.hostUserId) {
    return true;
  }
  if (
    actor.guestSessionId &&
    room.hostGuestSessionId &&
    actor.guestSessionId === room.hostGuestSessionId
  ) {
    return true;
  }
  return false;
}
