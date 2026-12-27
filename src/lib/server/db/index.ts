import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { cleanDatabaseUrl } from './url';
import { DATABASE_URL } from '$app/env/private';

if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');

// prepare: false, weil online mehrere Anfragen über einen gemeinsamen Verbindungspool laufen
const client = postgres(cleanDatabaseUrl(DATABASE_URL), { prepare: false });

export const db = drizzle(client, { schema });
