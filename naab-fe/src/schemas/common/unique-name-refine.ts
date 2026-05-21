import type { TFunction } from 'i18next';
import z from 'zod';

interface NamedEntity {
  id: string;
  name: string;
}

export type UniqueNameDuplicateContext = () => {
  existing: NamedEntity[];
  editingId: string | null;
};

export function superRefineUniqueName(
  getContext: UniqueNameDuplicateContext | undefined,
  t: TFunction,
  messageKey: string
) {
  return (data: { name: string }, ctx: z.RefinementCtx) => {
    if (!getContext) return;

    const { existing, editingId } = getContext();
    const normalized = data.name.trim().toLowerCase();
    const duplicate = existing.some(
      (item) =>
        item.id !== editingId && item.name.trim().toLowerCase() === normalized
    );

    if (duplicate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: t(messageKey),
        path: ['name']
      });
    }
  };
}
