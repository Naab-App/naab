import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import { IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL } from '../convex/lib/s3';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

const storageKey = (fileName: string) =>
  `tests/${crypto.randomUUID()}/${fileName}`;

const getPatient = (t: T, patientId: Id<'patients'>) =>
  t.run((ctx) => ctx.db.get(patientId));

async function createPatient(
  owner: Owner,
  clinicId: Id<'clinics'>,
  fullName: string
) {
  return owner.authed.mutation(api.patients.create, { clinicId, fullName });
}

describe('uploads - current user avatar', () => {
  test('generates immutable cache headers for image uploads', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const upload = await owner.authed.action(api.uploads.generateUploadUrl, {
      clinicId,
      category: 'user-avatar',
      contentType: 'image/png'
    });
    expect(upload.uploadHeaders).toEqual({
      'Content-Type': 'image/png',
      'Cache-Control': IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL
    });
  });

  test('replaces the current user avatar with S3 object keys', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const firstId = storageKey('first-avatar.png');
    const secondId = storageKey('second-avatar.png');
    const first = await owner.authed.action(api.uploads.saveCurrentUserAvatar, {
      clinicId,
      storageId: firstId
    });
    expect(first).toMatchObject({
      imageUrl: expect.any(String),
      storageId: firstId
    });
    let user = await owner.authed.query(api.users.getCurrentUser, {});
    expect(user).toMatchObject({
      image: first.imageUrl,
      imageStorageId: firstId
    });
    const second = await owner.authed.action(api.uploads.saveCurrentUserAvatar, {
      clinicId,
      storageId: secondId
    });
    user = await owner.authed.query(api.users.getCurrentUser, {});
    expect(second.imageUrl).toBeTypeOf('string');
    expect(user).toMatchObject({
      image: second.imageUrl,
      imageStorageId: secondId
    });
  });
});

describe('uploads - clinic logo', () => {
  test('owner can save and remove a clinic logo', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const storageId = storageKey('clinic-logo.png');
    const saved = await owner.authed.action(api.uploads.saveClinicLogo, {
      clinicId,
      storageId
    });
    expect(saved.logoUrl).toBeTypeOf('string');
    let clinic = await owner.authed.query(api.clinics.get, { clinicId });
    expect(clinic).toMatchObject({
      logo: saved.logoUrl,
      logoStorageId: storageId
    });
    await owner.authed.action(api.uploads.removeClinicLogo, { clinicId });
    clinic = await owner.authed.query(api.clinics.get, { clinicId });
    expect(clinic.logo).toBeUndefined();
    expect(clinic.logoStorageId).toBeUndefined();
  });

  test('non-owner cannot save a clinic logo', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const [admin, adminRoleId] = await Promise.all([
      createAuthedUser(t, {
        email: 'admin-uploader@example.com',
        name: 'Admin Uploader'
      }),
      getSystemRoleId(t, SYSTEM_ROLES.ADMIN)
    ]);
    await t.run((ctx) =>
      ctx.db.insert('clinicMembers', {
        userId: admin.userId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: Date.now()
      })
    );
    await expectRejectedWithCode(
      admin.authed.action(api.uploads.saveClinicLogo, {
        clinicId,
        storageId: storageKey('blocked-clinic-logo.png')
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });
});

describe('uploads - patient photo', () => {
  test('saves and removes a patient photo via S3 object keys', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await createPatient(owner, clinicId, 'Photo Patient');
    const storageId = storageKey('patient-photo.jpg');
    const saved = await owner.authed.action(api.uploads.savePatientPhoto, {
      clinicId,
      patientId: patient.id,
      storageId
    });
    expect(saved).toMatchObject({
      photoUrl: expect.any(String),
      storageId
    });
    let row = await getPatient(t, patient.id);
    expect(row).toMatchObject({
      photoUrl: saved.photoUrl,
      photoStorageId: storageId
    });
    await owner.authed.action(api.uploads.removePatientPhoto, {
      clinicId,
      patientId: patient.id
    });
    row = await getPatient(t, patient.id);
    expect(row?.photoUrl).toBeUndefined();
    expect(row?.photoStorageId).toBeUndefined();
  });
});

describe('patientAttachments', () => {
  test('lists newest attachments first', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await createPatient(owner, clinicId, 'Attachment Patient');
    const [first, second] = await Promise.all([
      owner.authed.action(api.patientAttachments.confirmUpload, {
        clinicId,
        patientId: patient.id,
        storageId: storageKey('first-attachment.png'),
        fileName: 'first.png'
      }),
      owner.authed.action(api.patientAttachments.confirmUpload, {
        clinicId,
        patientId: patient.id,
        storageId: storageKey('second-attachment.png'),
        fileName: 'second.png'
      })
    ]);
    await t.run(async (ctx) => {
      await ctx.db.patch(first.id, { createdAt: 1, updatedAt: 1 });
      await ctx.db.patch(second.id, { createdAt: 2, updatedAt: 2 });
    });
    const listed = await owner.authed.query(
      api.patientAttachments.listForPatient,
      { clinicId, patientId: patient.id }
    );
    expect(listed.map((attachment) => attachment.id)).toEqual([
      second.id,
      first.id
    ]);
  });

  test('confirms an uploaded file and soft-deletes it on removal', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await createPatient(owner, clinicId, 'Attachment Patient');
    const storageId = storageKey('attachment-payload.pdf');
    const attachment = await owner.authed.action(
      api.patientAttachments.confirmUpload,
      {
        clinicId,
        patientId: patient.id,
        storageId,
        fileName: 'treatment-plan.pdf'
      }
    );
    expect(attachment).toMatchObject({
      id: expect.any(String),
      key: storageId,
      url: expect.any(String)
    });
    expect(attachment.size).toBeGreaterThan(0);
    const listArgs = { clinicId, patientId: patient.id };
    expect(
      await owner.authed.query(api.patientAttachments.listForPatient, listArgs)
    ).toHaveLength(1);
    await owner.authed.mutation(api.patientAttachments.remove, {
      clinicId,
      attachmentId: attachment.id
    });
    expect(
      await owner.authed.query(api.patientAttachments.listForPatient, listArgs)
    ).toHaveLength(0);
  });
});

describe('stockItems - images', () => {
  test('generates immutable cache headers for stock image uploads', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);
    const upload = await owner.authed.action(
      api.stockItems.generateUploadUrlForActiveClinic,
      { contentType: 'image/webp' }
    );
    expect(upload.uploadHeaders).toEqual({
      'Content-Type': 'image/webp',
      'Cache-Control': IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL
    });
  });

  test('stores image urls from S3 object keys', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);
    const firstStorageId = storageKey('stock-image-1.webp');
    const secondStorageId = storageKey('stock-image-2.webp');
    const created = await owner.authed.mutation(
      api.stockItems.createForActiveClinic,
      { name: 'Imaging Tray', imageStorageId: firstStorageId }
    );
    expect(created).toMatchObject({
      imageStorageId: firstStorageId,
      imageUrl: expect.any(String)
    });
    const updated = await owner.authed.mutation(
      api.stockItems.updateForActiveClinic,
      { stockItemId: created.id, imageStorageId: secondStorageId }
    );
    expect(updated).toMatchObject({
      imageStorageId: secondStorageId,
      imageUrl: expect.any(String)
    });
  });
});
