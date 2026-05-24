import { v } from 'convex/values';

export const currentUserValidator = v.object({
  _id: v.id('users'),
  _creationTime: v.number(),
  name: v.optional(v.string()),
  image: v.optional(v.string()),
  imageStorageId: v.optional(v.string()),
  email: v.optional(v.string()),
  emailVerificationTime: v.optional(v.number()),
  phone: v.optional(v.string()),
  phoneVerificationTime: v.optional(v.number()),
  isAnonymous: v.optional(v.boolean()),
  isSuperAdmin: v.optional(v.boolean()),
  firstName: v.optional(v.string()),
  lastName: v.optional(v.string()),
  activeClinicId: v.optional(v.id('clinics')),
  lastSeenAt: v.optional(v.number()),
  notificationsReadAt: v.optional(v.number()),
  archivedAt: v.optional(v.number()),
  archivedByUserId: v.optional(v.id('users')),
  archiveReason: v.optional(v.string())
});

export const authAccountValidator = v.object({
  providerId: v.string(),
  providerAccountId: v.string()
});
