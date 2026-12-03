// Sustituto de node:url.
export const fileURLToPath = u => decodeURIComponent(new URL(u).pathname);
export default { fileURLToPath };
