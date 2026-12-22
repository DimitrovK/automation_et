import config from '@/lib/config';

/**
 * Server side: whether `accessToken` belongs to a signed-in staff member or superuser, as the
 * backend says (`GET auth/user/`). A server action must ask this itself: the browser's login
 * check (`useAuth`) is not a check on whoever calls the action (App#3118).
 * Any doubt (no token, a refusal, a network error, an unexpected body) is a no.
 */
export async function isStaffToken(accessToken: string | null | undefined): Promise<boolean> {
  if (!accessToken) {
    return false;
  }
  try {
    const response = await fetch(config.getApiUrl('auth/user/'), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
    if (!response.ok) {
      if (response.status !== 401) {
        // A 401 is an ordinary refusal; anything else (e.g. an edge challenge on the server's
        // request) would otherwise look the same as "not staff", so leave a trace.
        console.warn(`[staff-token] auth/user/ answered ${response.status}`);
      }
      return false;
    }
    const user = await response.json();
    return user?.is_staff === true || user?.is_superuser === true;
  } catch (error) {
    console.warn('[staff-token] auth/user/ failed', error);
    return false;
  }
}
