import { v } from "convex/values";
import type { FunctionReference } from "convex/server";
import { internal } from "../_generated/api";
import type { Doc, Id, TableNames } from "../_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "../_generated/server";
import {
  EXPORT_JOB_DURATIONS,
  EXPORT_JOB_ENTITY_TYPES,
  EXPORT_JOB_FORMATS,
  PAYMENT_METHODS,
  PRESCRIPTION_STATUSES,
  VISIT_STATUSES,
} from "../lib/clinical";
import { PERMISSIONS, SYSTEM_ROLES } from "../lib/rbac/constants";
import { putObjectBytes, safeDeleteObject } from "../lib/s3";
import { createBranchPublicId } from "../model/branches";
import { appendLedgerEntry } from "../model/billing/ledger";
import { allocateUniqueInvoiceCode } from "../model/billing/invoices";
import {
  recomputeInvoice,
  recomputePatient,
  recomputeVisit,
} from "../model/billing/recompute";
import { ensureRbacSeeded } from "../model/authz/rbacSeed";
import { getSystemRoleIdByName } from "../model/authz/roles";
import {
  DEFAULT_INVITED_DENTIST_COMMISSION_RATE,
  DEFAULT_OWNER_DENTIST_COMMISSION_RATE,
  insertDefaultDentistForMember,
} from "../model/dentistProfile";
import { adjustBranchStock } from "../model/inventory/stock";
import { createNotification } from "../model/notifications";
import { buildPatientSearchText } from "../model/patientSearch";
import { refreshStaffMemberSearchText } from "../model/staffSearch";
import { activateClinicPlan } from "../model/subscriptions";
import { formatUserDisplayName } from "../model/users";

const DEFAULT_DEMO_SLUG = "naab-demo-clinic";
const DEFAULT_DEMO_PASSWORD = "NaabDemo2026!";
const DEMO_CLINIC_NAME = "عيادة ناب التجريبية";
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const DEMO_ATTACHMENT_CONTENT_TYPE = "text/plain;charset=utf-8";
const DEMO_SMOKE_OBJECT = "Naab demo seed storage smoke check";

const roleValidator = v.union(
  v.literal(SYSTEM_ROLES.OWNER),
  v.literal(SYSTEM_ROLES.ADMIN),
  v.literal(SYSTEM_ROLES.DENTIST),
  v.literal(SYSTEM_ROLES.RECEPTIONIST),
);

const demoUserInputValidator = v.object({
  key: v.string(),
  email: v.string(),
  firstName: v.string(),
  lastName: v.string(),
  role: roleValidator,
  userId: v.id("users"),
});

const attachmentUploadValidator = v.object({
  patientId: v.id("patients"),
  storageId: v.string(),
  fileName: v.string(),
  mimeType: v.string(),
  sizeBytes: v.number(),
  notes: v.optional(v.string()),
  uploadedBy: v.id("users"),
  body: v.string(),
});

type DemoStaffRole = (typeof DEMO_USERS)[number]["role"];
type DemoUserKey = (typeof DEMO_USERS)[number]["key"];
type DentistDemoUser = Extract<
  (typeof DEMO_USERS)[number],
  { licenseNumber: string }
>;
type AnyDoc = Pick<Doc<TableNames>, "_id">;
type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;
interface DemoAttachmentUpload {
  patientId: Id<"patients">;
  storageId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  notes?: string;
  uploadedBy: Id<"users">;
  body: string;
}

interface SeededPasswordUser {
  userId: Id<"users">;
  existed: boolean;
}

interface DemoUserSeedInput {
  key: string;
  email: string;
  firstName: string;
  lastName: string;
  role: DemoStaffRole;
  userId: Id<"users">;
}

interface DemoCredential {
  key: string;
  email: string;
  password: string;
  role: DemoStaffRole;
  userId: Id<"users">;
  name: string;
}

interface DemoCoreResult {
  clinicId: Id<"clinics">;
  attachmentUploads: DemoAttachmentUpload[];
  exportJobIdsToProcess: Id<"exportJobs">[];
  credentials: DemoCredential[];
}

interface DemoStorageSnapshot {
  s3StorageIds: string[];
  convexStorageIds: string[];
}

interface DemoSummaryResult {
  clinicName: string | null;
  slug: string | null;
  counts: Awaited<ReturnType<typeof summarize>>;
}

interface DemoSeedResult {
  clinicId: Id<"clinics">;
  slug: string;
  clinicName: string | null;
  credentials: DemoCredential[];
  counts: Awaited<ReturnType<typeof summarize>>;
  message: string;
}

const DEMO_USERS = [
  {
    key: "owner",
    email: "owner.demo@naab.test",
    firstName: "د. ليان",
    lastName: "الخطيب",
    role: SYSTEM_ROLES.OWNER,
    licenseNumber: "D-NAAB-1001",
    specialization: "طب أسنان تجميلي",
    color: "#2563eb",
    commissionRate: DEFAULT_OWNER_DENTIST_COMMISSION_RATE,
  },
  {
    key: "admin",
    email: "admin.demo@naab.test",
    firstName: "د. سامر",
    lastName: "حمدان",
    role: SYSTEM_ROLES.ADMIN,
    licenseNumber: "D-NAAB-1002",
    specialization: "علاج عصب وتركيبات",
    color: "#16a34a",
    commissionRate: DEFAULT_INVITED_DENTIST_COMMISSION_RATE,
  },
  {
    key: "dentist",
    email: "dentist.demo@naab.test",
    firstName: "د. نادين",
    lastName: "مصلح",
    role: SYSTEM_ROLES.DENTIST,
    licenseNumber: "D-NAAB-1003",
    specialization: "تقويم أسنان",
    color: "#dc2626",
    commissionRate: DEFAULT_INVITED_DENTIST_COMMISSION_RATE,
  },
  {
    key: "reception",
    email: "reception.demo@naab.test",
    firstName: "ميرا",
    lastName: "عودة",
    role: SYSTEM_ROLES.RECEPTIONIST,
  },
] as const;

const BRANCHES = [
  {
    name: "الفرع الرئيسي - رام الله",
    code: "MAIN",
    phone: "+97022980001",
    email: "main@naab-demo.test",
    address: "شارع الإرسال، عمارة ناب",
    city: "رام الله",
    country: "فلسطين",
    isMain: true,
  },
  {
    name: "فرع البيرة",
    code: "BIR",
    phone: "+97022980002",
    email: "al-bireh@naab-demo.test",
    address: "شارع القدس",
    city: "البيرة",
    country: "فلسطين",
    isMain: false,
  },
  {
    name: "فرع الخليل",
    code: "HEB",
    phone: "+97022980003",
    email: "hebron@naab-demo.test",
    address: "عين سارة",
    city: "الخليل",
    country: "فلسطين",
    isMain: false,
  },
] as const;

