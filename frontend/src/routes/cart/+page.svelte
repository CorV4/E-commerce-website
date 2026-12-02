<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { CartOut } from '#lib/api/types.gen.js';
	import Cart from '#lib/components/Cart.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { session } from '#lib/session.svelte.js';

	let mounted = $state(false);
	let cart = $state<CartOut | null>(null);
	let busy = $state(false);
	let error = $state('');

	const cartUrl = (path = '') => `/api/users/${session.user!.user_id}/cart${path}`;

	// Runs a cart request, then reloads the cart so totals come from the backend.
	async function update(request: () => Promise<Response>) {
		busy = true;
		error = '';
		try {
			const response = await request();
			if (!response.ok) throw new Error();
			await load();
		} catch {
			error = 'Could not update cart.';
		} finally {
			busy = false;
		}
	}

	async function load() {
		const response = await fetch(cartUrl());
		if (!response.ok) throw new Error();
		cart = (await response.json()) as CartOut;
	}

	function changeQuantity(itemId: number, quantity: number) {
		update(() =>
			fetch(cartUrl(`/${itemId}`), {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ quantity })
			})
		);
	}

	function remove(itemId: number) {
		update(() => fetch(cartUrl(`/${itemId}`), { method: 'DELETE' }));
	}

	function clear() {
		if (!confirm('Remove everything from your cart?')) return;
		update(() => fetch(cartUrl(), { method: 'DELETE' }));
	}

	// Sellers can't buy, so send them back to their store.
	$effect(() => {
		if (mounted && session.seller) goto('/', { replaceState: true });
	});

	onMount(async () => {
		mounted = true;
		if (!session.user) return;
		try {
			await load();
		} catch {
			error = 'Could not load cart.';
		}
	});
</script>

<svelte:head>
	<title>Cart</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-6 p-4">
	{#if !mounted}
		<p class="text-muted-foreground">Loading…</p>
	{:else if !session.user}
		<p>Log in to see your cart.</p>
		<div><Button href="/login">Log in</Button></div>
	{:else}
		{#if error}
			<p class="text-destructive" role="alert">{error}</p>
		{/if}
		{#if cart}
			<Cart {cart} {busy} onQuantityChange={changeQuantity} onRemove={remove} onClear={clear} />
			{#if cart.items.length > 0}
				<div class="flex justify-end">
					<Button href="/checkout" disabled={busy}>Checkout</Button>
				</div>
			{/if}
		{:else if !error}
			<p class="text-muted-foreground">Loading…</p>
		{/if}
	{/if}
</main>
