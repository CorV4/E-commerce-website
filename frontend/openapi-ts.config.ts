import { defineConfig } from '@hey-api/openapi-ts';

// Generates TypeScript types and zod schemas from the backend's OpenAPI spec.
// Regenerate after changing app/schemas/*.py: npm run gen:api
export default defineConfig({
	input: './openapi.json',
	output: { path: './src/lib/api', tsConfigPath: null, postProcess: ['prettier'] },
	plugins: [
		{ name: '@hey-api/typescript', comments: false },
		{ name: 'zod', comments: false }
	]
});