const TREATMENTS = [
  ["فحص أولي شامل", "EXAM", "فحص وتشخيص وخطة علاج", 120, "#2563eb"],
  ["تنظيف وتلميع الأسنان", "CLEAN", "إزالة جير وتلميع", 180, "#0f766e"],
  [
    "حشوة تجميلية أمامية",
    "FILL-A",
    "حشوة كومبوزت للأسنان الأمامية",
    260,
    "#7c3aed",
  ],
  ["حشوة ضرس خلفي", "FILL-P", "حشوة كومبوزت للأسنان الخلفية", 240, "#ea580c"],
  ["علاج عصب قناة واحدة", "RCT1", "علاج عصب سن أمامي", 650, "#dc2626"],
  ["علاج عصب متعدد القنوات", "RCTM", "علاج عصب ضرس", 950, "#b91c1c"],
  ["تلبيسة زيركون", "ZIRC", "تلبيسة زيركون كاملة", 1200, "#0891b2"],
  ["تركيبة مؤقتة", "TEMP", "تاج أو جسر مؤقت", 220, "#4f46e5"],
  ["خلع بسيط", "EXT-S", "خلع سن بسيط", 220, "#be123c"],
  ["خلع جراحي", "EXT-X", "خلع جراحي مع خياطة", 620, "#9f1239"],
  ["تبييض منزلي", "WH-H", "قوالب ومواد تبييض منزلية", 750, "#f59e0b"],
  ["تبييض داخل العيادة", "WH-C", "جلسة تبييض احترافية", 950, "#d97706"],
  ["تقويم شفاف - دفعة", "ALIGN", "دفعة علاج تقويم شفاف", 1800, "#9333ea"],
  ["زراعة سن", "IMPL", "مرحلة جراحية لزراعة سن", 2600, "#047857"],
  ["كشف طوارئ", "ER", "كشف ألم أو كسر طارئ", 150, "#e11d48"],
  ["واقي ليلي", "NIGHT", "قالب واقي ليلي", 420, "#0284c7"],
  ["علاج لثة", "PERIO", "جلسة تنظيف عميق للثة", 520, "#65a30d"],
  ["أشعة بانوراما", "XRAY", "تصوير بانوراما تشخيصي", 100, "#475569"],
] as const;

const ALLERGIES = [
  ["حساسية بنسلين", "يحتاج بديل مضاد حيوي", "danger"],
  ["حساسية لاتكس", "استخدام قفازات خالية من اللاتكس", "danger"],
  ["حساسية مخدر موضعي", "تأكيد النوع قبل التخدير", "danger"],
  ["حساسية أسبرين", "تجنب مسكنات مماثلة", "danger"],
  ["حساسية أيبوبروفين", "اختيار مسكن بديل", "normal"],
  ["ربو", "تجنب الروائح القوية", "normal"],
  ["سكري", "مواعيد صباحية مفضلة", "normal"],
  ["ضغط دم مرتفع", "قياس الضغط قبل الإجراء", "normal"],
  ["مميعات دم", "مراجعة الطبيب قبل الجراحة", "danger"],
  ["حمل", "تجنب الأشعة غير الضرورية", "normal"],
  ["حساسية كلورهيكسيدين", "استخدام غسول بديل", "danger"],
  ["حساسية نيكل", "تجنب التركيبات المحتوية على نيكل", "normal"],
  ["قلق شديد من العلاج", "يحتاج شرح ووقت إضافي", "normal"],
  ["مشاكل قلبية", "مراجعة التاريخ الطبي", "danger"],
  ["حساسية سلفا", "تجنب أدوية السلفا", "danger"],
] as const;

const MEDICINES = [
  ["أموكسيسيلين", "500mg", "فموي", "3 مرات يوميا", "5 أيام", "بعد الطعام"],
  [
    "كليندامايسين",
    "300mg",
    "فموي",
    "3 مرات يوميا",
    "5 أيام",
    "بديل عند حساسية البنسلين",
  ],
  ["أزيثروميسين", "500mg", "فموي", "مرة يوميا", "3 أيام", "حسب التشخيص"],
  ["إيبوبروفين", "400mg", "فموي", "عند اللزوم", "3 أيام", "بعد الطعام"],
  [
    "باراسيتامول",
    "500mg",
    "فموي",
    "كل 6 ساعات عند اللزوم",
    "3 أيام",
    "لا تتجاوز الجرعة اليومية",
  ],
  ["ميترونيدازول", "500mg", "فموي", "مرتين يوميا", "5 أيام", "تجنب الكحول"],
  [
    "كلورهيكسيدين غسول",
    "0.12%",
    "مضمضة",
    "مرتين يوميا",
    "7 أيام",
    "لا يؤكل بعده 30 دقيقة",
  ],
  ["ديكساميثازون", "4mg", "فموي", "مرة يوميا", "يومان", "للتورم حسب الحالة"],
  [
    "أموكسيسيلين/كلافولانيك",
    "625mg",
    "فموي",
    "مرتين يوميا",
    "5 أيام",
    "بعد الطعام",
  ],
  ["نابروكسين", "250mg", "فموي", "مرتين يوميا", "3 أيام", "بعد الطعام"],
  ["ليدوكائين جل", "2%", "موضعي", "عند اللزوم", "يومان", "كمية صغيرة"],
  ["فيتامين C", "500mg", "فموي", "مرة يوميا", "14 يوم", "دعم التئام اللثة"],
  [
    "أوميبرازول",
    "20mg",
    "فموي",
    "مرة صباحا",
    "5 أيام",
    "عند الحاجة مع المسكنات",
  ],
  ["سيتريزين", "10mg", "فموي", "مرة مساء", "5 أيام", "للحساسية البسيطة"],
  ["محلول ملحي", "0.9%", "مضمضة", "3 مرات يوميا", "5 أيام", "دافئ وليس ساخنا"],
] as const;

const STOCK_ITEMS = [
  ["قفازات نيتريل", "علبة", "قفازات فحص خالية من اللاتكس", 25, 12],
  ["كمامات طبية", "علبة", "كمامات للطاقم والمرضى", 30, 10],
  ["إبر تخدير قصيرة", "علبة", "إبر تخدير 30G", 45, 8],
  ["مخدر ليدوكائين", "علبة", "كاربولات تخدير موضعي", 110, 6],
  ["حشوة كومبوزت A2", "حقنة", "مواد حشو تجميلية", 85, 5],
  ["حامض تخريش", "حقنة", "Etching gel", 35, 4],
  ["بوند أسنان", "عبوة", "Dental bonding agent", 120, 3],
  ["خيوط جراحية", "علبة", "خيوط قابلة للامتصاص", 95, 4],
  ["أفلام أشعة", "علبة", "Sensor sleeves", 55, 6],
  ["رؤوس شفط", "كيس", "Disposable suction tips", 40, 10],
  ["أكواب ورقية", "كيس", "أكواب عيادة", 18, 15],
  ["مطهر أسطح", "غالون", "مطهر للأدوات والأسطح", 70, 4],
  ["مبارد عصب", "علبة", "NiTi files assorted", 180, 3],
  ["قوالب تبييض", "مجموعة", "Home whitening trays", 60, 4],
  ["رولات قطن", "كيس", "Dental cotton rolls", 22, 10],
] as const;

const PATIENTS = [
  ["أحمد أبو صالح", "male", false, "1983-03-15", "رام الله"],
  ["سارة أبو صالح", "female", false, "1986-08-22", "رام الله"],
  ["ليان أبو صالح", "female", true, "2016-11-09", "رام الله"],
  ["محمود النجار", "male", false, "1978-01-30", "البيرة"],
  ["ريم النجار", "female", false, "1981-05-18", "البيرة"],
  ["يوسف النجار", "male", true, "2014-02-12", "البيرة"],
  ["تالا النجار", "female", true, "2018-07-04", "البيرة"],
  ["خالد عواد", "male", false, "1990-09-09", "الخليل"],
  ["نورا عواد", "female", false, "1992-12-25", "الخليل"],
  ["منى القاسم", "female", false, "1975-10-02", "رام الله"],
  ["عمر القاسم", "male", false, "1972-04-19", "رام الله"],
  ["جنى القاسم", "female", true, "2012-06-21", "رام الله"],
  ["رائد الشامي", "male", false, "1988-07-13", "نابلس"],
  ["هبة الشامي", "female", false, "1991-03-06", "نابلس"],
  ["فادي مراد", "male", false, "1980-11-17", "بيت لحم"],
  ["دانا مراد", "female", false, "1984-02-28", "بيت لحم"],
  ["كرم مراد", "male", true, "2015-01-11", "بيت لحم"],
  ["نادر بركات", "male", false, "1968-09-14", "الخليل"],
  ["سلمى بركات", "female", false, "1970-12-01", "الخليل"],
  ["مايا خوري", "female", false, "1995-04-07", "رام الله"],
  ["جورج خوري", "male", false, "1993-05-20", "رام الله"],
  ["ليث حمد", "male", false, "2001-01-05", "البيرة"],
  ["فرح حمد", "female", false, "2003-08-18", "البيرة"],
  ["آدم شاهين", "male", true, "2017-09-09", "رام الله"],
  ["نور شاهين", "female", false, "1989-06-30", "رام الله"],
  ["مريم طه", "female", false, "1998-02-02", "الخليل"],
  ["سامي طه", "male", false, "1996-10-10", "الخليل"],
  ["جود زيدان", "male", true, "2019-04-12", "نابلس"],
  ["يارا زيدان", "female", false, "1994-11-23", "نابلس"],
  ["إياد ناصر", "male", false, "1987-12-16", "رام الله"],
] as const;

