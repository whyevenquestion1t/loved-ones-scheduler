import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const lib = fileURLToPath(new URL('./src/lib', import.meta.url));
const privateEnv = fileURLToPath(new URL('./src/test/private-env.ts', import.meta.url));

export default defineConfig({
	resolve: {
		alias: {
			$lib: lib,
			'$env/static/private': privateEnv,
			'$env/dynamic/private': privateEnv
		}
	},
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts'],
		setupFiles: ['src/test/mocks.ts'],
		coverage: {
			provider: 'v8',
			reporter: ['text', 'text-summary'],
			all: true,
			include: ['src/hooks.server.ts', 'src/lib/**/*.ts', 'src/routes/api/**/*.ts'],
			exclude: ['src/**/*.test.ts', 'src/test/**']
		}
	}
});
