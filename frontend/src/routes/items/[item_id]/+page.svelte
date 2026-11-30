<script lang="ts">
	import type { ItemOut } from '#lib/api/types.gen.js';
	import Item from '#lib/components/Item.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	let item = $state<ItemOut | null>(null);
	let error = $state('');

	// Load in the browser (the /api proxy only exists there). Re-runs if the id in the URL changes.
	$effect(() => {
		const id = params.item_id;
		item = null;
		error = '';
		fetch(`/api/items/${encodeURIComponent(id)}`)
			.then(async (response) => {
				if (response.status === 404 || response.status === 422) error = 'Item not found.';
				else if (!response.ok) error = 'Could not load item.';
				else item = (await response.json()) as ItemOut;
			})
			.catch(() => (error = 'Could not load item.'));
	});
</script>

<svelte:head>
	<title>{item?.name ?? 'Item'}</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 p-4">
	<a href="/" class="text-sm text-muted-foreground hover:underline">← Back to shop</a>

	{#if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if item}
		<Item {item} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