const FAMILY_GROUPS = [
  { name: "عائلة أبو صالح", members: [0, 1, 2] },
  { name: "عائلة النجار", members: [3, 4, 5, 6] },
  { name: "عائلة عواد", members: [7, 8] },
  { name: "عائلة القاسم", members: [9, 10, 11] },
  { name: "عائلة الشامي", members: [12, 13] },
  { name: "عائلة مراد", members: [14, 15, 16] },
  { name: "عائلة بركات", members: [17, 18] },
] as const;

const ADULT_TEETH = [
  11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33,
  34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48,
] as const;
const CHILD_TEETH = [
  51, 52, 53, 54, 55, 61, 62, 63, 64, 65, 71, 72, 73, 74, 75, 81, 82, 83, 84,
  85,
] as const;

function asPassword(value: string | undefined): string {
  const password = value?.trim() || DEFAULT_DEMO_PASSWORD;
  return password;
}

function normalizeSlug(value: string | undefined): string {
  const slug = value?.trim() || DEFAULT_DEMO_SLUG;
  return slug;
}

function bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function storageKey(
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
  index: number,
) {
  return `clinics/${clinicId}/patients/${patientId}/attachments/demo-${String(index + 1).padStart(2, "0")}.txt`;
}

function getUserName(user: (typeof DEMO_USERS)[number]) {
  return `${user.firstName} ${user.lastName}`;
}

function getRoleIdMapKey(role: DemoStaffRole) {
  return role;
}

function isDentistStaff(role: DemoStaffRole): boolean {
  return (
    role === SYSTEM_ROLES.OWNER ||
    role === SYSTEM_ROLES.ADMIN ||
    role === SYSTEM_ROLES.DENTIST
  );
}

function isDentistDemoUser(
  user: (typeof DEMO_USERS)[number],
): user is DentistDemoUser {
  return "licenseNumber" in user;
}

async function deleteDocs(ctx: Pick<MutationCtx, "db">, docs: AnyDoc[]) {
  for (const doc of docs) {
    await ctx.db.delete(doc._id);
  }
}

async function collectByClinic<T extends TableNames>(
  ctx: ReadCtx,
  table: T,
  clinicId: Id<"clinics">,
): Promise<Doc<T>[]> {
  const rows = await ctx.db.query(table).collect();
  return rows.filter(
    (row): row is Doc<T> => "clinicId" in row && row.clinicId === clinicId,
  );
}

async function findClinicBySlug(ctx: ReadCtx, slug: string) {
  return await ctx.db
    .query("clinics")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
}

async function deleteExistingDemoRows(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
) {
  const members = await collectByClinic(ctx, "clinicMembers", clinicId);
  const memberIds = new Set(members.map((member) => member._id));
  const dentists = (await ctx.db.query("dentists").collect()).filter(
    (dentist) => memberIds.has(dentist.memberId),
  );
  const memberOverrides = (
    await ctx.db.query("memberPermissionOverrides").collect()
  ).filter((override) => memberIds.has(override.memberId));

  await deleteDocs(ctx, await collectByClinic(ctx, "savedFilters", clinicId));
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "bugReportReplayBookmarks", clinicId),
  );
  await deleteDocs(ctx, await collectByClinic(ctx, "bugReports", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "notifications", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "exportJobs", clinicId));
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "prescriptionTemplateMedications", clinicId),
  );
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "prescriptionTemplates", clinicId),
  );
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "prescriptionMedications", clinicId),
  );
  await deleteDocs(ctx, await collectByClinic(ctx, "prescriptions", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "patientLedger", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "paymentRefunds", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "payments", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "invoices", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "expenseItems", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "expenses", clinicId));
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "visitStockItems", clinicId),
  );
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "visitToothTreatments", clinicId),
  );
  await deleteDocs(ctx, await collectByClinic(ctx, "visits", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "treatmentPlans", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "branchStock", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "stockItems", clinicId));
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "patientAttachments", clinicId),
  );
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "patientAllergies", clinicId),
  );
  await deleteDocs(ctx, await collectByClinic(ctx, "allergies", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "treatments", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "patients", clinicId));
  await deleteDocs(ctx, await collectByClinic(ctx, "families", clinicId));
  await deleteDocs(ctx, dentists);
  await deleteDocs(ctx, memberOverrides);
  await deleteDocs(ctx, await collectByClinic(ctx, "invitations", clinicId));
  await deleteDocs(
    ctx,
    await collectByClinic(ctx, "clinicSubscriptions", clinicId),
  );
  await deleteDocs(ctx, members);
  await deleteDocs(ctx, await collectByClinic(ctx, "branches", clinicId));
}

