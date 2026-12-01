import { NextFunction, Request, Response } from "express";

export function sanitizeRequest(req: Request, _res: Response, next: NextFunction): void {
  stripOperators(req.body);
  stripOperators(req.query);
  stripOperators(req.params);
  next();
}

function stripOperators(value: unknown): void {
  if (value === null || typeof value !== "object") {
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      stripOperators(item);
    }
    return;
  }

  const record: Record<string, unknown> = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete record[key];
      continue;
    }
    stripOperators(record[key]);
  }
}
