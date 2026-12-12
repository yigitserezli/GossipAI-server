import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/app-error";
import { extractSessionContext } from "./session-context";
import { authService } from "./auth.service";
import { aiConsentService } from "./ai-consent.service";
import { modelTrainingConsentService } from "./model-training-consent.service";
import { googleOAuthService } from "./google-oauth.service";

export const appleSignIn: RequestHandler = async (req, res) => {
  const result = await authService.loginWithApple(req.body, extractSessionContext(req));
  res.status(200).json(result);
};

export const register: RequestHandler = async (req, res) => {
    const result = await authService.register(req.body, extractSessionContext(req));
    res.status(201).json(result);
};

export const login: RequestHandler = async (req, res) => {
    const result = await authService.login(req.body, extractSessionContext(req));
    res.status(200).json(result);
};

export const googleStart: RequestHandler = (req, res) => {
  const returnTo = typeof req.query.returnTo === "string" ? req.query.returnTo : "";
  res.redirect(302, googleOAuthService.createAuthorizationUrl(returnTo));
};

export const googleCallback: RequestHandler = async (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const state = typeof req.query.state === "string" ? req.query.state : "";
  if (!code || !state) {
    throw new AppError("Google did not return an authorization code.", 400, undefined, "INVALID_GOOGLE_CALLBACK");
  }

  const result = await googleOAuthService.completeAuthorization(code, state);
  const grant = await authService.createGoogleLoginGrant(result.identity);
  const redirect = new URL(result.returnTo);
  redirect.searchParams.set("oauthGrant", grant);
  res.redirect(302, redirect.toString());
};

export const googleExchange: RequestHandler = async (req, res) => {
  const result = await authService.exchangeGoogleLoginGrant(req.body.grant, extractSessionContext(req));
  res.status(200).json(result);
};

export const linkGoogleAccount: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  await authService.linkGoogleAccount(req.user, req.body.grant);
  res.status(204).send();
};

export const completeGoogleRegistration: RequestHandler = async (req, res) => {
  const result = await authService.completeGoogleRegistration(req.body, extractSessionContext(req));
  res.status(201).json(result);
};

export const refresh: RequestHandler = async (req, res) => {
    const result = await authService.refresh(req.body.refreshToken, extractSessionContext(req));
    res.status(200).json(result);
};

export const logout: RequestHandler = async (req, res) => {
    await authService.logout(req.body);
    res.status(204).send();
};

export const deleteAccount: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  await authService.deleteAccount(req.user, req.body.password);
  res.status(204).send();
};

export const me: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const user = await authService.getMe(req.user);
  res.status(200).json({ user });
};

export const updateLanguage: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const user = await authService.updatePreferredLanguage(req.user, req.body.language);
  res.status(200).json({ user });
};

export const getAiConsent: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const [state, training] = await Promise.all([
    aiConsentService.getState(req.user.id),
    modelTrainingConsentService.getState(req.user.id),
  ]);
  res.status(200).json({ data: { ...state, training } });
};

export const updateModelTrainingConsent: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const training = await modelTrainingConsentService.record(req.user.id, req.body.allow, req.body.policyVersion);
  res.status(200).json({ data: training });
};

export const updateAiConsent: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Authentication required.", 401, undefined, "AUTH_REQUIRED");
  }

  const state = await aiConsentService.record(req.user.id, req.body.action, req.body.policyVersion);
  res.status(200).json({ data: state });
};

export const verifyAdminPasscode: RequestHandler = async (req, res) => {
  const sessionContext = extractSessionContext(req);
  await authService.verifyAdminPasscode(req.user ?? null, req.body, {
    ipAddress: sessionContext.ipAddress,
  });
  res.status(200).json({ valid: true });
};

export const forgotPassword: RequestHandler = async (req, res) => {
  await authService.forgotPassword(req.body.email);
  // Always 200 to prevent email enumeration
  res.status(200).json({ message: "If this email is registered, a reset link has been sent." });
};

export const resetPassword: RequestHandler = async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.status(200).json({ message: "Password updated successfully." });
};
