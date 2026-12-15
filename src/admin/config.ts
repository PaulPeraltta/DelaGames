import type { Permission } from '@/auth/roles';

export interface AdminSection {
  id: string;
  title: string;
  description: string;
  requiredPermission: Permission;
  targetPhase: string;
}

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  {
    id: 'juegos',
    title: 'Gestión de juegos',
    description: 'Alta, edición editorial, portadas, destacados y publicación/despublicación.',
    requiredPermission: 'games.manage',
    targetPhase: 'Fase 05',
  },
  {
    id: 'contenidos',
    title: 'Bancos y preguntas',
    description: 'Edición de bancos oficiales, borradores y versionado sin desplegar código.',
    requiredPermission: 'content.edit',
    targetPhase: 'Fase 05',
  },
  {
    id: 'moderacion',
    title: 'Moderación y feedback',
    description: 'Revisión humana de contribuciones comunitarias, reportes y sugerencias.',
    requiredPermission: 'content.moderate',
    targetPhase: 'Fase 05 / 07',
  },
  {
    id: 'roles',
    title: 'Roles y permisos',
    description: 'Asignación y revocación de permisos administrativos con auditoría.',
    requiredPermission: 'roles.manage',
    targetPhase: 'Fase 05',
  },
  {
    id: 'identidad',
    title: 'Apariencia e identidad Del.A',
    description: 'Logo, banners, avisos institucionales y modo mantenimiento.',
    requiredPermission: 'branding.manage',
    targetPhase: 'Fase 05',
  },
  {
    id: 'auditoria',
    title: 'Auditoría y seguridad',
    description: 'Registro de acciones administrativas, salas activas y estado de cuotas.',
    requiredPermission: 'audit.read',
    targetPhase: 'Fase 05 / 10',
  },
];
