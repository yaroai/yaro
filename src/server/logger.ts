type LogContext = Record<string, unknown>;

function writeLog(level: "error" | "info", event: string, context: LogContext) {
	const entry = {
		event,
		level,
		service: "yaro-server",
		timestamp: new Date().toISOString(),
		...context,
	};

	const line = JSON.stringify(entry);

	if (level === "error") {
		console.error(line);
		return;
	}

	console.info(line);
}

export const logger = {
	error(event: string, context: LogContext = {}) {
		writeLog("error", event, context);
	},
	info(event: string, context: LogContext = {}) {
		writeLog("info", event, context);
	},
};
