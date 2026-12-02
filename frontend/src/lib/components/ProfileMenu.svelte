<script lang="ts">
	import CircleUser from '@lucide/svelte/icons/circle-user';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Package from '@lucide/svelte/icons/package';
	import Settings from '@lucide/svelte/icons/settings';
	import type { UserOut } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';

	let {
		user,
		isSeller = false,
		onLogOut
	}: { user: UserOut; isSeller?: boolean; onLogOut: () => void } = $props();

	let open = $state(false);
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" size="icon" aria-label="Profile">
				<CircleUser />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content align="end" class="w-56">
		<Popover.Header class="px-1.5 pt-1">
			<Popover.Title>Hi, {user.username}.</Popover.Title>
			<Popover.Description class="truncate">{user.email}</Popover.Description>
		</Popover.Header>
		<div class="flex flex-col gap-1">
			<Button variant="ghost" class="justify-start" href="/orders" onclick={() => (open = false)}>
				<Package />
				{isSeller ? 'Store orders' : 'Order history'}
			</Button>
			<Button variant="ghost" class="justify-start" href="/settings" onclick={() => (open = false)}>
				<Settings />
				Settings
			</Button>
			<Button
				variant="destructive"
				class="justify-start"
				onclick={() => {
					open = false;
					onLogOut();
				}}
			>
				<LogOut />
				Log out
			</Button>
		</div>
	</Popover.Content>
</Popover.Root>
