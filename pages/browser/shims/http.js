export const servers = [];

function createServer(...args) {
  const server = {
    handler: args[args.length - 1],
    listeners: {},
    on(name, listener) { (server.listeners[name] ||= []).push(listener); return server; },
    once() { return server; },
    listen(...rest) {
      const callback = rest[rest.length - 1];
      if (typeof callback === 'function') queueMicrotask(callback);
      return server;
    },
  };
  servers.push(server);
  return server;
}

export default { createServer };
