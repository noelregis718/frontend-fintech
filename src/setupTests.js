import '@testing-library/jest-dom';
import './testPolyfills.js';

let server;

beforeAll(async () => {
	if (!server) {
		try {
			const mod = await import('./mocks/server.js');
			server = mod.server;
		} catch (error) {
			console.warn('MSW server initialization skipped:', error);
		}
	}

	if (server?.listen) {
		server.listen();
	}
});

afterEach(() => {
	if (server?.resetHandlers) {
		server.resetHandlers();
	}
});

afterAll(() => {
	if (server?.close) {
		server.close();
	}
});


