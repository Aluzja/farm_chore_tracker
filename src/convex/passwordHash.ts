// PBKDF2 via native Web Crypto. Convex Auth's default (Scrypt in pure JS)
// runs inside a mutation and exceeds the 1s limit.
const ITERATIONS = 100_000;

const toHex = (bytes: Uint8Array) =>
	Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/../g)!.map((h) => parseInt(h, 16)));

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(password),
		'PBKDF2',
		false,
		['deriveBits']
	);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
		key,
		256
	);
	return toHex(new Uint8Array(bits));
}

export async function hashSecret(password: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	return `pbkdf2$${toHex(salt)}$${await derive(password, salt)}`;
}

export async function verifySecret(password: string, stored: string): Promise<boolean> {
	const [scheme, salt, hash] = stored.split('$');
	if (scheme !== 'pbkdf2' || !salt || !hash) return false;
	return (await derive(password, fromHex(salt))) === hash;
}
