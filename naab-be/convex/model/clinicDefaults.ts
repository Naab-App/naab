import type { AllergyDangerLevel, TreatmentScope } from "@naab/shared/clinical";
import { DEFAULT_TREATMENT_SCOPE } from "@naab/shared/clinical";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { buildSearchText } from "./searchText";

type WriteCtx = Pick<MutationCtx, "db">;

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export const DEFAULT_MEDICINE_COUNT = 10;
export const DEFAULT_ALLERGY_COUNT = 19;
export const DEFAULT_TREATMENT_COUNT = 15;
export const DEFAULT_STOCK_ITEM_COUNT = 11;

interface DefaultMedicineSeed {
  drugName: string;
  dosage: string;
  route: string;
  frequency: string;
  duration: string;
  specialInstructions: string;
}

interface DefaultAllergySeed {
  name: string;
  dangerLevel: AllergyDangerLevel;
  description: string;
}

interface DefaultTreatmentSeed {
  name: string;
  price: number;
  color: string;
  scope: TreatmentScope;
}

interface DefaultStockItemSeed {
  name: string;
  assetValue: number;
}

function buildMedicineSearchText(medicine: DefaultMedicineSeed): string {
  return buildSearchText(
    medicine.drugName,
    medicine.drugName,
    medicine.dosage,
    medicine.route,
    medicine.frequency,
    medicine.duration,
    medicine.specialInstructions,
  );
}

function buildAllergySearchText(allergy: DefaultAllergySeed): string {
  return buildSearchText(allergy.name, allergy.description);
}

function buildTreatmentSearchText(treatment: DefaultTreatmentSeed): string {
  return buildSearchText(treatment.name);
}

function buildStockItemSearchText(stockItem: DefaultStockItemSeed): string {
  return buildSearchText(stockItem.name);
}

const DEFAULT_MEDICINES: readonly DefaultMedicineSeed[] = [
  {
    drugName: "سيفاليكسين",
    dosage: "500 ملغ",
    route: "مضمضة فموية",
    frequency: "كل 6 ساعات",
    duration: "7 أيام",
    specialInstructions: "يُمكن تناوله مع الطعام",
  },
  {
    drugName: "أموكسيسيلين",
    dosage: "500 ملغ",
    route: "مضمضة فموية",
    frequency: "كل 8 ساعات",
    duration: "7 أيام",
    specialInstructions: "يُؤخذ بعد الطعام عند حدوث اضطراب معدي",
  },
  {
    drugName: "أموكسيسيلين مع حمض كلافولانيك",
    dosage: "1 غرام",
    route: "مضمضة فموية",
    frequency: "كل 12 ساعة",
    duration: "7 أيام",
    specialInstructions: "يُفضل بعد الوجبات",
  },
  {
    drugName: "كليندامايسين",
    dosage: "300 ملغ",
    route: "مضمضة فموية",
    frequency: "كل 6 ساعات",
    duration: "5 أيام",
    specialInstructions: "يُشرب معه ماء كافٍ وتجنب الاستلقاء مباشرة",
  },
  {
    drugName: "فلورايد الصوديوم جل 1.1%",
    dosage: "طبقة رقيقة أو تطبيق موضعي",
    route: "موضعي",
    frequency: "مرة يوميًا أو حسب الخطة",
    duration: "14 يومًا",
    specialInstructions: "عدم الأكل أو الشرب لمدة 30 دقيقة بعد الاستخدام",
  },
  {
    drugName: "ميكونازول جل فموي",
    dosage: "2.5 مل",
    route: "موضعي داخل الفم",
    frequency: "4 مرات يوميًا",
    duration: "7 أيام",
    specialInstructions: "يُترك داخل الفم أطول مدة ممكنة قبل البلع",
  },
  {
    drugName: "تريامسينولون معجون فموي",
    dosage: "طبقة رقيقة",
    route: "موضعي",
    frequency: "مرتان يوميًا",
    duration: "5 إلى 7 أيام",
    specialInstructions: "يُوضع بعد تجفيف المنطقة بلطف",
  },
  {
    drugName: "ليدوكايين جل 2%",
    dosage: "كمية موضعية صغيرة",
    route: "موضعي",
    frequency: "3 إلى 4 مرات يوميًا عند اللزوم",
    duration: "3 أيام",
    specialInstructions: "يُوضع على المنطقة المؤلمة فقط",
  },
  {
    drugName: "بنزيدامين",
    dosage: "15 مل",
    route: "مضمضة فموية",
    frequency: "3 مرات يوميًا",
    duration: "5 أيام",
    specialInstructions: "يُستخدم للمضمضة ثم يُبصق",
  },
  {
    drugName: "أموكسيسيلين",
    dosage: "500 ملغ",
    route: "مضمضة",
    frequency: "مرتان يوميًا",
    duration: "7 إلى 14 يومًا",
    specialInstructions: "عدم الأكل أو الشرب لمدة 30 دقيقة بعد الاستخدام",
  },
];

