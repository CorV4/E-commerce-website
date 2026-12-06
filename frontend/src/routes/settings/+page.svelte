<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import type { CardOut } from '#lib/api/types.gen.js';
	import CardList from '#lib/components/CardList.svelte';
	import CloseAccount from '#lib/components/CloseAccount.svelte';
	import ProfileForm from '#lib/components/ProfileForm.svelte';
	import StoreForm from '#lib/components/StoreForm.svelte';
	import { ensureSeller, logOut, saveSeller, saveUser, session } from '#lib/session.svelte.js';

	let mounted = $state(false);
	let cards = $state<CardOut[] | null>(null);
	let cardsError = $state('');

	// Settings are for logged-in users only. Also catches logging out while on this page.
	$effect(() => {
		if (mounted && !session.user) goto('/login', { replaceState: true });
	});

	onMount(async () => {
		mounted = true;
		if (!session.user) return;
		ensureSeller().catch(() => {});
		try {
			const response = await fetch(`/api/users/${session.user.user_id}/cards`);
			if (!response.ok) throw new Error();
			cards = (await response.json()) as CardOut[];
		} catch {
			cardsError = 'Could not load payment methods.';
		}
	});

	function closed() {
		logOut();
		goto('/login', { replaceState: true });
	}
</script>

<svelte:head>
	<title>Settings</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-6 p-4">
	<h1 class="text-3xl font-semibold">Settings</h1>
	{#if !mounted || !session.user}
		<p class="text-muted-foreground">Loading…</p>
	{:else}
		{@const user = session.user}
		<ProfileForm {user} onSaved={saveUser} />
		{#if session.seller}
			<StoreForm seller={session.seller} onSaved={saveSeller} />
		{:else if session.seller === null}
			<!-- Sellers can't buy, so only shoppers manage cards. -->
			{#if cardsError}
				<p class="text-destructive" role="alert">{cardsError}</p>
			{:else if cards}
				<CardList
					userId={user.user_id}
					{cards}
					onUpdated={(card) =>
						(cards = cards!.map((c) => (c.card_number === card.card_number ? card : c)))}
					onRemoved={(number) => (cards = cards!.filter((c) => c.card_number !== number))}
				/>
			{/if}
		{/if}
		<CloseAccount userId={user.user_id} isSeller={!!session.seller} onClosed={closed} />
	{/if}
</main>
