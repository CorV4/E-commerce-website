<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import Package from '@lucide/svelte/icons/package';
	import ShoppingCart from '@lucide/svelte/icons/shopping-cart';
	import { Button } from '#lib/components/ui/button/index.js';
	import { logOut, session } from '#lib/session.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The server can't see localStorage, so show login state only once in the browser.
	let mounted = $state(false);
	onMount(() => (mounted = true));
</script>

<svelte:head>
</svelte:head>

<header class="mx-auto flex max-w-7xl items-center justify-between gap-4 p-4">
	<a href="/" class="text-2xl font-semibold">Shop</a>
	<div class="flex items-center gap-2">
		{#if mounted}
			{#if session.user}
				<span class="text-sm">Hi, {session.user.username}.</span>
				<Button variant="outline" onclick={logOut}>Log out</Button>
			{:else}
				<Button href="/login">Log in</Button>
				<Button variant="outline" href="/signup">Create account</Button>
			{/if}
		{/if}
		<Button variant="outline" size="icon" href="/orders" aria-label="Orders">
			<Package />
		</Button>
		<Button variant="outline" size="icon" href="/cart" aria-label="Cart">
			<ShoppingCart />
		</Button>
	</div>
</header>

{@render children()}
