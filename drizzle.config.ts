import { defineConfig } from 'drizzle-kit';
import { cleanDatabaseUrl } from './src/lib/server/db/url';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	dialect: 'postgresql',
	dbCredentials: { url: cleanDatabaseUrl(process.env.DATABASE_URL) },
	verbose: true,
	strict: true
});
