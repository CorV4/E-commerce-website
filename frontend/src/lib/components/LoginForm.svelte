<script lang="ts">
	import type { UserLogin } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	type Field = keyof UserLogin;

	const fields: { name: Field; label: string; type?: string }[] = [
		{ name: 'username', label: 'Username' },
		{ name: 'password', label: 'Password', type: 'password' }
	];

	let form = $state<UserLogin>({ username: '', password: '' });
</script>

<Card.Root class="w-full max-w-md">
	<Card.Header>
		<Card.Title>Log in</Card.Title>
		<Card.Description>Enter your username and password.</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4">
			{#each fields as field (field.name)}
				<div class="flex flex-col gap-2">
					<Label for={field.name}>{field.label}</Label>
					<Input
						id={field.name}
						type={field.type ?? 'text'}
						autocomplete="off"
						bind:value={form[field.name]}
					/>
				</div>
			{/each}

			<Button type="submit">Log in</Button>
		</form>
	</Card.Content>
</Card.Root>
