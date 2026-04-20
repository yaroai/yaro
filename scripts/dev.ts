import { spawn, type ChildProcess } from "node:child_process";
import net from "node:net";
import { resolve } from "node:path";

const DEFAULT_APP_PORT = 3001;
const MAX_PORT_SCAN = 50;
const HOST = "localhost";

function buildLocalUrl(port: number) {
	return `http://${HOST}:${port}`;
}

function forwardSignal(child: ChildProcess, signal: NodeJS.Signals) {
	if (!child.killed) {
		child.kill(signal);
	}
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

function resolveBin(name: string) {
	return resolve(process.cwd(), "node_modules", ".bin", name);
}

async function main() {
	const requestedAppPort = Number.parseInt(process.env.PORT ?? "", 10);
	const appPort = await findAvailablePort(
		Number.isFinite(requestedAppPort) ? requestedAppPort : DEFAULT_APP_PORT,
		MAX_PORT_SCAN,
	);
	const apiPort = await findAvailablePort(appPort + 1, MAX_PORT_SCAN);
	const appUrl = buildLocalUrl(appPort);
	const apiUrl = buildLocalUrl(apiPort);

	if (requestedAppPort && appPort !== requestedAppPort) {
		console.log(
			`[dev] Port ${requestedAppPort} is unavailable, starting Vite on ${appUrl}.`,
		);
	} else {
		console.log(`[dev] Starting Vite on ${appUrl}.`);
	}

	console.log(`[dev] Starting Nitro API server on ${apiUrl}.`);

	const children = [
		spawn(resolveBin("vite"), ["--host", "0.0.0.0", "--port", String(appPort)], {
			cwd: process.cwd(),
			stdio: "inherit",
			env: {
				...process.env,
				PORT: String(appPort),
				DEV_BACKEND_URL: apiUrl,
			},
		}),
		spawn(resolveBin("nitro"), ["dev", "--port", String(apiPort)], {
			cwd: process.cwd(),
			stdio: "inherit",
			env: {
				...process.env,
				PORT: String(apiPort),
				SERVER_URL: appUrl,
				BETTER_AUTH_URL: appUrl,
			},
		}),
	];

	let exited = false;
	const shutdown = (signal: NodeJS.Signals) => {
		if (exited) {
			return;
		}

		exited = true;
		for (const child of children) {
			forwardSignal(child, signal);
		}
	};

	for (const signal of ["SIGINT", "SIGTERM"] as const) {
		process.on(signal, () => shutdown(signal));
	}

	for (const child of children) {
		child.on("exit", (code, signal) => {
			if (exited) {
				return;
			}

			exited = true;
			for (const sibling of children) {
				if (sibling !== child) {
					forwardSignal(sibling, "SIGTERM");
				}
			}

			if (signal) {
				process.kill(process.pid, signal);
				return;
			}

			process.exit(code ?? 0);
		});
	}
}

await main();
