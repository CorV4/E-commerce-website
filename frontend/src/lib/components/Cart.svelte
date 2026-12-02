<script lang="ts">
	import type { CartOut } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let {
		cart,
		busy = false,
		onQuantityChange,
		onRemove,
		onClear
	}: {
		cart: CartOut;
		busy?: boolean;
		onQuantityChange: (itemId: number, quantity: number) => void;
		onRemove: (itemId: number) => void;
		/** Leave out to hide the Clear cart button. */
		onClear?: () => void;
	} = $props();

	// Backend allows 1-99 per item (CartUpdate).
	const MAX_QUANTITY = 99;

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>Your cart</Card.Title>
		{#if onClear && cart.items.length > 0}
			<Card.Action>
				<Button variant="ghost" size="sm" class="text-destructive" disabled={busy} onclick={onClear}
					>Clear cart</Button
				>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>
		{#if cart.items.length === 0}
			<p class="text-muted-foreground">Your cart is empty.</p>
		{:else}
			<ul class="flex flex-col divide-y">
				{#each cart.items as line (line.item_id)}
					<li class="flex flex-wrap items-center gap-4 py-4">
						<div class="flex min-w-40 flex-1 flex-col">
							<a href="/items/{line.item_id}" class="font-medium hover:underline">{line.name}</a>
							<span class="text-sm text-muted-foreground">
								{line.store_name} · {price.format(line.price)} each
							</span>
						</div>

						<div class="flex items-center gap-2">
							<Button
								variant="outline"
								size="icon"
								aria-label="Decrease quantity of {line.name}"
								disabled={busy || line.quantity <= 1}
								onclick={() => onQuantityChange(line.item_id, line.quantity - 1)}>−</Button
							>
							<span class="w-8 text-center" aria-live="polite">{line.quantity}</span>
							<Button
								variant="outline"
								size="icon"
								aria-label="Increase quantity of {line.name}"
								disabled={busy || line.quantity >= MAX_QUANTITY}
								onclick={() => onQuantityChange(line.item_id, line.quantity + 1)}>+</Button
							>
						</div>

						<span class="w-24 text-right font-semibold">{price.format(line.line_total)}</span>

						<Button
							variant="ghost"
							size="sm"
							disabled={busy}
							onclick={() => onRemove(line.item_id)}>Remove</Button
						>
					</li>
				{/each}
			</ul>
		{/if}
	</Card.Content>
	{#if cart.items.length > 0}
		<Card.Footer class="flex justify-between text-lg font-semibold">
			<span>Total</span>
			<span>{price.format(cart.total)}</span>
		</Card.Footer>
	{/if}
</Card.Root>
