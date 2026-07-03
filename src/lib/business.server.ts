/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Single source of truth for "the user's active business" lookups.
 *
 * Before this helper, the same query was duplicated in ~15 server functions:
 *   businesses.select(...).eq("user_id", userId)
 *     .order("created_at", { ascending: false }).limit(1).maybeSingle()
 *
 * Behaviour is preserved exactly. Callers that previously returned early
 * on null keep using `loadActiveBusiness`; callers that previously threw
 * "No business found" switch to `requireActiveBusiness` (same message).
 */

export class NoActiveBusinessError extends Error {
  status = 404 as const;
  constructor(message = "No business found") {
    super(message);
    this.name = "NoActiveBusinessError";
  }
}

type LoadOptions = {
  /** Columns to select. Defaults to "*". Pass "id" for cheap ID-only lookups. */
  columns?: string;
};

/**
 * Returns the user's most recently created business, or `null`.
 * Does not throw on missing rows — use `requireActiveBusiness` for that.
 */
export async function loadActiveBusiness(
  supabase: any,
  userId: string,
  options: LoadOptions = {},
): Promise<any | null> {
  const columns = options.columns ?? "*";
  const { data, error } = await supabase
    .from("businesses")
    .select(columns)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? null;
}

/**
 * Convenience: returns just `{ id }` for cheap lookups that don't need
 * the full business row.
 */
export async function loadActiveBusinessId(
  supabase: any,
  userId: string,
): Promise<{ id: string } | null> {
  return loadActiveBusiness(supabase, userId, { columns: "id" }) as Promise<
    { id: string } | null
  >;
}

/**
 * Like `loadActiveBusiness` but throws `NoActiveBusinessError` when no
 * business is found. Use in handlers whose previous behaviour was
 * `throw new Error("No business found")`.
 */
export async function requireActiveBusiness(
  supabase: any,
  userId: string,
  options: LoadOptions = {},
): Promise<any> {
  const business = await loadActiveBusiness(supabase, userId, options);
  if (!business) throw new NoActiveBusinessError();
  return business;
}