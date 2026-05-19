import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import { IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL } from '../convex/lib/s3';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest
} from './helpers';

function storageKey(fileName: string): string {
  return `tests/${crypto.randomUUID()}/${fileName}`;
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
    const firstStorageId = storageKey('first-avatar.png');
    const secondStorageId = storageKey('second-avatar.png');

    const firstUpload = await owner.authed.action(
      api.uploads.saveCurrentUserAvatar,
      {
        clinicId,
        storageId: firstStorageId
      }
    );

    expect(firstUpload.imageUrl).toBeTypeOf('string');
    expect(firstUpload.storageId).toBe(firstStorageId);

    const currentUserAfterFirstUpload = await owner.authed.query(
      api.users.getCurrentUser,
      {}
    );

    expect(currentUserAfterFirstUpload?.image).toBe(firstUpload.imageUrl);
    expect(currentUserAfterFirstUpload?.imageStorageId).toBe(firstStorageId);

    const secondUpload = await owner.authed.action(
      api.uploads.saveCurrentUserAvatar,
      {
        clinicId,
        storageId: secondStorageId
      }
    );

    const currentUserAfterSecondUpload = await owner.authed.query(
      api.users.getCurrentUser,
      {}
    );

    expect(secondUpload.imageUrl).toBeTypeOf('string');
    expect(currentUserAfterSecondUpload?.image).toBe(secondUpload.imageUrl);
    expect(currentUserAfterSecondUpload?.imageStorageId).toBe(secondStorageId);
  });
});

