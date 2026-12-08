import { NextFunction, Request, Response } from "express";

export function allowClientOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin: string | undefined = req.header("Origin");
  const allowed: string[] = clientOrigins();
  if (origin !== undefined && allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
}

function clientOrigins(): string[] {
  const raw: string = process.env.CLIENT_ORIGIN ?? "";
  return raw
    .split(",")
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item.length > 0);
}
