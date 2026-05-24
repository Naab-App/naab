import type { Id } from "../_generated/dataModel";
import { normaliseImageContentType } from "../model/storage";

const IMAGE_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function imageExtension(contentType: string): string {
  const normalized = normaliseImageContentType(contentType);
  return normalized ? (IMAGE_EXT[normalized] ?? "") : "";
}

function clinicKey(
  clinicId: Id<"clinics">,
  path: string,
  contentType?: string,
): string {
  const base = `clinics/${clinicId}/${path}/${crypto.randomUUID()}`;
  return contentType === undefined ? base : `${base}${imageExtension(contentType)}`;
}

function patientAttachmentPrefix(
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
): string {
  return `clinics/${clinicId}/patients/${patientId}/attachments/`;
}

export function buildUserAvatarKey(
  clinicId: Id<"clinics">,
  userId: Id<"users">,
  contentType: string,
): string {
  return clinicKey(clinicId, `users/${userId}/avatar`, contentType);
}

export function buildClinicLogoKey(
  clinicId: Id<"clinics">,
  contentType: string,
): string {
  return clinicKey(clinicId, "brand/logo", contentType);
}

export function buildPatientPhotoKey(
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
  contentType: string,
): string {
  return clinicKey(clinicId, `patients/${patientId}/profile-photo`, contentType);
}

export function buildStockImageKey(
  clinicId: Id<"clinics">,
  contentType: string,
): string {
  return clinicKey(clinicId, "stock/images", contentType);
}

export function buildPatientAttachmentKey(
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
): string {
  return `${patientAttachmentPrefix(clinicId, patientId)}${crypto.randomUUID()}`;
}

export function isPatientAttachmentStorageKey(
  storageId: string,
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
): boolean {
  return storageId.startsWith(patientAttachmentPrefix(clinicId, patientId));
}

export function buildBugReportReplayKey(clinicId: Id<"clinics">): string {
  return clinicKey(clinicId, "bug-replays");
}

export function buildGoogleAvatarImportKey(userId: Id<"users">): string {
  return `users/${userId}/google-avatar/${crypto.randomUUID()}`;
}