describe('uploads - clinic logo', () => {
  test('owner can save and remove a clinic logo', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const storageId = storageKey('clinic-logo.png');

    const savedLogo = await owner.authed.action(api.uploads.saveClinicLogo, {
      clinicId,
      storageId
    });
    expect(savedLogo.logoUrl).toBeTypeOf('string');

    const clinicAfterSave = await owner.authed.query(api.clinics.get, {
      clinicId
    });
    expect(clinicAfterSave.logo).toBe(savedLogo.logoUrl);
    expect(clinicAfterSave.logoStorageId).toBe(storageId);

    await owner.authed.action(api.uploads.removeClinicLogo, { clinicId });

    const clinicAfterRemove = await owner.authed.query(api.clinics.get, {
      clinicId
    });

    expect(clinicAfterRemove.logo).toBeUndefined();
    expect(clinicAfterRemove.logoStorageId).toBeUndefined();
  });

  test('non-owner cannot save a clinic logo', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const admin = await createAuthedUser(t, {
      email: 'admin-uploader@example.com',
      name: 'Admin Uploader'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);
    const storageId = storageKey('blocked-clinic-logo.png');

    await t.run(async (ctx) => {
      await ctx.db.insert('clinicMembers', {
        userId: admin.userId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await admin.authed.action(api.uploads.saveClinicLogo, {
        clinicId,
        storageId
      });
      throw new Error('expected clinic logo upload to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
  });
});

describe('uploads - patient photo', () => {
  test('saves and removes a patient photo via S3 object keys', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Photo Patient'
    });
    const storageId = storageKey('patient-photo.jpg');

    const savedPhoto = await owner.authed.action(api.uploads.savePatientPhoto, {
      clinicId,
      patientId: patient.id,
      storageId
    });

    expect(savedPhoto.photoUrl).toBeTypeOf('string');
    expect(savedPhoto.storageId).toBe(storageId);

    const patientRowAfterSave = await t.run(async (ctx) => {
      return await ctx.db.get(patient.id);
    });

    expect(patientRowAfterSave?.photoUrl).toBe(savedPhoto.photoUrl);
    expect(patientRowAfterSave?.photoStorageId).toBe(storageId);

    await owner.authed.action(api.uploads.removePatientPhoto, {
      clinicId,
      patientId: patient.id
    });

    const patientRowAfterRemove = await t.run(async (ctx) => {
      return await ctx.db.get(patient.id);
    });

    expect(patientRowAfterRemove?.photoUrl).toBeUndefined();
    expect(patientRowAfterRemove?.photoStorageId).toBeUndefined();
  });
});

describe('patientAttachments', () => {
  test('lists newest attachments first', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Attachment Patient'
    });
    const firstStorageId = storageKey('first-attachment.png');
    const secondStorageId = storageKey('second-attachment.png');

    const firstAttachment = await owner.authed.action(
      api.patientAttachments.confirmUpload,
      {
        clinicId,
        patientId: patient.id,
        storageId: firstStorageId,
        fileName: 'first.png'
      }
    );
    const secondAttachment = await owner.authed.action(
      api.patientAttachments.confirmUpload,
      {
        clinicId,
        patientId: patient.id,
        storageId: secondStorageId,
        fileName: 'second.png'
      }
    );
    await t.run(async (ctx) => {
      await ctx.db.patch(firstAttachment.id, {
        createdAt: 1,
        updatedAt: 1
      });
      await ctx.db.patch(secondAttachment.id, {
        createdAt: 2,
        updatedAt: 2
      });
    });

    const listedAttachments = await owner.authed.query(
      api.patientAttachments.listForPatient,
      {
        clinicId,
        patientId: patient.id
      }
    );

    expect(listedAttachments.map((attachment) => attachment.id)).toEqual([
      secondAttachment.id,
      firstAttachment.id
    ]);
  });

  test('confirms an uploaded file and soft-deletes it on removal', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Attachment Patient'
    });
    const storageId = storageKey('attachment-payload.pdf');

    const createdAttachment = await owner.authed.action(
      api.patientAttachments.confirmUpload,
      {
        clinicId,
        patientId: patient.id,
        storageId,
        fileName: 'treatment-plan.pdf'
      }
    );

    expect(createdAttachment.id).toBeTypeOf('string');
    expect(createdAttachment.key).toBe(storageId);
    expect(createdAttachment.url).toBeTypeOf('string');
    expect(createdAttachment.size).toBeGreaterThan(0);

    const listAfterCreate = await owner.authed.query(
      api.patientAttachments.listForPatient,
      {
        clinicId,
        patientId: patient.id
      }
    );
    expect(listAfterCreate).toHaveLength(1);

    await owner.authed.mutation(api.patientAttachments.remove, {
      clinicId,
      attachmentId: createdAttachment.id
    });

    const listAfterRemove = await owner.authed.query(
      api.patientAttachments.listForPatient,
      {
        clinicId,
        patientId: patient.id
      }
    );

    expect(listAfterRemove).toHaveLength(0);
  });
});

describe('stockItems - images', () => {
  test('generates immutable cache headers for stock image uploads', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const upload = await owner.authed.action(
      api.stockItems.generateUploadUrlForActiveClinic,
      {
        contentType: 'image/webp'
      }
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

    const { stockItemId } = await owner.authed.mutation(
      api.stockItems.createForActiveClinic,
      {
        name: 'Imaging Tray',
        imageStorageId: firstStorageId
      }
    );

    const listAfterCreate = await owner.authed.query(
      api.stockItems.listPageForActiveClinic,
      {}
    );
    const createdItem = listAfterCreate.data.find(
      (item) => item.id === stockItemId
    );
    expect(createdItem?.imageStorageId).toBe(firstStorageId);
    expect(createdItem?.imageUrl).toBeTypeOf('string');

    await owner.authed.mutation(api.stockItems.updateForActiveClinic, {
      stockItemId,
      imageStorageId: secondStorageId
    });

    const detailAfterUpdate = await owner.authed.query(
      api.stockItems.getForActiveClinic,
      {
        stockItemId
      }
    );

    expect(detailAfterUpdate.imageStorageId).toBe(secondStorageId);
    expect(detailAfterUpdate.imageUrl).toBeTypeOf('string');

    await owner.authed.mutation(api.stockItems.removeForActiveClinic, {
      stockItemId
    });
  });
});
