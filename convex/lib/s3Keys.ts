import type { Id } from "../_generated/dataModel";
import {
  normaliseImageContentType,
} from "../model/storage";

export function extensionForImageContentType(contentType: string): string {
  const normalized = normaliseImageContentType(contentType);
  switch (normalized) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/gif":
      return ".gif";
    default:
      return "";
  }
}

export function randomObjectId(): string {
  return crypto.randomUUID();
}

export function buildUserAvatarKey(
  clinicId: Id<"clinics">,
  userId: Id<"users">,
  contentType: string,
): string {
  const ext = extensionForImageContentType(contentType);
  return `clinics/${clinicId}/users/${userId}/avatar/${randomObjectId()}${ext}`;
}

export function buildClinicLogoKey(
  clinicId: Id<"clinics">,
  contentType: string,
): string {
  const ext = extensionForImageContentType(contentType);
  return `clinics/${clinicId}/brand/logo/${randomObjectId()}${ext}`;
}

export function buildPatientPhotoKey(
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
  contentType: string,
): string {
  const ext = extensionForImageContentType(contentType);
  return `clinics/${clinicId}/patients/${patientId}/profile-photo/${randomObjectId()}${ext}`;
}

export function buildStockImageKey(
  clinicId: Id<"clinics">,
  contentType: string,
): string {
  const ext = extensionForImageContentType(contentType);
  return `clinics/${clinicId}/stock/images/${randomObjectId()}${ext}`;
}

export function buildPatientAttachmentKey(
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
): string {
  return `clinics/${clinicId}/patients/${patientId}/attachments/${randomObjectId()}`;
}

export function buildBugReportReplayKey(clinicId: Id<"clinics">): string {
  return `clinics/${clinicId}/bug-replays/${randomObjectId()}`;
}

export function buildExportJobObjectKey(
  clinicId: Id<"clinics">,
  exportJobId: Id<"exportJobs">,
  fileName: string,
): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]+/g, "_");
  return `clinics/${clinicId}/exports/${exportJobId}/${safeName}`;
}

export function buildGoogleAvatarImportKey(userId: Id<"users">): string {
  return `users/${userId}/google-avatar/${randomObjectId()}`;
}
