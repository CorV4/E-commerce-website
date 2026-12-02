<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { ItemOut, ReviewOut } from '#lib/api/types.gen.js';
	import ItemList, { type Rating } from '#lib/components/ItemList.svelte';
	import SellerItems from '#lib/components/SellerItems.svelte';
	import { ensureSeller, session } from '#lib/session.svelte.js';

	// The /api proxy only exists in the browser, so load items there.
	let items = $state<ItemOut[] | null>(null);
	let error = $state('');
	let addingId = $state<number | null>(null);
	let addedId = $state<number | null>(null);
	let cartError = $state('');
	let ratings = $state<Record<number, Rating>>({});
	let listingId = $state<number | null>(null);
	let listingError = $state('');

	let mounted = $state(false);

	// The shop is for logged-in users only. Also catches logging out while on this page.
	// Checked in the browser because the session lives in localStorage.
	$effect(() => {
		if (mounted && !session.user) goto('/login', { replaceState: true });
	});

	// Set by the SearchBox in the header.
	const search = $derived(page.url.searchParams.get('search') ?? '');

	onMount(() => (mounted = true));

	// Reloads when the search changes.
	$effect(() => {
		const query = search;
		if (mounted && session.user) untrack(() => load(query));
	});

	async function load(query: string) {
		error = '';
		try {
			// Sellers see the items they sell; shoppers see everything for sale.
			await ensureSeller();
			const seller = session.seller;
			const url = seller
				? `/api/sellers/${seller.seller_id}/items`
				: `/api/items?search=${encodeURIComponent(query)}`;
			const response = await fetch(url);
			if (!response.ok) throw new Error();
			const loaded = (await response.json()) as ItemOut[];
			// Drop results from an older search that finished late.
			if (query !== search) return;
			items = loaded;
			if (!seller) loadRatings(loaded);
		} catch {
			error = 'Could not load items.';
		}
	}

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

	// Put a new or edited item into the list without reloading it.
	function saveItem(saved: ItemOut) {
		if (!items) return;
		const index = items.findIndex((i) => i.item_id === saved.item_id);
		if (index === -1) items.push(saved);
		else items[index] = saved;
	}

	// DELETE unlists (and empties it from carts); PATCH is the only way to relist.
	async function toggleListed(item: ItemOut) {
		listingId = item.item_id;
		listingError = '';
		try {
			const response = item.is_listed
				? await fetch(`/api/items/${item.item_id}`, { method: 'DELETE' })
				: await fetch(`/api/items/${item.item_id}`, {
						method: 'PATCH',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ is_listed: true })
					});
			if (!response.ok) throw new Error();
			saveItem({ ...item, is_listed: !item.is_listed });
		} catch {
			listingError = item.is_listed ? 'Could not unlist item.' : 'Could not relist item.';
		} finally {
			listingId = null;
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
	{:else if items && session.seller}
		{#if listingError}
			<p class="text-destructive" role="alert">{listingError}</p>
		{/if}
		<SellerItems
			seller={session.seller}
			{items}
			onItemSaved={saveItem}
			busyId={listingId}
			onToggleListed={toggleListed}
		/>
	{:else if items}
		{#if search}
			<p class="text-muted-foreground">Results for “{search}”</p>
		{/if}
		{#if cartError}
			<p class="text-destructive" role="alert">{cartError}</p>
		{/if}
		<ItemList {items} {addingId} {addedId} {ratings} onAddToCart={addToCart} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
