// Neon hängt "channel_binding" an die Adresse. Das ist ein Hinweis für andere Treiber;
// postgres.js würde ihn als Einstellung an die Datenbank weitergeben, die ihn nicht kennt.
export function cleanDatabaseUrl(url: string): string {
	const parsed = new URL(url);
	parsed.searchParams.delete('channel_binding');
	return parsed.toString();
}
