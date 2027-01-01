import { requireEnv } from "./require-env.js";

export const CLIENT_ORIGIN = requireEnv(process.env.CLIENT_ORIGIN, 'CLIENT_ORIGIN');