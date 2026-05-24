import type { TFunction } from 'i18next';
import z from 'zod';

export type UniqueNameDuplicateContext = () => {
  existing: { id: string; name: string }[];
  editingId: string | null;
};

const normalizeName = (value: string) => value.trim().toLowerCase();

export function superRefineUniqueName(
  getContext: UniqueNameDuplicateContext | undefined,
  t: TFunction,
  messageKey: string
) {
  return (data: { name: string }, ctx: z.RefinementCtx) => {
    if (!getContext) return;
    const { existing, editingId } = getContext();
    const name = normalizeName(data.name);
    if (
      existing.some(
        (item) => item.id !== editingId && normalizeName(item.name) === name
      )
    ) {
      ctx.addIssue({ code: 'custom', message: t(messageKey), path: ['name'] });
    }
  };
}
