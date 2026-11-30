<script lang="ts">
	import { onMount } from 'svelte';
	import type { OrderOut } from '#lib/api/types.gen.js';
	import OrderHistory from '#lib/components/OrderHistory.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { ensureSeller, session } from '#lib/session.svelte.js';

	let mounted = $state(false);
	let orders = $state<OrderOut[] | null>(null);
	let error = $state('');

	onMount(async () => {
		mounted = true;
		if (!session.user) return;
		try {
			// Sellers see orders placed with their store; shoppers see their own purchases.
			await ensureSeller();
			const seller = session.seller;
			const response = await fetch(
				seller
					? `/api/sellers/${seller.seller_id}/orders`
					: `/api/users/${session.user.user_id}/orders`
			);
			if (!response.ok) throw new Error();
			orders = (await response.json()) as OrderOut[];
		} catch {
			error = 'Could not load orders.';
		}
	});
</script>

<svelte:head>
	<title>Orders</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-6 p-4">
	{#if !mounted}
		<p class="text-muted-foreground">Loading…</p>
	{:else if !session.user}
		<p>Log in to see your orders.</p>
		<div><Button href="/login">Log in</Button></div>
	{:else if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if orders}
		<OrderHistory {orders} seller={session.seller} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
