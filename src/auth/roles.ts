export type AppRole =
  | 'superadministrador'
  | 'administrador'
  | 'editor'
  | 'disenador'
  | 'moderador'
  | 'evaluador'
  | 'organizador_oficial'
  | 'anfitrion'
  | 'jugador';

export type Permission =
  | 'admin.panel.access'
  | 'roles.manage'
  | 'games.manage'
  | 'games.publish'
  | 'content.edit'
  | 'content.moderate'
  | 'content.approve_public'
  | 'branding.manage'
  | 'drafts.evaluate'
  | 'official_events.organize'
  | 'rooms.create'
  | 'rooms.control_own'
  | 'rooms.close_any'
  | 'feedback.review'
  | 'audit.read';

export const ROLE_LABELS: Record<AppRole, string> = {
  superadministrador: 'Superadministrador',
  administrador: 'Administrador autorizado',
  editor: 'Editor de contenido',
  disenador: 'Diseñador',
  moderador: 'Moderador',
  evaluador: 'Evaluador',
  organizador_oficial: 'Organizador oficial',
  anfitrion: 'Anfitrión de sala',
  jugador: 'Jugador',
};

export const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  superadministrador: [
    'admin.panel.access',
    'roles.manage',
    'games.manage',
    'games.publish',
    'content.edit',
    'content.moderate',
    'content.approve_public',
    'branding.manage',
    'drafts.evaluate',
    'official_events.organize',
    'rooms.create',
    'rooms.control_own',
    'rooms.close_any',
    'feedback.review',
    'audit.read',
  ],
  administrador: [
    'admin.panel.access',
    'games.manage',
    'games.publish',
    'content.edit',
    'content.moderate',
    'content.approve_public',
    'branding.manage',
    'drafts.evaluate',
    'rooms.create',
    'rooms.control_own',
    'rooms.close_any',
    'feedback.review',
    'audit.read',
  ],
  editor: [
    'admin.panel.access',
    'content.edit',
    'rooms.create',
    'rooms.control_own',
  ],
  disenador: [
    'admin.panel.access',
    'branding.manage',
    'rooms.create',
    'rooms.control_own',
  ],
  moderador: [
    'admin.panel.access',
    'content.moderate',
    'content.approve_public',
    'rooms.close_any',
    'feedback.review',
    'rooms.create',
    'rooms.control_own',
  ],
  evaluador: [
    'admin.panel.access',
    'drafts.evaluate',
    'rooms.create',
    'rooms.control_own',
  ],
  organizador_oficial: [
    'official_events.organize',
    'rooms.create',
    'rooms.control_own',
  ],
  anfitrion: ['rooms.create', 'rooms.control_own'],
  jugador: ['rooms.create'],
};
