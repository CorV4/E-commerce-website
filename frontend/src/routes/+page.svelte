<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { ItemOut, ReviewOut } from '#lib/api/types.gen.js';
	import ItemList, { type Rating } from '#lib/components/ItemList.svelte';
	import { session } from '#lib/session.svelte.js';

	// The /api proxy only exists in the browser, so load items there.
	let items = $state<ItemOut[] | null>(null);
	let error = $state('');
	let addingId = $state<number | null>(null);
	let addedId = $state<number | null>(null);
	let cartError = $state('');
	let ratings = $state<Record<number, Rating>>({});

	let mounted = $state(false);

	// The shop is for logged-in users only. Also catches logging out while on this page.
	// Checked in the browser because the session lives in localStorage.
	$effect(() => {
		if (mounted && !session.user) goto('/login', { replaceState: true });
	});

	onMount(async () => {
		mounted = true;
		if (!session.user) return;
		try {
			const response = await fetch('/api/items');
			if (!response.ok) throw new Error();
			items = (await response.json()) as ItemOut[];
			loadRatings(items);
		} catch {
			error = 'Could not load items.';
		}
	});

	// There is no ratings field on items yet, so average each item's reviews here.
	// One request per item; an item whose reviews fail to load just shows no rating.
	function loadRatings(list: ItemOut[]) {
		for (const item of list) {
			fetch(`/api/items/${item.item_id}/reviews`)
				.then(async (response) => {
					if (!response.ok) return;
					const reviews = (await response.json()) as ReviewOut[];
					const total = reviews.reduce((sum, r) => sum + r.stars, 0);
					ratings[item.item_id] = {
						average: reviews.length ? total / reviews.length : 0,
						count: reviews.length
					};
				})
				.catch(() => {});
		}
	}

	async function addToCart(itemId: number) {
		if (!session.user) {
			goto('/login');
			return;
		}
		addingId = itemId;
		addedId = null;
		cartError = '';
		try {
			const response = await fetch(`/api/users/${session.user.user_id}/cart`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ item_id: itemId, quantity: 1 })
			});
			if (!response.ok) throw new Error();
			addedId = itemId;
		} catch {
			cartError = 'Could not add to cart.';
		} finally {
			addingId = null;
		}
	}
</script>

<svelte:head>
	<title>Shop</title>
</svelte:head>

<main class="mx-auto flex max-w-7xl flex-col gap-6 p-4">
	{#if !mounted || !session.user}
		<p class="text-muted-foreground">Loading…</p>
	{:else if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if items}
		{#if cartError}
			<p class="text-destructive" role="alert">{cartError}</p>
		{/if}
		<ItemList {items} {addingId} {addedId} {ratings} onAddToCart={addToCart} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
