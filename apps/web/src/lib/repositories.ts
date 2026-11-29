import "server-only";

import type { AppRepositories } from "@mealhrs/contracts";
import { createHttpRepositories } from "./http-repositories";

// The one application-level composition point. Server-rendered routes invoke the
// integrated Next.js server service directly; no separate API deployment exists.
export const repositories: AppRepositories = createHttpRepositories();
