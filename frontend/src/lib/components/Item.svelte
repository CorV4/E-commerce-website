<script lang="ts">
	import type { ItemOut } from '#lib/api/types.gen.js';

	let { item }: { item: ItemOut } = $props();

	const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
</script>

<article class="grid w-full gap-6 md:grid-cols-2">
	<!-- Placeholder until items have images. -->
	<div class="aspect-square w-full rounded-lg bg-muted" aria-hidden="true"></div>

	<div class="flex flex-col gap-4">
		<div class="flex flex-col gap-1">
			<h1 class="text-3xl font-semibold">{item.name}</h1>
			<p class="text-muted-foreground">Sold by {item.store_name}</p>
		</div>
		<p class="text-2xl font-semibold">{price.format(item.price)}</p>
		{#if !item.is_listed}
			<p class="text-sm text-destructive">This item is no longer for sale.</p>
		{/if}
		<p class="whitespace-pre-line">{item.description}</p>
	</div>
</article>
