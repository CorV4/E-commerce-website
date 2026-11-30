<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { ItemOut } from '#lib/api/types.gen.js';
	import ItemList from '#lib/components/ItemList.svelte';
	import { session } from '#lib/session.svelte.js';

	// The /api proxy only exists in the browser, so load items there.
	let items = $state<ItemOut[] | null>(null);
	let error = $state('');
	let addingId = $state<number | null>(null);
	let addedId = $state<number | null>(null);
	let cartError = $state('');

	onMount(async () => {
		try {
			const response = await fetch('/api/items');
			if (!response.ok) throw new Error();
			items = (await response.json()) as ItemOut[];
		} catch {
			error = 'Could not load items.';
		}
	});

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
	{#if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if items}
		{#if cartError}
			<p class="text-destructive" role="alert">{cartError}</p>
		{/if}
		<ItemList {items} {addingId} {addedId} onAddToCart={addToCart} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
