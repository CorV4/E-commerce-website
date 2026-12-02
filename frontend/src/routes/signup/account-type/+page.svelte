<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import AccountTypeForm from '#lib/components/AccountTypeForm.svelte';
	import { session } from '#lib/session.svelte.js';

	// The server can't see localStorage, so wait for the browser before checking login.
	let mounted = $state(false);
	onMount(() => (mounted = true));

	// Only a freshly created account picks a type: send everyone else away.
	$effect(() => {
		if (!mounted) return;
		if (!session.user) goto('/signup', { replaceState: true });
		else if (session.seller) goto('/', { replaceState: true });
	});
</script>

<svelte:head>
	<title>Choose account type</title>
</svelte:head>

<main class="flex min-h-screen items-center justify-center p-4">
	{#if mounted && session.user && !session.seller}
		<AccountTypeForm user={session.user} />
	{/if}
</main>
