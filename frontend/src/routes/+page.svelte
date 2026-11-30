<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { logOut, session } from '#lib/session.svelte.js';

	// The server can't see localStorage, so wait until the page runs in the browser.
	let mounted = $state(false);
	onMount(() => (mounted = true));
</script>

<svelte:head>
	<title>Shop</title>
</svelte:head>

<main class="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
	{#if mounted}
		{#if session.user}
			<p>Hi, {session.user.username}.</p>
			<Button variant="outline" onclick={logOut}>Log out</Button>
		{:else}
			<p>You are not logged in.</p>
			<div class="flex gap-2">
				<Button href="/login">Log in</Button>
				<Button variant="outline" href="/signup">Create account</Button>
			</div>
		{/if}
	{/if}
</main>
