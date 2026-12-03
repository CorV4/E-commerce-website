<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { CardOut, CartOut, OrderOut } from '#lib/api/types.gen.js';
	import CheckoutPage from '#lib/components/CheckoutPage.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { session } from '#lib/session.svelte.js';

	let mounted = $state(false);
	let cart = $state<CartOut | null>(null);
	let cards = $state<CardOut[]>([]);
	let orders = $state<OrderOut[] | null>(null);
	let busy = $state(false);
	let loadError = $state('');
	let error = $state('');

	// Sellers can't buy, so send them back to their store.
	$effect(() => {
		if (mounted && session.seller) goto('/', { replaceState: true });
	});

	onMount(async () => {
		mounted = true;
		if (!session.user) return;
		try {
			const base = `/api/users/${session.user.user_id}`;
			const [cartResponse, cardsResponse] = await Promise.all([
				fetch(`${base}/cart`),
				fetch(`${base}/cards`)
			]);
			if (!cartResponse.ok || !cardsResponse.ok) throw new Error();
			cards = (await cardsResponse.json()) as CardOut[];
			cart = (await cartResponse.json()) as CartOut;
		} catch {
			loadError = 'Could not load checkout.';
		}
	});

	async function placeOrder() {
		if (!session.user) return;
		busy = true;
		error = '';
		try {
			const response = await fetch(`/api/users/${session.user.user_id}/checkout`, {
				method: 'POST'
			});
			const data = await response.json().catch(() => null);
			if (!response.ok) {
				error = typeof data?.detail === 'string' ? data.detail : 'Could not place order.';
				return;
			}
			orders = data as OrderOut[];
		} catch {
			error = 'Could not reach the server.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>Checkout</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-6 p-4">
	<a href="/cart" class="text-sm text-muted-foreground hover:underline">← Back to cart</a>

	{#if !mounted}
		<p class="text-muted-foreground">Loading…</p>
	{:else if !session.user}
		<p>Log in to check out.</p>
		<div><Button href="/login">Log in</Button></div>
	{:else if loadError}
		<p class="text-destructive" role="alert">{loadError}</p>
	{:else if cart}
		<CheckoutPage
			{cart}
			user={session.user}
			{cards}
			{orders}
			{busy}
			{error}
			onPlaceOrder={placeOrder}
			onCardAdded={(card) => (cards = [...cards, card])}
		/>
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
