<script lang="ts">
	import type { UserCreate } from '#lib/api/types.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	type Field = keyof UserCreate;

	const fields: { name: Field; label: string; type?: string; autocomplete: AutoFill }[] = [
		{ name: 'username', label: 'Username', autocomplete: 'username' },
		{ name: 'email', label: 'Email', type: 'email', autocomplete: 'email' },
		{ name: 'password', label: 'Password', type: 'password', autocomplete: 'new-password' },
		{ name: 'shipping_addr', label: 'Shipping address', autocomplete: 'shipping street-address' },
		{ name: 'billing_addr', label: 'Billing address', autocomplete: 'billing street-address' }
	];

	let form = $state<UserCreate>({
		username: '',
		email: '',
		password: '',
		shipping_addr: '',
		billing_addr: ''
	});
</script>

<Card.Root class="w-full max-w-md">
	<Card.Header>
		<Card.Title>Create account</Card.Title>
		<Card.Description>All fields are required.</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4">
			{#each fields as field (field.name)}
				<div class="flex flex-col gap-2">
					<Label for={field.name}>{field.label}</Label>
					<Input
						id={field.name}
						type={field.type ?? 'text'}
						autocomplete={field.autocomplete}
						bind:value={form[field.name]}
					/>
				</div>
			{/each}

			<Button type="submit">Create account</Button>
		</form>
	</Card.Content>
</Card.Root>
