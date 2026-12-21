import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/app-error";
import { adminService } from "./admin.service";

export const listAdminUsers: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const users = await adminService.listUsers(req.user);
  res.status(200).json({ data: users });
};

export const listAdminDevices: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const devices = await adminService.listDevices(req.user);
  res.status(200).json({ data: devices });
};

export const listAdminSupportTickets: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const tickets = await adminService.listSupportTickets(req.user);
  res.status(200).json({ data: tickets });
};

const updatePlanBodySchema = z.object({
  plan: z.enum(["basic", "premium"]),
});

export const updateUserPlan: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const { plan } = updatePlanBodySchema.parse(req.body);
  const userId = String(req.params.id);

  const user = await adminService.updateUserPlan(req.user, userId, plan);
  res.status(200).json({ data: user });
};

const updateSupportTicketStatusBodySchema = z.object({
  status: z.enum(["open", "in_progress", "resolved"]),
});

export const updateSupportTicketStatus: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const { status } = updateSupportTicketStatusBodySchema.parse(req.body);
  const ticketId = String(req.params.id);

  const ticket = await adminService.updateSupportTicketStatus(req.user, ticketId, status);
  res.status(200).json({ data: ticket });
};

export const listTrainingUsers: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  res.status(200).json({ data: await adminService.listTrainingUsers(req.user) });
};

export const getTrainingConversations: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const userId = z.string().trim().min(1).max(64).parse(req.params.id);
  res.status(200).json({ data: await adminService.getTrainingConversations(req.user, userId) });
};

const translateTrainingMessagesBodySchema = z.object({
  messageIds: z.array(z.string().trim().min(1).max(64)).min(1).max(50),
  targetLang: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(?:-[A-Za-z0-9]{2,8})?$/)
    .default("tr"),
});

export const translateTrainingMessages: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const userId = z.string().trim().min(1).max(64).parse(req.params.id);
  const { messageIds, targetLang } = translateTrainingMessagesBodySchema.parse(req.body);
  res
    .status(200)
    .json({ data: await adminService.translateTrainingMessages(req.user, userId, [...new Set(messageIds)], targetLang) });
};
