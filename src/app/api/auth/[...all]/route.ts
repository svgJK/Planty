import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/server/auth";

// Rate limiting applies to requests through this handler, so sign-in forms must use it.
export const { GET, POST } = toNextJsHandler((request: Request) => getAuth().handler(request));
