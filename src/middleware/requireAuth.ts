import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import type { Auth } from "../lib/auth.js";
import { ApiError } from "./errorHandler.js";

export interface SessionUser {
  id: string;
  role?: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

export function requireAuth(auth: Auth) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session) {
      next(new ApiError(401, "Authentication required"));
      return;
    }

    req.user = { id: session.user.id, role: session.user.role };
    next();
  };
}
