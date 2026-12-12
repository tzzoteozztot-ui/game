/**
 * Account and progress sync for «Тёмный рубеж» (Supabase, chosen by Артур).
 * Sign-in by a 6-digit code from an e-mail, no password. The game works without an account:
 * progress stays in localStorage, the account only copies it between devices.
 * The key below is the public (anon) one: row level security lets a player read and write
 * only their own row in `progress`.
 */

import type { SupabaseClient, User } from '@supabase/supabase-js';
import { Progress, normalizeProgress } from './progress';

const SUPABASE_URL: string = 'https://opxkyqszjirxncjdvwff.supabase.co';
const SUPABASE_ANON_KEY: string = 'sb_publishable_R3N3W1z9e9J7VqlCVhBlEQ_v9qykl4j';

export const cloudEnabled = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';

let clientPromise: Promise<SupabaseClient> | null = null;

// Loaded on demand: the game starts (and works offline) without the library. Also used by duel.ts (Realtime)
export function client(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'dark_frontier_auth' },
      })
    );
  }
  return clientPromise;
}

/** Russian text for the errors a player can meet */
function message(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  if (/rate limit|too many|security purposes/i.test(text)) return 'Слишком часто. Подождите минуту и попробуйте снова.';
  if (/expired|invalid|otp|token/i.test(text)) return 'Код не подошёл или устарел. Запросите новый.';
  if (/email/i.test(text)) return 'Проверьте адрес почты.';
  if (/fetch|network|load failed|failed to|abort|timed? ?out/i.test(text)) {
    // «Нет связи с сервером» — не то же самое, что «нет интернета»: бесплатный проект Supabase
    // ставится на паузу после недели без запросов, и тогда его адрес перестаёт отвечать
    return typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'Нет интернета. Проверьте связь и попробуйте снова.'
      : 'Сервер аккаунта сейчас недоступен (возможно, облачный проект на паузе). Играйте без аккаунта — прогресс сохраняется на этом устройстве.';
  }
  return 'Не получилось. Попробуйте ещё раз.';
}

/** Состояние облака перед входом: проект жив, интернета нет или сервер не отвечает */
export type CloudCheck = 'ok' | 'offline' | 'unavailable';

export async function checkCloud(): Promise<CloudCheck> {
  if (!cloudEnabled) return 'unavailable';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    // Тот же запрос, что и у игры; 5xx (521 у Cloudflare) и обрыв — проект на паузе.
    // Корень `/rest/v1/` не годится: он отвечает 401 ещё до проекта и выглядит как «жив»
    const res = await fetch(`${SUPABASE_URL}/rest/v1/progress?select=user_id&limit=1`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: ctrl.signal,
      cache: 'no-store',
    });
    return res.status < 500 ? 'ok' : 'unavailable';
  } catch {
    return typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'unavailable';
  } finally {
    clearTimeout(timer);
  }
}

export function onUserChange(cb: (user: User | null) => void): () => void {
  if (!cloudEnabled) return () => {};
  let unsub = () => {};
  client().then((c) => {
    const { data } = c.auth.onAuthStateChange((_event, session) => cb(session?.user ?? null));
    unsub = () => data.subscription.unsubscribe();
  });
  return () => unsub();
}

/** Sends the sign-in code; returns an error text or null */
export async function sendCode(email: string): Promise<string | null> {
  try {
    const { error } = await (await client()).auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: window.location.origin + window.location.pathname },
    });
    return error ? message(error) : null;
  } catch (e) {
    return message(e);
  }
}

export async function verifyCode(email: string, code: string): Promise<string | null> {
  try {
    const { error } = await (await client()).auth.verifyOtp({ email, token: code, type: 'email' });
    return error ? message(error) : null;
  } catch (e) {
    return message(e);
  }
}

/** Redirects to Google; the session comes back in the page address, the client picks it up on load */
export async function signInWithGoogle(): Promise<string | null> {
  try {
    const { error } = await (await client()).auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    return error ? message(error) : null;
  } catch (e) {
    return message(e);
  }
}

export async function signOut() {
  try {
    await (await client()).auth.signOut();
  } catch {
    // offline: the session is cleared locally anyway
  }
}

// One row per player holds progress at the top level and the campaign under `world`; writes are queued
// one after another and keep the keys they do not own
let queue: Promise<unknown> = Promise.resolve();
const serial = <T,>(job: () => Promise<T>): Promise<T> => {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
};

async function readData(userId: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await (await client()).from('progress').select('data').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data && data.data && typeof data.data === 'object' ? (data.data as Record<string, unknown>) : null;
}

async function writeData(userId: string, data: Record<string, unknown>) {
  const { error } = await (await client()).from('progress').upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function loadCloudProgress(userId: string): Promise<Progress | null> {
  const row = await readData(userId);
  return row ? normalizeProgress(row) : null;
}

export async function saveCloudProgress(userId: string, p: Progress) {
  return serial(async () => writeData(userId, { ...((await readData(userId)) ?? {}), ...p }));
}

/** The campaign (src/campaign/world.ts) copied to the account: state and the time of its last change, ms */
export interface CloudWorld {
  state: unknown;
  at: number;
}

export async function loadCloudWorld(userId: string): Promise<CloudWorld | null> {
  const w = (await readData(userId))?.world as Partial<CloudWorld> | undefined;
  return w && w.state && typeof w.at === 'number' ? { state: w.state, at: w.at } : null;
}

export async function saveCloudWorld(userId: string, w: CloudWorld) {
  return serial(async () => writeData(userId, { ...((await readData(userId)) ?? {}), world: w }));
}
