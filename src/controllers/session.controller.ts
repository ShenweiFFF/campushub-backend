import { Request, Response } from "express";
import { signAccessToken } from "../middleware/auth";
import { AppError } from "../types/reservation";

export async function postSession(req: Request, res: Response): Promise<void> {
  if (req.body === null || typeof req.body !== "object" || Array.isArray(req.body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object.");
  }
  const userId: unknown = (req.body as Record<string, unknown>).userId;
  if (typeof userId !== "string" || userId.trim().length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "userId must be a non-empty string.");
  }
  const normalized: string = userId.trim();
  res.status(200).json({ token: signAccessToken(normalized), userId: normalized });
}
