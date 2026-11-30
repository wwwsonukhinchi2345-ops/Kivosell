export interface SupabaseStatusResponse {
  configured: boolean;
  host: string | null;
}

export interface SupabaseVerifyResponse {
  ok: boolean;
  configured: boolean;
  connected: boolean;
  host: string | null;
  message: string;
}

export async function fetchSupabaseStatus(): Promise<SupabaseStatusResponse> {
  const res = await fetch('/api/supabase/status');
  if (!res.ok) {
    return { configured: false, host: null };
  }
  return (await res.json()) as SupabaseStatusResponse;
}

export async function verifySupabaseConnectionViaServer(): Promise<SupabaseVerifyResponse> {
  const res = await fetch('/api/supabase/verify');
  const data = (await res.json().catch(() => null)) as
    | SupabaseVerifyResponse
    | null;
  if (!data) {
    return {
      ok: false,
      configured: false,
      connected: false,
      host: null,
      message: 'Unable to reach verification endpoint.',
    };
  }
  return data;
}