const DEFAULT_ALLERGIES: readonly DefaultAllergySeed[] = [
  {
    name: "القفازات الطبية",
    dangerLevel: "danger",
    description:
      "قد ترتبط بحساسية تلامسية أو حساسية من اللاتكس أو المواد المصاحبة لها",
  },
  {
    name: "الفلورايد الموضعي",
    dangerLevel: "normal",
    description: "قد يسبب تهيجًا موضعيًا أو حساسية خفيفة في حالات قليلة",
  },
  {
    name: "الأكريليك السني",
    dangerLevel: "normal",
    description: "قد يسبب حساسية تلامسية أو تهيجًا لدى بعض المرضى أو الفنيين",
  },
  {
    name: "البيتادين",
    dangerLevel: "normal",
    description: "مطهر قد يسبب تهيجًا أو حساسية تلامسية لدى بعض الأشخاص",
  },
  {
    name: "يود",
    dangerLevel: "danger",
    description:
      "قد يذكره بعض المرضى ضمن الحساسية خاصة مع المطهرات أو مواد التباين",
  },
  {
    name: "بنزوكائين",
    dangerLevel: "danger",
    description: "يُستخدم أحيانًا موضعيًا وقد يسبب حساسية أو تهيجًا في بعض الحالات",
  },
  {
    name: "أرتيكائين",
    dangerLevel: "normal",
    description:
      "مخدر موضعي قد يسبب تفاعلاً تحسسيًا أو أعراضًا غير مرغوبة لدى بعض المرضى",
  },
  {
    name: "ليدوكائين",
    dangerLevel: "danger",
    description: "من مواد التخدير الشائعة وقد يُسجّل كحساسية قبل أي إجراء سني",
  },
  {
    name: "سيفالكسين",
    dangerLevel: "danger",
    description:
      "مضاد حيوي قد يؤدي إلى تفاعل تحسسي عند من لديهم حساسية لبعض الأدوية",
  },
  {
    name: "أموكسيسيلين",
    dangerLevel: "danger",
    description:
      "قد يسبب حساسية دوائية تتراوح بين طفح جلدي وتفاعل شديد لدى بعض المرضى",
  },
  {
    name: "زيت القرنفل",
    dangerLevel: "normal",
    description:
      "قد يسبب تهيجًا أو حساسية موضوعية في الفم أو الجلد عند بعض المرضى",
  },
  {
    name: "كلورهكسيدين",
    dangerLevel: "normal",
    description: "قد يؤدي إلى تفاعل تحسسي يشمل حكة أو طفحًا أو تهيجًا بعد الاستخدام",
  },
  {
    name: "مضادات الالتهاب",
    dangerLevel: "normal",
    description:
      "قد تسبب حساسية دوائية تظهر كطفح جلدي أو تورم أو ضيق تنفس لدى بعض المرضى",
  },
  {
    name: "أسبرين",
    dangerLevel: "normal",
    description:
      "قد يسبب تفاعلاً تحسسيًا أو يزيد أعراض الحساسية التنفسية عند بعض المرضى",
  },
  {
    name: "إيبوبروفين",
    dangerLevel: "normal",
    description: "قد يؤدي إلى حساسية دوائية تشمل طفحًا أو حكة أو تورمًا بعد تناوله",
  },
  {
    name: "النيكل",
    dangerLevel: "danger",
    description: "يسبب غالبًا حساسية تلامسية تظهر كاحمرار أو حكة أو طفح جلدي",
  },
  {
    name: "المخدرات الموضعية",
    dangerLevel: "danger",
    description:
      "قد تسبب تفاعلاً تحسسيًا لدى بعض المرضى ويجب الانتباه لها قبل الإجراء الطبي",
  },
  {
    name: "المطاط الطبيعي",
    dangerLevel: "danger",
    description: "قد يسبب حساسية عند التلامس مثل الحكة أو التورم أو الطفح",
  },
  {
    name: "بنسلين",
    dangerLevel: "danger",
    description: "قد يسبب تفاعلاً شديدًا لدى بعض المرضى",
  },
];

