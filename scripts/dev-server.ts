import { spawn, type ChildProcess } from "node:child_process";
import net from "node:net";
import { resolve } from "node:path";

const DEFAULT_PORT = 3001;
const MAX_PORT_SCAN = 50;
const HOST = "localhost";

async function findAvailablePort(startPort: number, maxAttempts: number) {
	for (let offset = 0; offset < maxAttempts; offset += 1) {
		const port = startPort + offset;
		if (await isPortAvailable(port)) {
			return port;
		}
	}

	throw new Error(
		`Unable to find an open port between ${startPort} and ${startPort + maxAttempts - 1}.`,
	);
}

function isPortAvailable(port: number) {
	return new Promise<boolean>((resolvePromise) => {
		const server = net.createServer();

		server.once("error", () => {
			resolvePromise(false);
		});

		server.once("listening", () => {
			server.close(() => resolvePromise(true));
		});

		server.listen({
			host: "0.0.0.0",
			port,
			exclusive: true,
		});
	});
}

function resolveNitroCliPath() {
	return resolve(process.cwd(), "node_modules/.bin/nitro");
}

function buildLocalUrl(port: number) {
	return `http://${HOST}:${port}`;
}

function forwardSignal(child: ChildProcess, signal: NodeJS.Signals) {
	if (!child.killed) {
		child.kill(signal);
	}
}

async function main() {
	const requestedPort = Number.parseInt(process.env.PORT ?? "", 10);
	const startPort = Number.isFinite(requestedPort) ? requestedPort : DEFAULT_PORT;
	const port = await findAvailablePort(startPort, MAX_PORT_SCAN);
	const serverUrl = buildLocalUrl(port);

	if (port !== startPort) {
		console.log(
			`[dev-server] Port ${startPort} is unavailable, starting Nitro on ${serverUrl}.`,
		);
	} else {
		console.log(`[dev-server] Starting Nitro on ${serverUrl}.`);
	}

	const child = spawn(
		resolveNitroCliPath(),
		["dev", "--port", String(port)],
		{
			cwd: process.cwd(),
			stdio: "inherit",
			env: {
				...process.env,
				PORT: String(port),
				SERVER_URL: serverUrl,
				BETTER_AUTH_URL: serverUrl,
			},
		},
	);

	for (const signal of ["SIGINT", "SIGTERM"] as const) {
		process.on(signal, () => forwardSignal(child, signal));
	}

	child.on("exit", (code, signal) => {
		if (signal) {
			process.kill(process.pid, signal);
			return;
		}

		process.exit(code ?? 0);
	});
}

await main();
