/**
 * "Email me news" — whether an account wants news from Xandland by email.
 *
 * One row per account in `xandland.news_wanted`, in the shared Supabase
 * project, shared by every Xandland site: ticking it here and unticking it at
 * XLWrite or XLCoverage is one answer. No row means no. The box starts empty
 * everywhere and is only ever ticked by the person. Row-level security lets an
 * account see and change only its own row.
 *
 * XLShorts has no sign-up form of its own (joining happens at
 * auth.xandland.com), so it asks on the Account tab, which is also where it is
 * turned off. `signUp` in AuthContext also honours it, should a form ever
 * call it.
 */
import { supabase } from './supabase';

/** What this site writes in `source`, so we know where somebody said yes. */
export const NEWS_SOURCE = 'xlshorts';

/**
 * The typed client only knows the `public` schema, so this one table is
 * reached through a narrow shape of its own.
 */
interface NewsTable {
  upsert(
    row: { user_id: string; wants: boolean; source: string; changed_at: string },
    options: { onConflict: string },
  ): PromiseLike<{ error: { message: string } | null }>;
  select(columns: 'wants'): {
    eq(column: 'user_id', value: string): {
      maybeSingle(): PromiseLike<{ data: { wants: boolean } | null; error: unknown }>;
    };
  };
}

function newsTable(): NewsTable {
  const client = supabase as unknown as { schema(name: string): { from(table: string): NewsTable } };
  return client.schema('xandland').from('news_wanted');
}

/** Say yes or no for the signed-in account. Never throws; returns whether it was kept. */
export async function setNewsWanted(userId: string, wants: boolean): Promise<boolean> {
  try {
    const { error } = await newsTable().upsert(
      { user_id: userId, wants, source: NEWS_SOURCE, changed_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
    return !error;
  } catch {
    return false;
  }
}

/** Whether the account has said yes. No row, or any failure, is no. */
export async function newsWanted(userId: string): Promise<boolean> {
  try {
    const { data } = await newsTable().select('wants').eq('user_id', userId).maybeSingle();
    return data?.wants === true;
  } catch {
    return false;
  }
}