const DEFAULT_TREATMENTS: readonly DefaultTreatmentSeed[] = [
  {
    name: "إعادة ترميم حشوة سن",
    price: 20,
    color: "#E6B422",
    scope: "tooth",
  },
  {
    name: "حشوة كومبوزيت أمامية صغيرة",
    price: 70,
    color: "#E040FB",
    scope: "tooth",
  },
  {
    name: "حشوة كومبوزيت خلفية صغيرة",
    price: 80,
    color: "#1E88E5",
    scope: "tooth",
  },
  {
    name: "حشوة كومبوزيت خلفية متوسطة",
    price: 100,
    color: "#F9A825",
    scope: "tooth",
  },
  {
    name: "تركيب تاج بورسلان",
    price: 750,
    color: "#00695C",
    scope: "tooth",
  },
  {
    name: "تركيب تاج زيركون",
    price: 1000,
    color: "#43A047",
    scope: "tooth",
  },
  {
    name: "إعادة علاج عصب",
    price: 450,
    color: "#E53935",
    scope: "tooth",
  },
  {
    name: "علاج عصب ضرس",
    price: 300,
    color: "#7CB342",
    scope: "tooth",
  },
  {
    name: "حشوة تجميلية",
    price: 80,
    color: "#00ACC1",
    scope: "tooth",
  },
  {
    name: "تركيب تقويم",
    price: 250,
    color: "#2E7D32",
    scope: "full_mouth",
  },
  {
    name: "تركيب زيركونيم",
    price: 1000,
    color: "#8E24AA",
    scope: "tooth",
  },
  {
    name: "خلع ضرس",
    price: 20,
    color: "#039BE5",
    scope: "tooth",
  },
  {
    name: "حشوة عادية",
    price: 60,
    color: "#FF8F00",
    scope: "tooth",
  },
  {
    name: "علاج عصب سن أمامي",
    price: 120,
    color: "#C62828",
    scope: "tooth",
  },
  {
    name: "تنظيف اسنان",
    price: 50,
    color: "#00897B",
    scope: "full_mouth",
  },
];

export const DEFAULT_TREATMENT_SCOPE_BY_NAME: Readonly<
  Record<string, TreatmentScope>
> = Object.fromEntries(
  DEFAULT_TREATMENTS.map((treatment) => [treatment.name, treatment.scope]),
) as Record<string, TreatmentScope>;

export const DEFAULT_TOOTH_TREATMENT_COUNT = DEFAULT_TREATMENTS.filter(
  (treatment) => treatment.scope === "tooth",
).length;

export const DEFAULT_FULL_MOUTH_TREATMENT_COUNT = DEFAULT_TREATMENTS.filter(
  (treatment) => treatment.scope === "full_mouth",
).length;

export const DEFAULT_JAW_TREATMENT_COUNT = DEFAULT_TREATMENTS.filter(
  (treatment) => treatment.scope === "jaw",
).length;

const DEFAULT_STOCK_ITEMS: readonly DefaultStockItemSeed[] = [
  { name: "فرايز حفر سنية", assetValue: 60 },
  { name: "بوند لاصق سني", assetValue: 75 },
  { name: "مادة تخريش حمضية", assetValue: 40 },
  { name: "خرطوش تخدير موضعي", assetValue: 95 },
  { name: "إبر تخدير سنية", assetValue: 30 },
  { name: "رؤوس شفط جراحية", assetValue: 28 },
  { name: "أكواب مضمضة", assetValue: 10 },
  { name: "شاش معقم", assetValue: 12 },
  { name: "لفائف قطن أسنان", assetValue: 18 },
  { name: "كمامات طبية", assetValue: 20 },
  { name: "قفازات فحص لاتكس", assetValue: 35 },
];

async function seedDefaultMedicines(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
): Promise<void> {
  for (const medicine of DEFAULT_MEDICINES) {
    const templateId = await ctx.db.insert("prescriptionTemplates", {
      clinicId,
      name: medicine.drugName,
      searchText: buildMedicineSearchText(medicine),
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    await ctx.db.insert("prescriptionTemplateMedications", {
      clinicId,
      templateId,
      drugName: medicine.drugName,
      dosage: medicine.dosage,
      route: medicine.route,
      frequency: medicine.frequency,
      duration: medicine.duration,
      specialInstructions: medicine.specialInstructions,
      sortOrder: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}

async function seedDefaultAllergies(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
): Promise<void> {
  for (const allergy of DEFAULT_ALLERGIES) {
    await ctx.db.insert("allergies", {
      clinicId,
      name: allergy.name,
      dangerLevel: allergy.dangerLevel,
      description: allergy.description,
      searchText: buildAllergySearchText(allergy),
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}

async function seedDefaultTreatments(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
): Promise<void> {
  for (const [index, treatment] of DEFAULT_TREATMENTS.entries()) {
    await ctx.db.insert("treatments", {
      clinicId,
      name: treatment.name,
      price: treatment.price,
      color: treatment.color.toUpperCase(),
      scope: treatment.scope ?? DEFAULT_TREATMENT_SCOPE,
      sortOrder: index,
      isActive: true,
      searchText: buildTreatmentSearchText(treatment),
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}

async function seedDefaultStockItems(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
): Promise<void> {
  for (const stockItem of DEFAULT_STOCK_ITEMS) {
    await ctx.db.insert("stockItems", {
      clinicId,
      name: stockItem.name,
      assetValue: stockItem.assetValue,
      lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
      isActive: true,
      searchText: buildStockItemSearchText(stockItem),
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}

export async function seedDefaultClinicCatalog(
  ctx: WriteCtx,
  input: {
    clinicId: Id<"clinics">;
    timestamp: number;
  },
): Promise<void> {
  await seedDefaultMedicines(ctx, input.clinicId, input.timestamp);
  await seedDefaultAllergies(ctx, input.clinicId, input.timestamp);
  await seedDefaultTreatments(ctx, input.clinicId, input.timestamp);
  await seedDefaultStockItems(ctx, input.clinicId, input.timestamp);
}
