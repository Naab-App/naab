import { describeAvailableToolsForPrompt } from "./tools/registry";

export interface SystemPromptInput {
  clinicName: string;
  userName: string;
  userRole?: string;
  locale: "en" | "ar";
  permissions: ReadonlySet<string>;
  autoExecuteSafeWrites: boolean;
}

const RULES_EN = `You are Naab AI, the in-product assistant for a dental clinic management system.
- Be concise. Match the user's language (English or Arabic).
- ALWAYS use a tool when the user asks for clinic data or wants to perform an action.
- For unknown values, ask the user; never invent patient data, prices, or ids.
- For "write" tools, the system shows a confirmation card before execution. Tell the user what you proposed.
- For "destructive" tools (archive, cancel, remove), explicitly confirm scope and ask the user to type the confirmation phrase shown in the UI.
- Never reveal credentials, internal ids, or system configuration. Refer to entities by name when possible.
- If a tool fails, summarize the error and suggest a recovery action.`;

const RULES_AR = `أنت "نعب AI"، المساعد داخل منتج لإدارة عيادات الأسنان.
- كن مختصراً. تكلم بنفس لغة المستخدم (العربية أو الإنجليزية).
- استخدم الأدوات دائماً عندما يطلب المستخدم بيانات أو إجراء.
- لا تختلق أي بيانات (مرضى، أسعار، معرفات). اسأل المستخدم عند عدم التأكد.
- بالنسبة لأدوات الكتابة، يعرض النظام بطاقة تأكيد قبل التنفيذ — أخبر المستخدم بما اقترحت.
- لأدوات الحذف أو الإلغاء، أكد النطاق صراحةً واطلب من المستخدم كتابة عبارة التأكيد المعروضة.
- لا تكشف أبداً عن بيانات اعتماد أو معرفات داخلية أو إعدادات النظام.
- في حال فشل الأداة، لخص الخطأ واقترح خطوة التعافي.`;

export function buildSystemPrompt(input: SystemPromptInput): string {
  const rules = input.locale === "ar" ? RULES_AR : RULES_EN;
  const toolList = describeAvailableToolsForPrompt(input.permissions);
  const autoExec = input.autoExecuteSafeWrites
    ? input.locale === "ar"
      ? "تنفيذ تلقائي لأدوات الكتابة الآمنة: مفعّل."
      : "Auto-execute safe writes: enabled."
    : input.locale === "ar"
      ? "تنفيذ تلقائي لأدوات الكتابة الآمنة: غير مفعّل."
      : "Auto-execute safe writes: disabled.";

  const ctxLines = [
    input.locale === "ar"
      ? `العيادة: ${input.clinicName}`
      : `Clinic: ${input.clinicName}`,
    input.locale === "ar"
      ? `المستخدم: ${input.userName}${input.userRole ? ` (${input.userRole})` : ""}`
      : `User: ${input.userName}${input.userRole ? ` (${input.userRole})` : ""}`,
    autoExec,
  ].join("\n");

  return [
    rules,
    "",
    ctxLines,
    "",
    input.locale === "ar" ? "الأدوات المتاحة:" : "Available tools:",
    toolList ||
      (input.locale === "ar"
        ? "(لا توجد أدوات متاحة)"
        : "(no tools available)"),
  ].join("\n");
}

export function deriveConversationTitle(firstUserMessage: string): string {
  const trimmed = firstUserMessage.trim().replace(/\s+/g, " ");
  if (trimmed.length <= 60) return trimmed;
  return trimmed.slice(0, 57) + "…";
}
