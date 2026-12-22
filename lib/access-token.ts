import config from '@/lib/config';

/**
 * Swaps the stored refresh token for a new access token and stores it. Browser only.
 * Returns null when there is no refresh token or the backend refuses it (the caller then asks
 * the user to sign in again).
 */
export async function refreshAccessToken(): Promise<string | null> {
  const refresh = localStorage.getItem('refresh_token');
  if (!refresh) {
    return null;
  }
  const response = await fetch(config.getApiUrl('token/refresh/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!response.ok) {
    return null;
  }
  const { access } = await response.json();
  localStorage.setItem('token', access);
  return access;
}
