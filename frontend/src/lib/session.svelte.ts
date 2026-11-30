import { browser } from '$app/env';
import type { UserOut } from '#lib/api/types.gen.js';

// Logged-in user, kept in localStorage so it survives refreshes.
// Not real auth: the backend does not check who is calling.
const STORAGE_KEY = 'user';

function load(): UserOut | null {
	if (!browser) return null;
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved ? (JSON.parse(saved) as UserOut) : null;
	} catch {
		return null;
	}
}

export const session = $state<{ user: UserOut | null }>({ user: load() });

export function logIn(user: UserOut) {
	session.user = user;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function logOut() {
	session.user = null;
	localStorage.removeItem(STORAGE_KEY);
}
