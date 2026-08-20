import type { RequestHandler } from "express";

declare module "express-session" {
  interface SessionData {
    staff?: {
      username: string;
      role: "staff";
      accessMode?: "credential" | "demo";
    };
  }
}

export const requireStaff: RequestHandler = (req, res, next) => {
  if (!req.session.staff || req.session.staff.role !== "staff") {
    return res.status(401).json({ message: "Staff authentication is required." });
  }
  next();
};

export function getStaffActor(req: Parameters<RequestHandler>[0]) {
  return req.session.staff?.username ?? "Unknown staff member";
}