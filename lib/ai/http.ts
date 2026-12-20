import type { z } from "zod";

import { readJsonBody } from "@/lib/api/response";

/** Reads and validates a JSON body with a hard size cap, before anything else is spent on it. */
export function readBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  return readJsonBody(request, schema);
}
