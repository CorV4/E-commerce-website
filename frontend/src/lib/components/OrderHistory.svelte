<script lang="ts">
	import type { OrderOut, SellerOut } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	type Status = OrderOut['order_status'];

	let {
		orders,
		seller = null,
		updatingId = null,
		onStatusChange
	}: {
		orders: OrderOut[];
		/** Set to show orders placed with this store instead of the user's own purchases. */
		seller?: SellerOut | null;
		/** order_id whose status is being saved. */
		updatingId?: number | null;
		/** Shows status buttons on each order (for sellers). */
		onStatusChange?: (orderId: number, status: Status) => void;
	} = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
	const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

	const statusClass: Record<Status, string> = {
		pending: 'bg-muted text-muted-foreground',
		shipped: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
		delivered: 'bg-green-500/15 text-green-700 dark:text-green-300',
		cancelled: 'bg-destructive/15 text-destructive'
	};

	// Next steps a seller can take. The API allows any change; these keep orders moving forward.
	const nextSteps: Record<Status, { status: Status; label: string; destructive?: boolean }[]> = {
		pending: [
			{ status: 'shipped', label: 'Mark shipped' },
			{ status: 'cancelled', label: 'Cancel', destructive: true }
		],
		shipped: [{ status: 'delivered', label: 'Mark delivered' }],
		delivered: [],
		cancelled: []
	};
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>{seller ? `Orders for ${seller.store_name}` : 'Order history'}</Card.Title>
		<Card.Description>Newest orders first.</Card.Description>
	</Card.Header>
	<Card.Content>
		{#if orders.length === 0}
			<div class="flex flex-col items-start gap-3">
				{#if seller}
					<p class="text-muted-foreground">No one has ordered from your store yet.</p>
				{:else}
					<p class="text-muted-foreground">You haven't placed any orders yet.</p>
					<Button href="/">Start shopping</Button>
				{/if}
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
								Order #{order.order_id} · {seller ? `Buyer #${order.user_id}` : order.store_name} · {dateFormat.format(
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
						{#if onStatusChange && nextSteps[order.order_status].length}
							<div class="flex w-full justify-end gap-2">
								{#each nextSteps[order.order_status] as step (step.status)}
									<Button
										size="sm"
										variant={step.destructive ? 'destructive' : 'outline'}
										disabled={updatingId !== null}
										onclick={() => onStatusChange(order.order_id, step.status)}
									>
										{updatingId === order.order_id ? 'Saving…' : step.label}
									</Button>
								{/each}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</Card.Content>
</Card.Root>
