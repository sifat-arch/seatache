import app from "./app.js";
import config from "./app/config/index.js";
import { startBookingExpiryCron, stopBookingExpiryCron } from "./app/lib/cron.js";
import { prisma } from "./app/lib/prisma.js";

const server = app.listen(config.port, () => {
	console.log(
		`SeatLagbe API listening on http://localhost:${config.port} (${config.node_env})`,
	);
});

startBookingExpiryCron();

let shuttingDown = false;

const shutdown = (signal: string) => {
	if (shuttingDown) return;
	shuttingDown = true;
	console.log(`Received ${signal}. Shutting down gracefully...`);
	stopBookingExpiryCron();

	const forceExitTimer = setTimeout(() => {
		console.error("Forced shutdown after timeout.");
		process.exit(1);
	}, 10_000);
	forceExitTimer.unref();

	server.close(async (error) => {
		if (error) {
			console.error("Error while closing HTTP server", error);
		}
		try {
			await prisma.$disconnect();
		} catch (disconnectError) {
			console.error("Error while disconnecting Prisma", disconnectError);
		} finally {
			clearTimeout(forceExitTimer);
			process.exit(error ? 1 : 0);
		}
	});
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
