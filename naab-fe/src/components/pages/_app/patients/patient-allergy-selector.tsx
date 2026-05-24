import type { Dispatch, SetStateAction } from 'react';
import { CheckIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TagCombobox } from '@/components/common/tag-combobox';
import { TruncateText } from '@/components/common/truncate-text';
import { badgeVariants } from '@/components/ui/badge';
import type {
  InputComboboxMultiSelectRenderOptionContext,
  InputComboboxMultiSelectRenderTagContext
} from '@/components/ui/input-combobox-multi-select';
import type { AllergyResponse } from '@/lib/convex/data/allergies/types';
import {
  getAllergyDangerBadgeVariant,
  getAllergyDangerOptionDotClassName,
  getAllergyDangerTagInteractionClassName
} from '@/utils/common/allergy-badge';
import { cn } from '@/utils/common/cn';

const TAG_LABEL_CLASSNAME = 'min-w-0 max-w-[120px] sm:max-w-[180px]';

interface PatientAllergySelectorAllergies {
  all: AllergyResponse[];
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
}

interface PatientAllergySelectorProps {
  allergies: PatientAllergySelectorAllergies;
  disabled?: boolean;
}

interface PatientAllergyTagProps {
  allergy: AllergyResponse;
  disabled?: boolean;
  ctx: InputComboboxMultiSelectRenderTagContext;
}

function PatientAllergyTag(props: PatientAllergyTagProps) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      className={cn(
        badgeVariants({
          variant: getAllergyDangerBadgeVariant(props.allergy.dangerLevel)
        }),
        'max-w-full min-w-0 shrink cursor-pointer gap-1',
        'transition-colors duration-150',
        getAllergyDangerTagInteractionClassName(props.allergy.dangerLevel),
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-1',
        props.disabled && 'pointer-events-none opacity-50'
      )}
      onClick={(event) => {
        event.stopPropagation();
        props.ctx.onRemove();
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <TruncateText as="span" className={TAG_LABEL_CLASSNAME}>
        {props.allergy.name}
      </TruncateText>
      <XIcon className="size-3 shrink-0 opacity-90" />
    </button>
  );
}

interface PatientAllergyOptionProps {
  allergy: AllergyResponse;
  ctx: InputComboboxMultiSelectRenderOptionContext;
}

function PatientAllergyOption(props: PatientAllergyOptionProps) {
  return (
    <button
      type="button"
      onClick={props.ctx.onSelect}
      className={cn(
        'flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-sm bg-transparent px-2 py-2.5 text-sm outline-hidden select-none transition-[color] duration-200 overflow-hidden',
        'text-text-secondary [&_span]:text-inherit',
        props.ctx.selected && 'text-text-primary',
        props.ctx.isUnderSlab && 'text-secondary-foreground',
        props.ctx.selected && props.ctx.isUnderSlab && 'text-secondary-foreground'
      )}
    >
      <span
        className={cn(
          'size-2.5 rounded-full shrink-0',
          getAllergyDangerOptionDotClassName(props.allergy.dangerLevel)
        )}
      />
      <TruncateText as="span" className="min-w-0 flex-1 text-start">
        {props.allergy.name}
      </TruncateText>
      {props.ctx.selected && (
        <CheckIcon
          className="size-4 shrink-0 ms-auto text-current"
          weight="bold"
        />
      )}
    </button>
  );
}

export function PatientAllergySelector(props: PatientAllergySelectorProps) {
  const { t } = useTranslation();

  return (
    <TagCombobox
      items={props.allergies.all}
      selectedIds={props.allergies.selectedIds}
      onSelectedIdsChange={props.allergies.setSelectedIds}
      getItemId={(item) => item.id}
      placeholder={t('patientAllergies.comboboxPlaceholder')}
      emptyLabel={t('patientAllergies.comboboxEmpty')}
      noMatchLabel={t('patientAllergies.comboboxNoSearchMatch')}
      disabled={props.disabled}
      renderTag={(allergy, ctx) => (
        <PatientAllergyTag
          allergy={allergy}
          disabled={props.disabled}
          ctx={ctx}
        />
      )}
      renderOption={(allergy, ctx) => (
        <PatientAllergyOption allergy={allergy} ctx={ctx} />
      )}
    />
  );
}
