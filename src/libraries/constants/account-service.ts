/**
 * The Supabase project that holds the accounts. Both values are meant to be public: what somebody can
 * reach with them is decided by the rules in `supabase/migrations`. Never put the secret key here.
 */
export const ACCOUNT_SERVICE = {
  address: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  publicKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
};

/** Whether people can have an account at all. Without a project the site works as it did before. */
export const hasAccounts = ACCOUNT_SERVICE.address !== '' && ACCOUNT_SERVICE.publicKey !== '';

/** Where people can write about their privacy. Shown on the About page. */
export const CONTACT_ADDRESS = process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? '';

/** Younger people need the permission of a parent for an account, which the site cannot ask for. */
export const LOWEST_AGE = 16;

export const SHORTEST_PASSWORD = 10;

/** The service sends the next email to an address after this time. */
export const SECONDS_BETWEEN_EMAILS = 60;

/** The service cannot read more than this. */
export const LONGEST_PASSWORD = 72;
