// Vercel: Server in Frankfurt, nah an der Datenbank und an den Besuchern.
// Ohne diese Angabe läuft die App in den USA. Lokal hat das keine Wirkung.
export const config = { regions: ['fra1'] };
