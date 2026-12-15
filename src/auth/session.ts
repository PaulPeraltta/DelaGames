import { getSupabaseServerClient } from '@/services/supabase/server';
import { isSupabaseConfigured } from '@/services/supabase/config';
import type { AppRole } from './roles';
import { DEFAULT_AVATAR_KEY } from './avatars';
import type { PreferredTheme, UserProfileData } from './profile-validation';

export interface ServerSession {
  supabaseReady: boolean;
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  roles: AppRole[];
  profile: UserProfileData | null;
}

export async function getServerSession(): Promise<ServerSession> {
  if (!isSupabaseConfigured()) {
    return {
      supabaseReady: false,
      authenticated: false,
      userId: null,
      email: null,
      roles: ['jugador'],
      profile: null,
    };
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return {
      supabaseReady: false,
      authenticated: false,
      userId: null,
      email: null,
      roles: ['jugador'],
      profile: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabaseReady: true,
      authenticated: false,
      userId: null,
      email: null,
      roles: ['jugador'],
      profile: null,
    };
  }

  const [{ data: roleRows }, { data: profileRow }] = await Promise.all([
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null),
    supabase
      .from('profiles')
      .select(
        'nickname, avatar_key, congregation_public, country, region, ranking_opt_in, preferred_theme, reduced_motion, congregations(name)',
      )
      .eq('id', user.id)
      .maybeSingle(),
  ]);

  const roles: AppRole[] = ['jugador'];
  if (Array.isArray(roleRows)) {
    for (const row of roleRows) {
      if (row && typeof row.role === 'string' && !roles.includes(row.role as AppRole)) {
        roles.push(row.role as AppRole);
      }
    }
  }

  let profile: UserProfileData | null = null;
  if (profileRow) {
    const congRel = profileRow.congregations as { name?: string } | Array<{ name?: string }> | null;
    const congName = Array.isArray(congRel) ? congRel[0]?.name ?? '' : congRel?.name ?? '';
    const theme = profileRow.preferred_theme;
    const preferredTheme: PreferredTheme =
      theme === 'light' || theme === 'dark' || theme === 'system' ? theme : 'system';

    profile = {
      nickname: profileRow.nickname,
      avatarKey: profileRow.avatar_key ?? DEFAULT_AVATAR_KEY,
      congregationName: congName,
      congregationPublic: Boolean(profileRow.congregation_public),
      country: profileRow.country ?? '',
      region: profileRow.region ?? '',
      rankingOptIn: Boolean(profileRow.ranking_opt_in),
      preferredTheme,
      reducedMotion: Boolean(profileRow.reduced_motion),
    };
  }

  return {
    supabaseReady: true,
    authenticated: true,
    userId: user.id,
    email: user.email ?? null,
    roles,
    profile,
  };
}
