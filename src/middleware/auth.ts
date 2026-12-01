import { createHmac, timingSafeEqual } from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { assertActorCanChangeReservation } from "../services/reservation.service";
import { AppError } from "../types/reservation";

const TOKEN_TTL_SECONDS: number = 60 * 60 * 8;

export function signAccessToken(userId: string): string {
  const header: string = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload: string = base64url(
    JSON.stringify({
      sub: userId,
      exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
    }),
  );
  const signature: string = sign(`${header}.${payload}`);
  return `${header}.${payload}.${signature}`;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  req.userId = bearerUserId(req);
  next();
}

export async function requireReservationOwner(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const actorUserId: string = bearerUserId(req);
  req.userId = actorUserId;
  const reservationId: string | string[] | undefined = req.params.id;
  if (typeof reservationId !== "string") {
    throw new AppError(400, "VALIDATION_ERROR", "id must be a non-empty string.");
  }
  await assertActorCanChangeReservation(reservationId, actorUserId);
  next();
}

export function authenticatedUserId(req: Request): string {
  if (typeof req.userId !== "string" || req.userId.trim().length === 0) {
    throw new AppError(401, "UNAUTHORIZED", "A bearer token is required.");
  }
  return req.userId;
}

function bearerUserId(req: Request): string {
  const header: string = req.header("authorization") ?? "";
  const match: RegExpExecArray | null = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(
    header,
  );
  if (match === null) {
    throw new AppError(401, "UNAUTHORIZED", "A bearer token is required.");
  }
  return verifyAccessToken(match[1]);
}

function verifyAccessToken(token: string): string {
  const parts: string[] = token.split(".");
  if (parts.length !== 3) {
    throw new AppError(401, "UNAUTHORIZED", "The bearer token is invalid.");
  }
  const signed: string = `${parts[0]}.${parts[1]}`;
  const expected: Buffer = Buffer.from(sign(signed));
  const actual: Buffer = Buffer.from(parts[2]);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new AppError(401, "UNAUTHORIZED", "The bearer token is invalid.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    throw new AppError(401, "UNAUTHORIZED", "The bearer token is invalid.");
  }
  if (parsed === null || typeof parsed !== "object") {
    throw new AppError(401, "UNAUTHORIZED", "The bearer token is invalid.");
  }
  const record: Record<string, unknown> = parsed as Record<string, unknown>;
  if (typeof record.sub !== "string" || record.sub.trim().length === 0) {
    throw new AppError(401, "UNAUTHORIZED", "The bearer token is invalid.");
  }
  if (typeof record.exp !== "number" || record.exp < Math.floor(Date.now() / 1000)) {
    throw new AppError(401, "UNAUTHORIZED", "The bearer token is expired.");
  }
  return record.sub;
}

function sign(value: string): string {
  return createHmac("sha256", jwtSecret()).update(value).digest("base64url");
}

function jwtSecret(): string {
  const configured: string | undefined = process.env.JWT_SECRET;
  if (configured === undefined || configured.trim().length < 16) {
    throw new AppError(500, "SERVER_CONFIG", "JWT_SECRET is not configured.");
  }
  return configured;
}

function base64url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}
