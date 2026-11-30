<script lang="ts">
	import type { OrderOut } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let { orders }: { orders: OrderOut[] } = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
	const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

	const statusClass: Record<OrderOut['order_status'], string> = {
		pending: 'bg-muted text-muted-foreground',
		shipped: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
		delivered: 'bg-green-500/15 text-green-700 dark:text-green-300',
		cancelled: 'bg-destructive/15 text-destructive'
	};
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>Order history</Card.Title>
		<Card.Description>Newest orders first.</Card.Description>
	</Card.Header>
	<Card.Content>
		{#if orders.length === 0}
			<div class="flex flex-col items-start gap-3">
				<p class="text-muted-foreground">You haven't placed any orders yet.</p>
				<Button href="/">Start shopping</Button>
			</div>
		{:else}
			<ul class="flex flex-col divide-y">
				{#each orders as order (order.order_id)}
					<li class="flex flex-wrap items-center gap-4 py-4">
						<div class="flex min-w-40 flex-1 flex-col">
							<a href="/items/{order.item_id}" class="font-medium hover:underline">
								{order.item_name} × {order.quantity}
							</a>
							<span class="text-sm text-muted-foreground">
								Order #{order.order_id} · {order.store_name} · {dateFormat.format(
									new Date(order.order_date)
								)}
							</span>
						</div>
						<span
							class="rounded-full px-2.5 py-0.5 text-xs font-medium capitalize {statusClass[
								order.order_status
							]}">{order.order_status}</span
						>
						<span class="w-24 text-right font-semibold">{price.format(order.total)}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</Card.Content>
</Card.Root>
