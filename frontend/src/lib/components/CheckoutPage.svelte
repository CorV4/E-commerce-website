<script lang="ts">
	import type { CardOut, CartOut, OrderOut, UserOut } from '#lib/api/types.gen.js';
	import ChooseCard from '#lib/components/ChooseCard.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let {
		cart,
		user,
		cards,
		orders = null,
		busy = false,
		error = '',
		onPlaceOrder,
		onCardAdded
	}: {
		cart: CartOut;
		user: UserOut;
		cards: CardOut[];
		/** Orders created by checkout. When set, shows the confirmation instead of the summary. */
		orders?: OrderOut[] | null;
		busy?: boolean;
		error?: string;
		onPlaceOrder: () => void;
		onCardAdded: (card: CardOut) => void;
	} = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

	// Picked here only for the UI: the checkout endpoint does not take a card.
	let selectedCard = $state<string | null>(null);

	const ordersTotal = $derived(orders?.reduce((sum, o) => sum + o.total, 0) ?? 0);
</script>

{#if orders}
	<Card.Root class="w-full">
		<Card.Header>
			<Card.Title>Order placed</Card.Title>
			<Card.Description>
				Thanks, {user.username}! Your items will ship to {user.shipping_addr}.
				{#if selectedCard}Paid with •••• {selectedCard.slice(-4)}.{/if}
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<ul class="flex flex-col divide-y">
				{#each orders as order (order.order_id)}
					<li class="flex flex-wrap items-center justify-between gap-4 py-3">
						<div class="flex flex-col">
							<span class="font-medium">{order.item_name} × {order.quantity}</span>
							<span class="text-sm text-muted-foreground">
								Order #{order.order_id} · {order.store_name} · {order.order_status}
							</span>
						</div>
						<span class="font-semibold">{price.format(order.total)}</span>
					</li>
				{/each}
			</ul>
		</Card.Content>
		<Card.Footer class="flex justify-between text-lg font-semibold">
			<span>Total paid</span>
			<span>{price.format(ordersTotal)}</span>
		</Card.Footer>
	</Card.Root>
	<div><Button href="/">Continue shopping</Button></div>
{:else}
	<Card.Root class="w-full">
		<Card.Header>
			<Card.Title>Checkout</Card.Title>
			<Card.Description>Review your order before placing it.</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-6">
			{#if cart.items.length === 0}
				<p class="text-muted-foreground">Your cart is empty.</p>
			{:else}
				<ul class="flex flex-col divide-y">
					{#each cart.items as line (line.item_id)}
						<li class="flex flex-wrap items-center justify-between gap-4 py-3">
							<div class="flex flex-col">
								<span class="font-medium">{line.name} × {line.quantity}</span>
								<span class="text-sm text-muted-foreground">
									{line.store_name} · {price.format(line.price)} each
								</span>
							</div>
							<span class="font-semibold">{price.format(line.line_total)}</span>
						</li>
					{/each}
				</ul>

				<div class="grid gap-4 sm:grid-cols-2">
					<div class="flex flex-col gap-1">
						<h3 class="text-sm font-medium">Shipping address</h3>
						<p class="text-sm whitespace-pre-line text-muted-foreground">{user.shipping_addr}</p>
					</div>
					<div class="flex flex-col gap-1">
						<h3 class="text-sm font-medium">Billing address</h3>
						<p class="text-sm whitespace-pre-line text-muted-foreground">{user.billing_addr}</p>
					</div>
				</div>

				<ChooseCard userId={user.user_id} {cards} bind:selected={selectedCard} onAdded={onCardAdded} />
			{/if}

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</Card.Content>
		{#if cart.items.length > 0}
			<Card.Footer class="flex flex-wrap items-center justify-between gap-4">
				<span class="text-lg font-semibold">Total {price.format(cart.total)}</span>
				<Button disabled={busy || !selectedCard} onclick={onPlaceOrder}>
					{busy ? 'Placing order…' : 'Place order'}
				</Button>
			</Card.Footer>
		{/if}
	</Card.Root>
{/if}
