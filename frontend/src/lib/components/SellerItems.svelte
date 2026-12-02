<script lang="ts">
	import type { ItemOut, SellerOut } from '#lib/api/types.gen.js';
	import Plus from '@lucide/svelte/icons/plus';
	import ItemForm from '#lib/components/ItemForm.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let {
		seller,
		items,
		onItemSaved
	}: {
		seller: SellerOut;
		items: ItemOut[];
		/** Called with a newly listed item. */
		onItemSaved: (item: ItemOut) => void;
	} = $props();

	let adding = $state(false);

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

	const listedCount = $derived(items.filter((i) => i.is_listed).length);
</script>

<Card.Root class="w-full">
	<Card.Header>
		<Card.Title>{seller.store_name}</Card.Title>
		<Card.Description>
			{items.length}
			{items.length === 1 ? 'item' : 'items'} · {listedCount} for sale
		</Card.Description>
		<Card.Action>
			{#if !adding}
				<Button size="sm" onclick={() => (adding = true)}>
					<Plus />
					New item
				</Button>
			{/if}
		</Card.Action>
	</Card.Header>
	<Card.Content>
		{#if adding}
			<section class="mb-6 rounded-lg border p-4" aria-label="New item">
				<h3 class="mb-4 font-medium">New item</h3>
				<ItemForm
					sellerId={seller.seller_id}
					onSaved={(item) => {
						adding = false;
						onItemSaved(item);
					}}
					onCancel={() => (adding = false)}
				/>
			</section>
		{/if}
		{#if items.length === 0 && !adding}
			<p class="text-muted-foreground">You aren't selling anything yet.</p>
		{:else if items.length > 0}
			<ul class="flex flex-col divide-y">
				{#each items as item (item.item_id)}
					<li class="flex flex-wrap items-center gap-4 py-4">
						<!-- Placeholder until items have images. -->
						<div class="size-12 shrink-0 rounded-md bg-muted" aria-hidden="true"></div>
						<div class="flex min-w-40 flex-1 flex-col">
							<a href="/items/{item.item_id}" class="font-medium hover:underline">{item.name}</a>
							<span class="line-clamp-1 text-sm text-muted-foreground">{item.description}</span>
						</div>
						<span
							class="rounded-full px-2.5 py-0.5 text-xs font-medium {item.is_listed
								? 'bg-green-500/15 text-green-700 dark:text-green-300'
								: 'bg-muted text-muted-foreground'}"
						>
							{item.is_listed ? 'Listed' : 'Unlisted'}
						</span>
						<span class="w-24 text-right font-semibold">{price.format(item.price)}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</Card.Content>
</Card.Root>
