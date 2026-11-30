<script lang="ts">
	import { goto } from '$app/navigation';
	import type { ItemOut } from '#lib/api/types.gen.js';
	import Item from '#lib/components/Item.svelte';
	import RatingsForm from '#lib/components/RatingsForm.svelte';
	import { session } from '#lib/session.svelte.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	let item = $state<ItemOut | null>(null);
	let error = $state('');
	let busy = $state(false);
	let cartMessage = $state('');
	let cartError = $state('');
	let reviewed = $state(false);

	// Load in the browser (the /api proxy only exists there). Re-runs if the id in the URL changes.
	$effect(() => {
		const id = params.item_id;
		item = null;
		error = '';
		cartMessage = '';
		cartError = '';
		reviewed = false;
		fetch(`/api/items/${encodeURIComponent(id)}`)
			.then(async (response) => {
				if (response.status === 404 || response.status === 422) error = 'Item not found.';
				else if (!response.ok) error = 'Could not load item.';
				else item = (await response.json()) as ItemOut;
			})
			.catch(() => (error = 'Could not load item.'));
	});

	async function addToCart() {
		if (!item) return;
		if (!session.user) {
			goto('/login');
			return;
		}
		busy = true;
		cartMessage = '';
		cartError = '';
		try {
			const response = await fetch(`/api/users/${session.user.user_id}/cart`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ item_id: item.item_id, quantity: 1 })
			});
			if (!response.ok) throw new Error();
			cartMessage = 'Added to cart.';
		} catch {
			cartError = 'Could not add to cart.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>{item?.name ?? 'Item'}</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 p-4">
	<a href="/" class="text-sm text-muted-foreground hover:underline">← Back to shop</a>

	{#if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if item}
		<Item {item} {busy} onAddToCart={addToCart} />
		{#if cartMessage}
			<p role="status">{cartMessage} <a href="/cart" class="underline">View cart</a></p>
		{/if}
		{#if cartError}
			<p class="text-destructive" role="alert">{cartError}</p>
		{/if}

		{#if !session.user}
			<p><a href="/login" class="underline">Log in</a> to write a review.</p>
		{:else if reviewed}
			<p role="status">Thanks for your review!</p>
		{:else}
			<RatingsForm
				itemId={item.item_id}
				userId={session.user.user_id}
				onCreated={() => (reviewed = true)}
			/>
		{/if}
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
