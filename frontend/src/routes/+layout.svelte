<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import ShoppingCart from '@lucide/svelte/icons/shopping-cart';
	import ProfileMenu from '#lib/components/ProfileMenu.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { ensureSeller, logOut, session } from '#lib/session.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The server can't see localStorage, so show login state only once in the browser.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
		ensureSeller().catch(() => {});
	});
</script>

<svelte:head>
</svelte:head>

<header class="mx-auto flex max-w-7xl items-center justify-between gap-4 p-4">
	<a href="/" class="text-2xl font-semibold">Shop</a>
	<!-- Shoppers search the shop; sellers only see their own items. -->
	{#if mounted && session.user && session.seller === null}
		<SearchBox />
	{/if}
	<div class="flex items-center gap-2">
		{#if mounted && !session.user}
			<Button href="/login">Log in</Button>
			<Button variant="outline" href="/signup">Create account</Button>
		{/if}
		{#if !(mounted && session.seller)}
			<Button variant="outline" size="icon" href="/cart" aria-label="Cart">
				<ShoppingCart />
			</Button>
		{/if}
		{#if mounted && session.user}
			<ProfileMenu user={session.user} isSeller={!!session.seller} onLogOut={logOut} />
		{/if}
	</div>
</header>

{@render children()}
