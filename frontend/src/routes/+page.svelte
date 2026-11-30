<script lang="ts">
	import { onMount } from 'svelte';
	import type { ItemOut } from '#lib/api/types.gen.js';
	import ItemList from '#lib/components/ItemList.svelte';

	// The /api proxy only exists in the browser, so load items there.
	let items = $state<ItemOut[] | null>(null);
	let error = $state('');

	onMount(async () => {
		try {
			const response = await fetch('/api/items');
			if (!response.ok) throw new Error();
			items = (await response.json()) as ItemOut[];
		} catch {
			error = 'Could not load items.';
		}
	});
</script>

<svelte:head>
	<title>Shop</title>
</svelte:head>

<main class="mx-auto flex max-w-7xl flex-col gap-6 p-4">
	{#if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if items}
		<ItemList {items} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
