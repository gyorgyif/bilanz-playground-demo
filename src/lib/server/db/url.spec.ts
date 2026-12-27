import { describe, expect, it } from 'vitest';
import { cleanDatabaseUrl } from './url';

describe('cleanDatabaseUrl', () => {
	it('entfernt channel_binding und lässt den Rest stehen', () => {
		expect(
			cleanDatabaseUrl('postgresql://u:p%40ss@host/db?sslmode=require&channel_binding=require')
		).toBe('postgresql://u:p%40ss@host/db?sslmode=require');
	});

	it('lässt eine einfache lokale Adresse unverändert', () => {
		const url = 'postgres://bilanz:geheim@localhost:5432/bilanz_demo';
		expect(cleanDatabaseUrl(url)).toBe(url);
	});
});
