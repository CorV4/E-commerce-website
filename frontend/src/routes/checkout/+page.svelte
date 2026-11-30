<script lang="ts">
	import { onMount } from 'svelte';
	import type { CartOut, OrderOut } from '#lib/api/types.gen.js';
	import CheckoutPage from '#lib/components/CheckoutPage.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { session } from '#lib/session.svelte.js';

	let mounted = $state(false);
	let cart = $state<CartOut | null>(null);
	let orders = $state<OrderOut[] | null>(null);
	let busy = $state(false);
	let loadError = $state('');
	let error = $state('');

	onMount(async () => {
		mounted = true;
		if (!session.user) return;
		try {
			const response = await fetch(`/api/users/${session.user.user_id}/cart`);
			if (!response.ok) throw new Error();
			cart = (await response.json()) as CartOut;
		} catch {
			loadError = 'Could not load cart.';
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
		<CheckoutPage {cart} user={session.user} {orders} {busy} {error} onPlaceOrder={placeOrder} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
