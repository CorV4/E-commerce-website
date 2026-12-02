<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	let {
		userId,
		isSeller = false,
		onClosed
	}: { userId: number; isSeller?: boolean; onClosed: () => void } = $props();

	let submitting = $state(false);
	let error = $state('');

	async function closeAccount() {
		if (!confirm('Close your account? You will be logged out and cannot log back in.')) return;
		submitting = true;
		error = '';
		try {
			const response = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
			if (!response.ok) throw new Error();
			onClosed();
		} catch {
			error = 'Could not close account.';
		} finally {
			submitting = false;
		}
	}
</script>

<Card.Root class="w-full border-destructive/50">
	<Card.Header>
		<Card.Title>Close account</Card.Title>
		<Card.Description>
			Your personal info and saved cards are removed{isSeller
				? ' and all your items are unlisted'
				: ''}. Past orders and reviews stay. This can't be undone.
		</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-col gap-2">
		{#if error}
			<p class="text-sm text-destructive" role="alert">{error}</p>
		{/if}
		<div>
			<Button variant="destructive" disabled={submitting} onclick={closeAccount}>
				{submitting ? 'Closing…' : 'Close account'}
			</Button>
		</div>
	</Card.Content>
</Card.Root>
