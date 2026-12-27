import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'The database connection string.' },
	DEMO_MODE: {
		description: 'Nur "true" schaltet die Beispieldaten samt Zurücksetzen ein.',
		schema: (value) => value === 'true'
	}
});
