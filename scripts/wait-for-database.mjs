import net from 'node:net';

const raw = process.env.DATABASE_URL;
if (!raw) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}

let host = '127.0.0.1';
let port = 5432;
try {
	const normalized = raw.replace(/^postgres(ql)?:/i, 'http:');
	const url = new URL(normalized);
	if (!url.hostname) {
		throw new Error('missing host');
	}
	host = url.hostname;
	port = Number(url.port || 5432);
} catch {
	console.error('DATABASE_URL could not be parsed');
	process.exit(1);
}

const attempts = Number(process.env.DATABASE_WAIT_ATTEMPTS || 60);
const delayMs = Number(process.env.DATABASE_WAIT_DELAY_MS || 2000);

function reachable() {
	return new Promise((resolve) => {
		const socket = net.connect({ host, port });
		const done = (ok) => {
			socket.destroy();
			resolve(ok);
		};
		socket.setTimeout(2000);
		socket.on('connect', () => done(true));
		socket.on('timeout', () => done(false));
		socket.on('error', () => done(false));
	});
}

for (let attempt = 1; attempt <= attempts; attempt += 1) {
	if (await reachable()) {
		console.log(`database reachable at ${host}:${port}`);
		process.exit(0);
	}
	console.log(`waiting for database at ${host}:${port} (${attempt}/${attempts})`);
	await new Promise((resolve) => setTimeout(resolve, delayMs));
}

console.error(`database was not reachable at ${host}:${port}`);
process.exit(1);
