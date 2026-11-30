<script lang="ts">
	import { onMount } from 'svelte';
	import type { ItemOut } from '#lib/api/types.gen.js';
	import ItemList from '#lib/components/ItemList.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { logOut, session } from '#lib/session.svelte.js';

	// The server can't see localStorage or the /api proxy, so load everything in the browser.
	let mounted = $state(false);
	let items = $state<ItemOut[] | null>(null);
	let error = $state('');

	onMount(async () => {
		mounted = true;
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

<main class="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-4">
	<header class="flex items-center justify-between gap-4">
		<h1 class="text-2xl font-semibold">Shop</h1>
		{#if mounted}
			{#if session.user}
				<div class="flex items-center gap-2">
					<span class="text-sm">Hi, {session.user.username}.</span>
					<Button variant="outline" onclick={logOut}>Log out</Button>
				</div>
			{:else}
				<div class="flex gap-2">
					<Button href="/login">Log in</Button>
					<Button variant="outline" href="/signup">Create account</Button>
				</div>
			{/if}
		{/if}
	</header>

	{#if error}
		<p class="text-destructive" role="alert">{error}</p>
	{:else if items}
		<ItemList {items} />
	{:else}
		<p class="text-muted-foreground">Loading…</p>
	{/if}
</main>
