<script lang="ts">
	import type { UserLogin, UserOut } from '#lib/api/types.gen.js';
	import { zUserLogin } from '#lib/api/zod.gen.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { parseServerErrors, validateAll, validateField, type FieldErrors } from '#lib/forms.js';

	type Field = keyof UserLogin;

	const fields: { name: Field; label: string; type?: string }[] = [
		{ name: 'username', label: 'Username' },
		{ name: 'password', label: 'Password', type: 'password' }
	];
	const labels = Object.fromEntries(fields.map((f) => [f.name, f.label])) as Record<Field, string>;
	const fieldNames = fields.map((f) => f.name);

	let form = $state<UserLogin>({ username: '', password: '' });
	let fieldErrors = $state<FieldErrors<UserLogin>>({});
	let submitting = $state(false);
	let error = $state('');
	let loggedInUser = $state<UserOut | null>(null);

	function checkField(name: Field) {
		fieldErrors[name] = validateField(zUserLogin, name, form[name], labels[name]) || undefined;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		loggedInUser = null;

		fieldErrors = validateAll(zUserLogin, form, labels);
		const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
		if (firstInvalid) {
			document.getElementById(firstInvalid)?.focus();
			return;
		}

		submitting = true;
		try {
			const response = await fetch('/api/users/login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(form)
			});
			const data = await response.json().catch(() => null);

			if (!response.ok) {
				const parsed = parseServerErrors<UserLogin>(data?.detail, fieldNames);
				fieldErrors = parsed.fieldErrors;
				error = parsed.message;
				return;
			}

			loggedInUser = data as UserOut;
			form = { username: '', password: '' };
			fieldErrors = {};
		} catch {
			error = 'Could not reach the server.';
		} finally {
			submitting = false;
		}
	}
</script>

<Card.Root class="w-full max-w-md">
	<Card.Header>
		<Card.Title>Log in</Card.Title>
		<Card.Description>Enter your username and password.</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
			{#each fields as field (field.name)}
				{@const message = fieldErrors[field.name]}
				<div class="flex flex-col gap-2">
					<Label for={field.name}>{field.label}</Label>
					<Input
						id={field.name}
						type={field.type ?? 'text'}
						autocomplete="off"
						aria-invalid={message ? 'true' : undefined}
						aria-describedby={message ? `${field.name}-error` : undefined}
						bind:value={form[field.name]}
						onblur={() => checkField(field.name)}
						oninput={() => checkField(field.name)}
					/>
					{#if message}
						<p id="{field.name}-error" class="text-sm text-destructive">{message}</p>
					{/if}
				</div>
			{/each}

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
			{#if loggedInUser}
				<p class="text-sm" role="status">Logged in as {loggedInUser.username}.</p>
			{/if}

			<Button type="submit" disabled={submitting}>
				{submitting ? 'Logging in…' : 'Log in'}
			</Button>
		</form>
	</Card.Content>
</Card.Root>
