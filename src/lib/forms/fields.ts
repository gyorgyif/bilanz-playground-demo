// Formularfelder als einfaches Objekt { name: wert }, für alle Form Actions.
export function fieldsOf(formData: FormData): Record<string, string> {
	const fields: Record<string, string> = {};
	for (const [key, value] of formData) {
		if (typeof value === 'string') fields[key] = value;
	}
	return fields;
}