async function ensureDemoClinic(
  ctx: MutationCtx,
  args: {
    slug: string;
    ownerId: Id<"users">;
    reset: boolean;
  },
) {
  const existing = await findClinicBySlug(ctx, args.slug);
  if (existing && args.reset) {
    await deleteExistingDemoRows(ctx, existing._id);
  }

  const timestamp = Date.now();
  if (existing) {
    await ctx.db.patch(existing._id, {
      name: DEMO_CLINIC_NAME,
      slug: args.slug,
      currency: "ILS",
      ownerId: args.ownerId,
      nextInvoiceNumber: 1,
      logo: undefined,
      logoStorageId: undefined,
      updatedAt: timestamp,
    });
    return existing._id;
  }

  return await ctx.db.insert("clinics", {
    name: DEMO_CLINIC_NAME,
    slug: args.slug,
    currency: "ILS",
    ownerId: args.ownerId,
    nextInvoiceNumber: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

async function createStaff(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  demoUsers: Array<{
    key: string;
    email: string;
    firstName: string;
    lastName: string;
    role: DemoStaffRole;
    userId: Id<"users">;
  }>,
) {
  const roleIds = new Map<DemoStaffRole, Id<"roles">>();
  for (const role of [
    SYSTEM_ROLES.OWNER,
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.DENTIST,
    SYSTEM_ROLES.RECEPTIONIST,
  ] as const) {
    roleIds.set(getRoleIdMapKey(role), await getSystemRoleIdByName(ctx, role));
  }

  const timestamp = Date.now();
  const memberIds = new Map<DemoUserKey, Id<"clinicMembers">>();
  const dentistIds = new Map<DemoUserKey, Id<"dentists">>();

  for (const user of demoUsers) {
    await ctx.db.patch(user.userId, {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      name: `${user.firstName} ${user.lastName}`,
      activeClinicId: clinicId,
      archivedAt: undefined,
      archivedByUserId: undefined,
      archiveReason: undefined,
    });

    const roleId = roleIds.get(user.role);
    if (!roleId) {
      throw new Error(`Missing role id for ${user.role}`);
    }

    const memberId = await ctx.db.insert("clinicMembers", {
      userId: user.userId,
      clinicId,
      roleId,
      status: "active",
      joinedAt: timestamp,
      acceptedAt: timestamp,
    });
    await refreshStaffMemberSearchText(ctx, memberId);
    memberIds.set(user.key as DemoUserKey, memberId);

    const staffConfig = DEMO_USERS.find(
      (candidate) => candidate.key === user.key,
    );
    if (staffConfig && isDentistDemoUser(staffConfig)) {
      const dentistId = await insertDefaultDentistForMember(ctx, {
        memberId,
        at: timestamp,
        commissionRate: staffConfig.commissionRate,
        licenseNumber: staffConfig.licenseNumber,
        specialization: staffConfig.specialization,
      });
      await ctx.db.patch(dentistId, {
        color: staffConfig.color,
        updatedAt: timestamp,
      });
      dentistIds.set(user.key as DemoUserKey, dentistId);
    }
  }

  return { memberIds, dentistIds };
}

async function createBranches(ctx: MutationCtx, clinicId: Id<"clinics">) {
  const timestamp = Date.now();
  const branchIds: Id<"branches">[] = [];

  for (const branch of BRANCHES) {
    branchIds.push(
      await ctx.db.insert("branches", {
        clinicId,
        publicId: createBranchPublicId(),
        name: branch.name,
        code: branch.code,
        phone: branch.phone,
        email: branch.email,
        address: branch.address,
        city: branch.city,
        country: branch.country,
        isMain: branch.isMain,
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    );
  }

  return branchIds;
}

async function createTreatments(ctx: MutationCtx, clinicId: Id<"clinics">) {
  const treatmentIds: Id<"treatments">[] = [];
  const timestamp = Date.now();
  for (let index = 0; index < TREATMENTS.length; index++) {
    const [name, code, description, price, color] = TREATMENTS[index]!;
    treatmentIds.push(
      await ctx.db.insert("treatments", {
        clinicId,
        name,
        code,
        description,
        price,
        color,
        sortOrder: index,
        isActive: true,
        createdAt: timestamp - (TREATMENTS.length - index) * HOUR_MS,
        updatedAt: timestamp,
      }),
    );
  }

  return treatmentIds;
}

async function createAllergies(ctx: MutationCtx, clinicId: Id<"clinics">) {
  const allergyIds: Id<"allergies">[] = [];
  const timestamp = Date.now();
  for (const allergy of ALLERGIES) {
    allergyIds.push(
      await ctx.db.insert("allergies", {
        clinicId,
        name: allergy[0],
        description: allergy[1],
        dangerLevel: allergy[2],
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    );
  }

  return allergyIds;
}

async function createMedicines(ctx: MutationCtx, clinicId: Id<"clinics">) {
  const templateIds: Id<"prescriptionTemplates">[] = [];
  const timestamp = Date.now();
  for (let index = 0; index < MEDICINES.length; index++) {
    const [drugName, dosage, route, frequency, duration, specialInstructions] =
      MEDICINES[index]!;
    const templateId = await ctx.db.insert("prescriptionTemplates", {
      clinicId,
      name: drugName,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    await ctx.db.insert("prescriptionTemplateMedications", {
      clinicId,
      templateId,
      drugName,
      dosage,
      route,
      frequency,
      duration,
      specialInstructions,
      sortOrder: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    templateIds.push(templateId);
  }

  return templateIds;
}

async function createPatients(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  ownerUserId: Id<"users">,
  dentistIds: Id<"dentists">[],
) {
  const patientIds: Id<"patients">[] = [];
  const timestamp = Date.now();

  for (let index = 0; index < PATIENTS.length; index++) {
    const [fullName, gender, isChild, dateOfBirth, city] = PATIENTS[index]!;
    const primaryDentistId = dentistIds[index % dentistIds.length]!;
    const linkSuffix = crypto.randomUUID().slice(0, 8);
    const customId = `D-${String(index + 1).padStart(4, "0")}`;
    const phone = `+970599${String(410000 + index).slice(-6)}`;
    const email = `patient${index + 1}@naab-demo.test`;
    patientIds.push(
      await ctx.db.insert("patients", {
        clinicId,
        customId,
        fullName,
        phone,
        email,
        searchText: buildPatientSearchText({
          fullName,
          phone,
          email,
          customId,
        }),
        dateOfBirth,
        gender,
        isChild,
        address: `شارع العيادة ${index + 1}`,
        city,
        country: "فلسطين",
        notes:
          index % 4 === 0
            ? "مريض تجريبي لعرض السجل الطبي والفواتير والمواعيد."
            : undefined,
        primaryDentistId,
        createdByUserId: ownerUserId,
        linkCode: `DEMO-${String(index + 1).padStart(3, "0")}-${linkSuffix}`,
        linkToken: crypto.randomUUID(),
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: timestamp - (PATIENTS.length - index) * DAY_MS,
        updatedAt: timestamp,
      }),
    );
  }

  return patientIds;
}

async function createFamilies(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  patientIds: Id<"patients">[],
) {
  const familyIds: Id<"families">[] = [];
  const timestamp = Date.now();
  const colors = [
    "#2563eb",
    "#0f766e",
    "#7c3aed",
    "#ea580c",
    "#be123c",
    "#0284c7",
    "#65a30d",
  ];

  for (let index = 0; index < FAMILY_GROUPS.length; index++) {
    const group = FAMILY_GROUPS[index]!;
    const memberIds = group.members.map(
      (memberIndex) => patientIds[memberIndex]!,
    );
    const headPatientId = memberIds[0]!;
    const familyId = await ctx.db.insert("families", {
      clinicId,
      name: group.name,
      headPatientId,
      color: colors[index % colors.length],
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    familyIds.push(familyId);
    for (const patientId of memberIds) {
      await ctx.db.patch(patientId, {
        familyId,
        updatedAt: timestamp,
      });
    }
  }

  return familyIds;
}

async function createPatientAllergies(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  patientIds: Id<"patients">[],
  allergyIds: Id<"allergies">[],
) {
  const timestamp = Date.now();
  for (let index = 0; index < patientIds.length; index++) {
    if (index >= 24) {
      continue;
    }
    await ctx.db.insert("patientAllergies", {
      clinicId,
      patientId: patientIds[index]!,
      allergyId: allergyIds[index % allergyIds.length]!,
      notes:
        index % 3 === 0 ? "تم التأكيد أثناء فتح الملف التجريبي." : undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    if (index % 5 === 0) {
      await ctx.db.insert("patientAllergies", {
        clinicId,
        patientId: patientIds[index]!,
        allergyId: allergyIds[(index + 4) % allergyIds.length]!,
        notes: "ملاحظة إضافية لعرض أكثر من حساسية للمريض.",
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }
  }
}

async function createStockItems(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  branchIds: Id<"branches">[],
) {
  const stockItemIds: Id<"stockItems">[] = [];
  const timestamp = Date.now();
  for (let index = 0; index < STOCK_ITEMS.length; index++) {
    const [name, unit, description, assetValue, lowStockThreshold] =
      STOCK_ITEMS[index]!;
    const stockItemId = await ctx.db.insert("stockItems", {
      clinicId,
      name,
      unit,
      description,
      isActive: true,
      lowStockThreshold,
      assetValue,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    stockItemIds.push(stockItemId);

    for (let branchIndex = 0; branchIndex < branchIds.length; branchIndex++) {
      await adjustBranchStock(
        ctx,
        clinicId,
        branchIds[branchIndex]!,
        stockItemId,
        18 + index * 3 + branchIndex * 5,
      );
    }
  }

  return stockItemIds;
}

async function createExpenses(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  branchIds: Id<"branches">[],
  stockItemIds: Id<"stockItems">[],
) {
  const expenseIds: Id<"expenses">[] = [];
  const timestamp = Date.now();

  for (let index = 0; index < 18; index++) {
    const isStockPurchase = index < 9;
    const branchId = branchIds[index % branchIds.length]!;
    const createdAt = timestamp - (18 - index) * DAY_MS;
    const expenseId = await ctx.db.insert("expenses", {
      clinicId,
      branchId,
      category: isStockPurchase ? "stock_purchase" : "other",
      title: isStockPurchase
        ? `توريد مواد عيادة رقم ${index + 1}`
        : `مصروف تشغيلي رقم ${index + 1}`,
      notes: isStockPurchase
        ? "فاتورة مورد تجريبية مرتبطة بالمخزون."
        : "مصروف تجريبي لعرض صفحة الخزينة.",
      totalAmount: 0,
      createdAt,
      updatedAt: createdAt,
    });
    expenseIds.push(expenseId);

    let totalAmount = 0;
    const itemCount = isStockPurchase ? 2 : 1;
    for (let itemIndex = 0; itemIndex < itemCount; itemIndex++) {
      const stockItemId = isStockPurchase
        ? stockItemIds[(index + itemIndex) % stockItemIds.length]
        : undefined;
      const quantity = isStockPurchase ? 4 + itemIndex + (index % 3) : 1;
      const unitCost = isStockPurchase
        ? STOCK_ITEMS[(index + itemIndex) % STOCK_ITEMS.length]![3]
        : 90 + index * 15;
      const totalCost = quantity * unitCost;
      totalAmount += totalCost;

      await ctx.db.insert("expenseItems", {
        clinicId,
        expenseId,
        stockItemId,
        description: isStockPurchase
          ? STOCK_ITEMS[(index + itemIndex) % STOCK_ITEMS.length]![0]
          : [
              "كهرباء ومياه",
              "صيانة كرسي أسنان",
              "اشتراك برنامج",
              "تنظيف وتعقيم",
            ][index % 4],
        quantity,
        unitCost,
        totalCost,
        createdAt,
        updatedAt: createdAt,
      });

      if (isStockPurchase && stockItemId) {
        await adjustBranchStock(ctx, clinicId, branchId, stockItemId, quantity);
      }
    }

    await ctx.db.patch(expenseId, {
      totalAmount,
      updatedAt: createdAt,
    });
  }

  return expenseIds;
}

async function createTreatmentPlans(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  patientIds: Id<"patients">[],
  dentistIds: Id<"dentists">[],
) {
  const planIds: Id<"treatmentPlans">[] = [];
  const timestamp = Date.now();

  for (let index = 0; index < 18; index++) {
    const planId = await ctx.db.insert("treatmentPlans", {
      clinicId,
      patientId: patientIds[index % patientIds.length]!,
      dentistId: dentistIds[index % dentistIds.length]!,
      title: `خطة علاج ${index + 1}`,
      notes:
        index % 3 === 0 ? "خطة متعددة الجلسات لعرض شاشة الخطط." : undefined,
      status: index % 9 === 0 ? "draft" : "active",
      createdAt: timestamp - (18 - index) * DAY_MS,
      updatedAt: timestamp,
    });
    planIds.push(planId);

    await ctx.db.insert("invoices", {
      clinicId,
      invoiceNumber: await allocateUniqueInvoiceCode(ctx, clinicId),
      patientId: patientIds[index % patientIds.length]!,
      dentistId: dentistIds[index % dentistIds.length]!,
      treatmentPlanId: planId,
      status: "issued",
      totalAmount: 0,
      paidAmount: 0,
      refundedAmount: 0,
      issuedAt: timestamp - (18 - index) * DAY_MS,
      createdAt: timestamp - (18 - index) * DAY_MS,
      updatedAt: timestamp,
    });
  }

  return planIds;
}

function visitStatusFor(
  index: number,
  offsetDays: number,
): Doc<"visits">["status"] {
  if (index % 10 === 7) {
    return "cancelled";
  }
  if (index % 10 === 8) {
    return "no_show";
  }
  if (offsetDays <= 0) {
    return "completed";
  }
  return "scheduled";
}

async function createVisits(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  ownerUserId: Id<"users">,
  patientIds: Id<"patients">[],
  dentistIds: Id<"dentists">[],
  branchIds: Id<"branches">[],
  treatmentIds: Id<"treatments">[],
  treatmentPlanIds: Id<"treatmentPlans">[],
  stockItemIds: Id<"stockItems">[],
) {
  const visitIds: Id<"visits">[] = [];
  const invoiceIds = new Set<Id<"invoices">>();
  const anchor = Date.now();

  for (let index = 0; index < 45; index++) {
    const patientId = patientIds[index % patientIds.length]!;
    const patient = await ctx.db.get(patientId);
    const dentistId = dentistIds[index % dentistIds.length]!;
    const branchId = branchIds[index % branchIds.length]!;
    const treatmentPlanId =
      index < treatmentPlanIds.length ? treatmentPlanIds[index] : undefined;
    const offsetDays = index - 22;
    const scheduledAt =
      anchor + offsetDays * DAY_MS + (8 + (index % 8)) * HOUR_MS;
    const status = visitStatusFor(index, offsetDays);
    const visitId = await ctx.db.insert("visits", {
      clinicId,
      patientId,
      dentistId,
      branchId,
      treatmentPlanId,
      title: `${status === "scheduled" ? "موعد" : "زيارة"} ${index + 1}`,
      notes:
        index % 4 === 0 ? "زيارة تجريبية مع علاجات وأسنان مرتبطة." : undefined,
      status,
      dentition: patient?.isChild === true ? "child" : "adult",
      scheduledAt,
      endTime: scheduledAt + 45 * MINUTE_MS,
      patientArrivedAt:
        status === "completed"
          ? scheduledAt + (index % 3) * 5 * MINUTE_MS
          : undefined,
      completedAt:
        status === "completed" ? scheduledAt + 50 * MINUTE_MS : undefined,
      cancelledAt:
        status === "cancelled" ? scheduledAt - 2 * HOUR_MS : undefined,
      noShowAt: status === "no_show" ? scheduledAt + 20 * MINUTE_MS : undefined,
      cancellationReason:
        status === "cancelled" ? "إلغاء تجريبي قبل الموعد" : undefined,
      totalPrice: 0,
      createdAt: scheduledAt - DAY_MS,
      updatedAt: scheduledAt,
    });
    visitIds.push(visitId);

    const teeth = patient?.isChild === true ? CHILD_TEETH : ADULT_TEETH;
    const firstTreatmentId = treatmentIds[index % treatmentIds.length]!;
    const secondTreatmentId = treatmentIds[(index + 3) % treatmentIds.length]!;
    const firstTreatment = await ctx.db.get(firstTreatmentId);
    const secondTreatment = await ctx.db.get(secondTreatmentId);
    if (firstTreatment) {
      await ctx.db.insert("visitToothTreatments", {
        clinicId,
        visitId,
        treatmentId: firstTreatment._id,
        toothNumber: teeth[index % teeth.length]!,
        catalogPrice: firstTreatment.price,
        effectivePrice: firstTreatment.price,
        createdAt: scheduledAt,
        updatedAt: scheduledAt,
      });
    }
    if (secondTreatment && index % 2 === 0) {
      await ctx.db.insert("visitToothTreatments", {
        clinicId,
        visitId,
        treatmentId: secondTreatment._id,
        toothNumber: teeth[(index + 5) % teeth.length]!,
        catalogPrice: secondTreatment.price,
        priceOverride: secondTreatment.price - 20,
        effectivePrice: secondTreatment.price - 20,
        createdAt: scheduledAt,
        updatedAt: scheduledAt,
      });
    }

    if (index < 24 && (status === "scheduled" || status === "completed")) {
      const stockItemId = stockItemIds[index % stockItemIds.length]!;
      const quantity = 1 + (index % 2);
      await adjustBranchStock(ctx, clinicId, branchId, stockItemId, -quantity);
      await ctx.db.insert("visitStockItems", {
        clinicId,
        visitId,
        stockItemId,
        quantity,
        createdAt: scheduledAt,
        updatedAt: scheduledAt,
      });
    }

    await recomputeVisit(ctx, clinicId, visitId);
    const invoice = treatmentPlanId
      ? await ctx.db
          .query("invoices")
          .withIndex("by_treatment_plan", (q) =>
            q.eq("treatmentPlanId", treatmentPlanId),
          )
          .first()
      : null;
    const invoiceId =
      invoice?._id ??
      (await ctx.db.insert("invoices", {
        clinicId,
        invoiceNumber: await allocateUniqueInvoiceCode(ctx, clinicId),
        patientId,
        dentistId,
        visitId,
        status: "issued",
        totalAmount: 0,
        paidAmount: 0,
        refundedAmount: 0,
        issuedAt: scheduledAt,
        createdAt: scheduledAt,
        updatedAt: scheduledAt,
      }));
    invoiceIds.add(invoiceId);
    await recomputeInvoice(ctx, clinicId, invoiceId, ownerUserId);
    await recomputePatient(ctx, clinicId, patientId);
  }

  return { visitIds, invoiceIds: [...invoiceIds] };
}

async function resolvePaymentPayer(
  ctx: MutationCtx,
  patient: Doc<"patients">,
): Promise<Doc<"patients">> {
  if (!patient.familyId || patient.familyId === undefined) {
    return patient;
  }
  const family = await ctx.db.get(patient.familyId);
  if (!family?.headPatientId) {
    return patient;
  }
  const head = await ctx.db.get(family.headPatientId);
  return head ?? patient;
}

async function createPayment(
  ctx: MutationCtx,
  args: {
    clinicId: Id<"clinics">;
    invoice: Doc<"invoices">;
    amount: number;
    method: Doc<"payments">["method"];
    paidAt: number;
    createdBy: Id<"users">;
    notes: string;
  },
) {
  const patient = await ctx.db.get(args.invoice.patientId);
  if (!patient) {
    return null;
  }
  const payer = await resolvePaymentPayer(ctx, patient);
  if (args.method === "credit") {
    await appendLedgerEntry(
      ctx,
      args.clinicId,
      payer._id,
      args.amount,
      "manual_adjustment",
      "demo_credit",
      args.invoice._id,
      args.createdBy,
    );
  }

  const paymentId = await ctx.db.insert("payments", {
    clinicId: args.clinicId,
    invoiceId: args.invoice._id,
    patientId: args.invoice.patientId,
    paidByPatientId: payer._id,
    paidByPatientNameSnapshot: payer.fullName,
    amount: args.amount,
    effectiveAmount: args.amount,
    method: args.method,
    notes: args.notes,
    paidAt: args.paidAt,
    createdBy: args.createdBy,
    createdAt: args.paidAt,
  });

  if (args.method === "credit") {
    await appendLedgerEntry(
      ctx,
      args.clinicId,
      payer._id,
      -args.amount,
      "payment_credit",
      "payment",
      paymentId,
      args.createdBy,
    );
  }

  return paymentId;
}

async function createPayments(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  ownerUserId: Id<"users">,
) {
  const invoices = (await collectByClinic(ctx, "invoices", clinicId))
    .filter(
      (invoice) => invoice.deletedAt === undefined && invoice.totalAmount > 0,
    )
    .sort((left, right) => left.createdAt - right.createdAt);
  const paymentIds: Id<"payments">[] = [];
  const methods = PAYMENT_METHODS;

  for (
    let index = 0;
    index < invoices.length && paymentIds.length < 34;
    index++
  ) {
    const invoice = invoices[index]!;
    const firstAmount = Math.min(
      invoice.totalAmount,
      Math.max(
        40,
        Math.round(invoice.totalAmount * (index % 4 === 0 ? 0.7 : 0.45)),
      ),
    );
    const firstPaymentId = await createPayment(ctx, {
      clinicId,
      invoice,
      amount: firstAmount,
      method: methods[paymentIds.length % methods.length]!,
      paidAt: invoice.createdAt + DAY_MS,
      createdBy: ownerUserId,
      notes: `دفعة تجريبية للفاتورة ${index + 1}`,
    });
    if (firstPaymentId) {
      paymentIds.push(firstPaymentId);
    }

    if (index % 5 === 0 && paymentIds.length < 34) {
      const secondAmount = Math.min(
        invoice.totalAmount - firstAmount,
        Math.max(30, Math.round(invoice.totalAmount * 0.2)),
      );
      if (secondAmount > 0) {
        const secondPaymentId = await createPayment(ctx, {
          clinicId,
          invoice,
          amount: secondAmount,
          method: methods[paymentIds.length % methods.length]!,
          paidAt: invoice.createdAt + 2 * DAY_MS,
          createdBy: ownerUserId,
          notes: "دفعة متابعة تجريبية",
        });
        if (secondPaymentId) {
          paymentIds.push(secondPaymentId);
        }
      }
    }

    await recomputeInvoice(ctx, clinicId, invoice._id, ownerUserId);
    await recomputePatient(ctx, clinicId, invoice.patientId);
  }

  return paymentIds;
}

async function createPrescriptions(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  patientIds: Id<"patients">[],
  dentistIds: Id<"dentists">[],
) {
  const prescriptionIds: Id<"prescriptions">[] = [];
  const timestamp = Date.now();

  for (let index = 0; index < 18; index++) {
    const status = PRESCRIPTION_STATUSES[index % PRESCRIPTION_STATUSES.length]!;
    const prescriptionId = await ctx.db.insert("prescriptions", {
      clinicId,
      patientId: patientIds[index % patientIds.length]!,
      dentistId: dentistIds[index % dentistIds.length]!,
      title: `وصفة علاجية ${index + 1}`,
      clinicalDiagnosis: [
        "التهاب لثة",
        "ألم بعد علاج عصب",
        "التهاب حول ضرس العقل",
      ][index % 3],
      notes: "وصفة تجريبية لعرض الأدوية والتعليمات.",
      status,
      issuedAt: status === "issued" ? timestamp - index * DAY_MS : undefined,
      cancelledAt:
        status === "cancelled" ? timestamp - index * DAY_MS : undefined,
      createdAt: timestamp - index * DAY_MS,
      updatedAt: timestamp,
    });
    prescriptionIds.push(prescriptionId);

    const medicationCount = 1 + (index % 3);
    for (
      let medicationIndex = 0;
      medicationIndex < medicationCount;
      medicationIndex++
    ) {
      const medicine = MEDICINES[(index + medicationIndex) % MEDICINES.length]!;
      await ctx.db.insert("prescriptionMedications", {
        clinicId,
        prescriptionId,
        name: medicine[0],
        drugName: medicine[0],
        dosage: medicine[1],
        route: medicine[2],
        frequency: medicine[3],
        duration: medicine[4],
        instructions: medicine[5],
        specialInstructions: medicine[5],
        sortOrder: medicationIndex,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }
  }

  return prescriptionIds;
}

async function createSavedFilters(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  userIds: Id<"users">[],
) {
  const timestamp = Date.now();
  const features = [
    "patients",
    "families",
    "reservations",
    "sales",
    "reports",
    "stock",
    "treatments",
    "allergies",
    "medicines",
    "staff",
  ];

  for (let index = 0; index < 15; index++) {
    await ctx.db.insert("savedFilters", {
      userId: userIds[index % userIds.length]!,
      clinicId,
      feature: features[index % features.length]!,
      name: `فلتر ${index + 1}`,
      filterData: {
        mode: "and",
        rules: [
          {
            field: index % 2 === 0 ? "createdAt" : "status",
            operator: index % 2 === 0 ? "after" : "equals",
            value: index % 2 === 0 ? "2026-01-01" : "active",
          },
        ],
      },
      createdAt: timestamp - index * HOUR_MS,
      updatedAt: timestamp - index * HOUR_MS,
    });
  }
}

async function createNotificationsForDemo(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  userIds: Id<"users">[],
  patientIds: Id<"patients">[],
  visitIds: Id<"visits">[],
) {
  for (let index = 0; index < 4; index++) {
    await createNotification(ctx, {
      userId: userIds[index % userIds.length]!,
      clinicId,
      actorUserId: userIds[(index + 1) % userIds.length]!,
      type: ["visit_assigned", "payment_received", "clinic_invited"][
        index % 3
      ]!,
      title: ["تم تعيين موعد", "تم تسجيل دفعة", "تحديث في العيادة"][index % 3]!,
      body: `إشعار تجريبي رقم ${index + 1} لعرض مركز التنبيهات.`,
      actionUrl:
        index % 2 === 0
          ? `/patients/${patientIds[index % patientIds.length]!}`
          : "/reports",
      entityType: index % 2 === 0 ? "visit" : "patient",
      entityId:
        index % 2 === 0
          ? String(visitIds[index % visitIds.length]!)
          : String(patientIds[index % patientIds.length]!),
      metadata: { demo: true, sequence: index + 1 },
      groupKey: `demo-${index + 1}`,
    });
  }
}

async function createReportJobs(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  ownerUserId: Id<"users">,
  adminUserId: Id<"users">,
  branchIds: Id<"branches">[],
) {
  const timestamp = Date.now();
  const processIds: Id<"exportJobs">[] = [];

  for (let index = 0; index < 15; index++) {
    const entityType =
      EXPORT_JOB_ENTITY_TYPES[index % EXPORT_JOB_ENTITY_TYPES.length]!;
    const format = EXPORT_JOB_FORMATS[index % EXPORT_JOB_FORMATS.length]!;
    const duration =
      index < 11
        ? "all_time"
        : EXPORT_JOB_DURATIONS[index % EXPORT_JOB_DURATIONS.length]!;
    const createdBy = index % 2 === 0 ? ownerUserId : adminUserId;
    const createdAt = timestamp - index * HOUR_MS;

    if (index < 11) {
      const exportJobId = await ctx.db.insert("exportJobs", {
        clinicId,
        createdBy,
        entityType,
        format,
        status: "pending",
        duration,
        branchId: undefined,
        createdAt,
        updatedAt: createdAt,
      });
      processIds.push(exportJobId);
      continue;
    }

    const status =
      index === 11
        ? "pending"
        : index === 12
          ? "processing"
          : index === 13
            ? "failed"
            : "cancelled";
    await ctx.db.insert("exportJobs", {
      clinicId,
      createdBy,
      entityType,
      format,
      status,
      duration,
      branchId:
        index % 2 === 0 ? branchIds[index % branchIds.length] : undefined,
      filtersJson: status === "failed" ? '{"demo":"empty"}' : undefined,
      search: status === "pending" ? "تجريبي" : undefined,
      rowCount: status === "failed" ? 0 : undefined,
      errorMessage:
        status === "failed"
          ? "No records match the selected export filters."
          : undefined,
      startedAt:
        status === "processing" ? createdAt + 5 * MINUTE_MS : undefined,
      finishedAt:
        status === "failed" || status === "cancelled"
          ? createdAt + 10 * MINUTE_MS
          : undefined,
      createdAt,
      updatedAt: createdAt + 10 * MINUTE_MS,
    });
  }

  return processIds;
}

function buildAttachmentUploads(
  clinicId: Id<"clinics">,
  patientIds: Id<"patients">[],
  uploadedBy: Id<"users">,
) {
  return patientIds.slice(0, 15).map((patientId, index) => {
    const body = `ملف تجريبي صغير للمريض رقم ${index + 1}\nتم إنشاؤه لعرض مرفقات المرضى في حساب العرض.`;
    return {
      patientId,
      storageId: storageKey(clinicId, patientId, index),
      fileName: `مرفق-تجريبي-${String(index + 1).padStart(2, "0")}.txt`,
      mimeType: DEMO_ATTACHMENT_CONTENT_TYPE,
      sizeBytes: bytes(body).byteLength,
      notes: "مرفق تجريبي صغير لعرض ملفات المريض.",
      uploadedBy,
      body,
    };
  });
}

async function summarize(ctx: ReadCtx, clinicId: Id<"clinics">) {
  const [
    branches,
    members,
    allDentists,
    families,
    patients,
    treatments,
    allergies,
    patientAllergies,
    prescriptionTemplates,
    prescriptions,
    treatmentPlans,
    visits,
    invoices,
    payments,
    stockItems,
    expenses,
    patientAttachments,
    exportJobs,
    savedFilters,
    notifications,
  ] = await Promise.all([
    collectByClinic(ctx, "branches", clinicId),
    collectByClinic(ctx, "clinicMembers", clinicId),
    ctx.db.query("dentists").collect(),
    collectByClinic(ctx, "families", clinicId),
    collectByClinic(ctx, "patients", clinicId),
    collectByClinic(ctx, "treatments", clinicId),
    collectByClinic(ctx, "allergies", clinicId),
    collectByClinic(ctx, "patientAllergies", clinicId),
    collectByClinic(ctx, "prescriptionTemplates", clinicId),
    collectByClinic(ctx, "prescriptions", clinicId),
    collectByClinic(ctx, "treatmentPlans", clinicId),
    collectByClinic(ctx, "visits", clinicId),
    collectByClinic(ctx, "invoices", clinicId),
    collectByClinic(ctx, "payments", clinicId),
    collectByClinic(ctx, "stockItems", clinicId),
    collectByClinic(ctx, "expenses", clinicId),
    collectByClinic(ctx, "patientAttachments", clinicId),
    collectByClinic(ctx, "exportJobs", clinicId),
    collectByClinic(ctx, "savedFilters", clinicId),
    collectByClinic(ctx, "notifications", clinicId),
  ]);

  const memberIds = new Set(members.map((member) => member._id));
  const dentists = allDentists.filter((dentist) =>
    memberIds.has(dentist.memberId),
  );

  return {
    branches: branches.length,
    staff: members.length,
    dentists: dentists.length,
    families: families.length,
    patients: patients.length,
    treatments: treatments.length,
    allergies: allergies.length,
    patientAllergies: patientAllergies.length,
    medicines: prescriptionTemplates.length,
    prescriptions: prescriptions.length,
    treatmentPlans: treatmentPlans.length,
    visits: visits.length,
    invoices: invoices.length,
    payments: payments.length,
    stockItems: stockItems.length,
    expenses: expenses.length,
    patientAttachments: patientAttachments.length,
    reportJobs: exportJobs.length,
    savedFilters: savedFilters.length,
    notifications: notifications.length,
  };
}

export const getDemoStorageSnapshot = internalQuery({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const clinic = await findClinicBySlug(ctx, args.slug);
    if (!clinic) {
      return {
        s3StorageIds: [] as string[],
        convexStorageIds: [] as string[],
      };
    }

    const [attachments, exportJobs] = await Promise.all([
      collectByClinic(ctx, "patientAttachments", clinic._id),
      collectByClinic(ctx, "exportJobs", clinic._id),
    ]);

    return {
      s3StorageIds: attachments.map((attachment) => attachment.storageId),
      convexStorageIds: exportJobs
        .map((job) => job.storageId)
        .filter(
          (storageId): storageId is string => typeof storageId === "string",
        ),
    };
  },
});

export const seedDemoClinicCore = internalMutation({
  args: {
    slug: v.string(),
    reset: v.boolean(),
    password: v.string(),
    users: v.array(demoUserInputValidator),
  },
  handler: async (ctx, args) => {
    await ensureRbacSeeded(ctx);

    const ownerUser = args.users.find((user) => user.key === "owner");
    const adminUser = args.users.find((user) => user.key === "admin");
    if (!ownerUser || !adminUser) {
      throw new Error("Demo owner and admin users are required.");
    }

    const clinicId = await ensureDemoClinic(ctx, {
      slug: args.slug,
      ownerId: ownerUser.userId,
      reset: args.reset,
    });
    const { dentistIds } = await createStaff(ctx, clinicId, args.users);
    const dentistIdList = [...dentistIds.values()];
    const branchIds = await createBranches(ctx, clinicId);
    const treatmentIds = await createTreatments(ctx, clinicId);
    const allergyIds = await createAllergies(ctx, clinicId);
    await createMedicines(ctx, clinicId);
    const patientIds = await createPatients(
      ctx,
      clinicId,
      ownerUser.userId,
      dentistIdList,
    );
    await createFamilies(ctx, clinicId, patientIds);
    await createPatientAllergies(ctx, clinicId, patientIds, allergyIds);
    const stockItemIds = await createStockItems(ctx, clinicId, branchIds);
    await createExpenses(ctx, clinicId, branchIds, stockItemIds);
    const treatmentPlanIds = await createTreatmentPlans(
      ctx,
      clinicId,
      patientIds,
      dentistIdList,
    );
    const { visitIds } = await createVisits(
      ctx,
      clinicId,
      ownerUser.userId,
      patientIds,
      dentistIdList,
      branchIds,
      treatmentIds,
      treatmentPlanIds,
      stockItemIds,
    );
    await createPayments(ctx, clinicId, ownerUser.userId);
    await createPrescriptions(ctx, clinicId, patientIds, dentistIdList);
    await createSavedFilters(
      ctx,
      clinicId,
      args.users.map((user) => user.userId),
    );
    await createNotificationsForDemo(
      ctx,
      clinicId,
      args.users.map((user) => user.userId),
      patientIds,
      visitIds,
    );

    await activateClinicPlan(ctx, {
      clinicId,
      plan: "ENTERPRISE",
      source: "manual",
      status: "active",
    });

    const exportJobIdsToProcess = await createReportJobs(
      ctx,
      clinicId,
      ownerUser.userId,
      adminUser.userId,
      branchIds,
    );

    return {
      clinicId,
      attachmentUploads: buildAttachmentUploads(
        clinicId,
        patientIds,
        ownerUser.userId,
      ),
      exportJobIdsToProcess,
      credentials: args.users.map((user) => ({
        key: user.key,
        email: user.email,
        password: args.password,
        role: user.role,
        userId: user.userId,
        name: `${user.firstName} ${user.lastName}`,
      })),
    };
  },
});

export const insertDemoAttachments = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    uploads: v.array(attachmentUploadValidator),
  },
  handler: async (ctx, args) => {
    const timestamp = Date.now();
    for (let index = 0; index < args.uploads.length; index++) {
      const upload = args.uploads[index]!;
      await ctx.db.insert("patientAttachments", {
        clinicId: args.clinicId,
        patientId: upload.patientId,
        storageId: upload.storageId,
        fileName: upload.fileName,
        mimeType: upload.mimeType,
        sizeBytes: upload.sizeBytes,
        notes: upload.notes,
        uploadedBy: upload.uploadedBy,
        createdAt: timestamp - index * HOUR_MS,
        updatedAt: timestamp - index * HOUR_MS,
      });
    }

    return { inserted: args.uploads.length };
  },
});

export const getDemoSummary = internalQuery({
  args: {
    clinicId: v.id("clinics"),
  },
  handler: async (ctx, args) => {
    const clinic = await ctx.db.get(args.clinicId);
    return {
      clinicName: clinic?.name ?? null,
      slug: clinic?.slug ?? null,
      counts: await summarize(ctx, args.clinicId),
    };
  },
});

export const seedDemoClinic = internalAction({
  args: {
    reset: v.optional(v.boolean()),
    slug: v.optional(v.string()),
    password: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<DemoSeedResult> => {
    const slug = normalizeSlug(args.slug);
    const password = asPassword(args.password);
    const reset = args.reset ?? true;
    const smokeKey = `demo-seed/smoke/${crypto.randomUUID()}.txt`;

    await putObjectBytes({
      key: smokeKey,
      body: bytes(DEMO_SMOKE_OBJECT),
      contentType: DEMO_ATTACHMENT_CONTENT_TYPE,
    });
    await safeDeleteObject(smokeKey);

    if (reset) {
      const snapshot = await ctx.runQuery(
        internal.internal.demoData.getDemoStorageSnapshot as FunctionReference<
          "query",
          "internal",
          { slug: string },
          DemoStorageSnapshot
        >,
        { slug },
      );
      for (const storageId of snapshot.convexStorageIds) {
        try {
          await ctx.storage.delete(storageId as Id<"_storage">);
        } catch {
          void 0;
        }
      }
      for (const storageId of snapshot.s3StorageIds) {
        await safeDeleteObject(storageId);
      }
    }

    const users: DemoUserSeedInput[] = [];
    for (const user of DEMO_USERS) {
      const seeded = (await ctx.runMutation(
        internal.internal.devUsers.seedVerifiedPasswordUser,
        {
          email: user.email,
          password,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      )) as SeededPasswordUser;
      users.push({
        key: user.key,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        userId: seeded.userId,
      });
    }

    const core = (await ctx.runMutation(
      internal.internal.demoData.seedDemoClinicCore as FunctionReference<
        "mutation",
        "internal",
        {
          slug: string;
          reset: boolean;
          password: string;
          users: DemoUserSeedInput[];
        },
        DemoCoreResult
      >,
      {
        slug,
        reset,
        password,
        users,
      },
    )) as DemoCoreResult;

    for (const upload of core.attachmentUploads) {
      await putObjectBytes({
        key: upload.storageId,
        body: bytes(upload.body),
        contentType: upload.mimeType,
      });
    }

    await ctx.runMutation(
      internal.internal.demoData.insertDemoAttachments as FunctionReference<
        "mutation",
        "internal",
        {
          clinicId: Id<"clinics">;
          uploads: DemoAttachmentUpload[];
        },
        { inserted: number }
      >,
      {
        clinicId: core.clinicId,
        uploads: core.attachmentUploads,
      },
    );

    for (const exportJobId of core.exportJobIdsToProcess) {
      await ctx.runAction(internal.internal.exports.processExportJob, {
        exportJobId,
      });
    }

    const summary = (await ctx.runQuery(
      internal.internal.demoData.getDemoSummary as FunctionReference<
        "query",
        "internal",
        { clinicId: Id<"clinics"> },
        DemoSummaryResult
      >,
      {
        clinicId: core.clinicId,
      },
    )) as DemoSummaryResult;

    return {
      clinicId: core.clinicId,
      slug,
      clinicName: summary.clinicName,
      credentials: core.credentials,
      counts: summary.counts,
      message: `Demo clinic "${summary.clinicName ?? DEMO_CLINIC_NAME}" is ready.`,
    };
  },
});
