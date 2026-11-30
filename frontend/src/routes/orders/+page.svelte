<script lang="ts">
	import { onMount } from 'svelte';
	import type { OrderOut } from '#lib/api/types.gen.js';
	import OrderHistory from '#lib/components/OrderHistory.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { ensureSeller, session } from '#lib/session.svelte.js';

	let mounted = $state(false);
	let orders = $state<OrderOut[] | null>(null);
	let error = $state('');
	let updatingId = $state<number | null>(null);
	let statusError = $state('');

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

	async function changeStatus(orderId: number, status: OrderOut['order_status']) {
		updatingId = orderId;
		statusError = '';
		try {
			const response = await fetch(`/api/orders/${orderId}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ order_status: status })
			});
			if (!response.ok) throw new Error();
			const updated = (await response.json()) as OrderOut;
			orders = orders?.map((o) => (o.order_id === orderId ? updated : o)) ?? null;
		} catch {
			statusError = 'Could not update order.';
		} finally {
			updatingId = null;
		}
	}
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
		{#if statusError}
			<p class="text-destructive" role="alert">{statusError}</p>
		{/if}
		<OrderHistory
			{orders}
			seller={session.seller}
			{updatingId}
			onStatusChange={session.seller ? changeStatus : undefined}
		/>
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
