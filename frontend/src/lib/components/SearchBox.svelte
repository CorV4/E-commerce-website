<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Input } from '#lib/components/ui/input/index.js';

	// The search lives in the URL (/?search=...) so it survives refreshes and the back button.
	const current = $derived(page.url.searchParams.get('search') ?? '');

	let query = $state('');
	// Follow the URL, e.g. after going back to an earlier search.
	$effect(() => {
		query = current;
	});

	function search(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = query.trim();
		goto(trimmed ? `/?search=${encodeURIComponent(trimmed)}` : '/', { reset: false });
	}

	function clear() {
		query = '';
		goto('/', { reset: false });
	}
</script>

<form role="search" class="relative w-full max-w-md" onsubmit={search}>
	<Search
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		type="search"
		placeholder="Search items"
		aria-label="Search items"
		class="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
		bind:value={query}
	/>
	{#if query}
		<button
			type="button"
			class="absolute top-1/2 right-2 -translate-y-1/2 rounded text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			aria-label="Clear search"
			onclick={clear}
		>
			<X class="size-4" />
		</button>
	{/if}
</form>
