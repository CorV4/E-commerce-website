import { browser } from '$app/env';
import type { SellerOut, UserOut } from '#lib/api/types.gen.js';

// Logged-in user, kept in localStorage so it survives refreshes.
// Not real auth: the backend does not check who is calling.
const STORAGE_KEY = 'user';
// The user's store, or null for shoppers. Missing (undefined) means not looked up yet,
// e.g. a session saved before sellers were tracked.
const SELLER_KEY = 'seller';

function read<T>(key: string): T | undefined {
	if (!browser) return undefined;
	try {
		const saved = localStorage.getItem(key);
		return saved === null ? undefined : (JSON.parse(saved) as T);
	} catch {
		return undefined;
	}
}

export const session = $state<{ user: UserOut | null; seller: SellerOut | null | undefined }>({
	user: read<UserOut>(STORAGE_KEY) ?? null,
	seller: read<SellerOut | null>(SELLER_KEY)
});

// No endpoint maps a user to their store, so search the seller list (first 200 sellers).
async function findSeller(userId: number): Promise<SellerOut | null> {
	const response = await fetch('/api/sellers?limit=200');
	if (!response.ok) throw new Error('Could not load sellers.');
	const sellers = (await response.json()) as SellerOut[];
	return sellers.find((s) => s.user_id === userId) ?? null;
}

export function saveSeller(seller: SellerOut | null) {
	session.seller = seller;
	localStorage.setItem(SELLER_KEY, JSON.stringify(seller));
}

/** Keep the session in step after the user edits their info. */
export function saveUser(user: UserOut) {
	session.user = user;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

/** Pass seller when it is already known (e.g. null for a brand-new account) to skip the lookup. */
export async function logIn(user: UserOut, seller?: SellerOut | null) {
	const found = seller !== undefined ? seller : await findSeller(user.user_id);
	saveUser(user);
	saveSeller(found);
}

/** Look up the store for a session saved without one. Safe to call repeatedly. */
export async function ensureSeller() {
	if (!session.user || session.seller !== undefined) return;
	saveSeller(await findSeller(session.user.user_id));
}

export function logOut() {
	session.user = null;
	session.seller = undefined;
	localStorage.removeItem(STORAGE_KEY);
	localStorage.removeItem(SELLER_KEY);
}
