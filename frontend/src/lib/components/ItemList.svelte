<script lang="ts">
	import type { ItemOut } from '#lib/api/types.gen.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let { items }: { items: ItemOut[] } = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
</script>

{#if items.length === 0}
	<p class="text-muted-foreground">No items found.</p>
{:else}
	<ul class="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
		{#each items as item (item.item_id)}
			<li>
				<a
					href="/items/{item.item_id}"
					class="block h-full rounded-xl transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<Card.Root class="h-full">
						<!-- Placeholder until items have images. -->
						<div class="mx-4 aspect-square rounded-md bg-muted" aria-hidden="true"></div>
						<Card.Header>
							<Card.Title>{item.name}</Card.Title>
							<Card.Description>{item.store_name}</Card.Description>
						</Card.Header>
						<Card.Content class="flex flex-col gap-2">
							<p class="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
							<p class="font-semibold">{price.format(item.price)}</p>
						</Card.Content>
					</Card.Root>
				</a>
			</li>
		{/each}
	</ul>
{/if}
