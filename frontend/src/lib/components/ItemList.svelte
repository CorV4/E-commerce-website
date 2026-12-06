<script lang="ts" module>
	export type Rating = { average: number; count: number };
</script>

<script lang="ts">
	import type { ItemOut } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let {
		items,
		addingId = null,
		addedId = null,
		ratings = {},
		onAddToCart
	}: {
		items: ItemOut[];
		addingId?: number | null;
		addedId?: number | null;
		/** Average rating per item_id. Items missing here show no rating. */
		ratings?: Record<number, Rating>;
		onAddToCart: (itemId: number) => void;
	} = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
</script>

{#if items.length === 0}
	<p class="text-muted-foreground">No items found.</p>
{:else}
	<ul class="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
		{#each items as item (item.item_id)}
			<li>
				<!-- The title link stretches over the whole card; the button sits above it. -->
				<Card.Root
					class="relative h-full transition focus-within:ring-2 focus-within:ring-ring hover:opacity-80"
				>
					<!-- Placeholder until items have images. -->
					<div class="mx-4 aspect-square rounded-md bg-muted" aria-hidden="true"></div>
					<Card.Header>
						<Card.Title>
							<a
								href="/items/{item.item_id}"
								class="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
								>{item.name}</a
							>
						</Card.Title>
						<Card.Description>{item.store_name}</Card.Description>
					</Card.Header>
					<Card.Content class="flex flex-col gap-2">
						<p class="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
						{@const rating = ratings[item.item_id]}
						{#if rating}
							<p class="flex items-center gap-2 text-sm text-muted-foreground">
								{#if rating.count}
									<span class="text-yellow-500" aria-hidden="true"
										>{'★'.repeat(Math.round(rating.average))}<span class="text-muted-foreground/40"
											>{'★'.repeat(5 - Math.round(rating.average))}</span
										></span
									>
									<span
										>{rating.average.toFixed(1)}<span aria-hidden="true"> ({rating.count})</span
										><span class="sr-only"> out of 5, {rating.count} {rating.count === 1 ? 'rating' : 'ratings'}</span
										></span
									>
								{:else}
								No ratings yet
								{/if}
							</p>
						{/if}
						<p class="font-semibold">{price.format(item.price)}</p>
						<Button
							class="relative z-10 w-full"
							disabled={addingId !== null || !item.is_listed}
							onclick={() => onAddToCart(item.item_id)}
						>
							{addedId === item.item_id ? 'Added ✓' : 'Add to cart'}
						</Button>
					</Card.Content>
				</Card.Root>
			</li>
		{/each}
	</ul>
{/if}
