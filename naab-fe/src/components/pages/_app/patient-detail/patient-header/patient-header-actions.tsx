import { memo } from 'react';
import type { PriorityActionKey } from '@/@types/pages/_app/patient-detail/patient-header/patient-header-actions';
import {
  CalendarPlusIcon,
  ChatCircleDotsIcon,
  DotsThreeVerticalIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PhoneIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { cn } from '@/utils/common/cn';

interface PatientHeaderActionsProps {
  patientHeader: PatientHeaderHook;
}

const MAX_VISIBLE_PRIORITY_ACTIONS = 2;

function PatientHeaderActionsComponent(props: PatientHeaderActionsProps) {
  const { t } = useTranslation();
  const patient = props.patientHeader.patient;

  if (!patient) {
    return null;
  }

  const priorityActionKeys: PriorityActionKey[] = [];
  if (props.patientHeader.canCreateVisit) {
    priorityActionKeys.push('addVisit');
  }
  if (props.patientHeader.contactAction === 'call') {
    priorityActionKeys.push('call');
  }
  if (props.patientHeader.canUploadAttachments) {
    priorityActionKeys.push('uploadFiles');
  }
  const visiblePriorityActionKeys = new Set<PriorityActionKey>(
    priorityActionKeys.slice(0, MAX_VISIBLE_PRIORITY_ACTIONS)
  );
  const overflowPriorityActionKeys = priorityActionKeys.slice(
    MAX_VISIBLE_PRIORITY_ACTIONS
  );

  return (
    <div className="relative z-10 flex shrink-0 items-center gap-2 self-center">
      {visiblePriorityActionKeys.has('addVisit') && (
        <Button
          variant="outline"
          size="equal"
          className="sm:w-auto sm:px-3"
          prefixIcon={CalendarPlusIcon}
          onClick={props.patientHeader.handleOpenCreateVisit}
        >
          <span className="hidden sm:inline">
            {t('patientDetail.addVisitAction')}
          </span>
        </Button>
      )}
      {visiblePriorityActionKeys.has('call') && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant={
                  props.patientHeader.isPhoneCopied ? 'success' : 'outline'
                }
                size="equal"
                className={cn(
                  'sm:w-auto sm:px-3',
                  COPY_CONTROL_TRANSITION_CLASSNAME
                )}
                prefixIcon={PhoneIcon}
                onPointerDown={props.patientHeader.handlePhoneCallPointerDown}
                onPointerCancel={
                  props.patientHeader.handlePhoneCallPointerCancel
                }
                onClick={props.patientHeader.handlePhoneCallClick}
              />
            }
          >
            <span className="hidden sm:inline">
              {props.patientHeader.phoneActionLabel}
            </span>
          </TooltipTrigger>
          <TooltipPopup>
            <span dir="ltr">{props.patientHeader.patientPhone}</span>
          </TooltipPopup>
        </Tooltip>
      )}
      {visiblePriorityActionKeys.has('uploadFiles') && (
        <Button
          variant="outline"
          size="equal"
          className="sm:w-auto sm:px-3"
          prefixIcon={FileArrowUpIcon}
          onClick={props.patientHeader.openUploadDialog}
        >
          <span className="hidden sm:inline">
            {t('patientDetail.uploadFilesAction')}
          </span>
        </Button>
      )}
      <Menu>
        <MenuTrigger
          render={
            <IconButton
              variant="outline"
              size="equal"
              icon={DotsThreeVerticalIcon}
              iconProps={{ className: 'size-5' }}
              tooltip={false}
            />
          }
        />
        <MenuPopup align="end" className="w-52">
          {props.patientHeader.canEditPatient && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.editPatientDialog.openDialog}
            >
              <PencilSimpleIcon className="size-4" />
              {t('patientDetail.edit')}
            </MenuItem>
          )}
          {overflowPriorityActionKeys.includes('addVisit') && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.handleOpenCreateVisit}
            >
              <CalendarPlusIcon className="size-4" />
              {t('patientDetail.addVisitAction')}
            </MenuItem>
          )}
          {overflowPriorityActionKeys.includes('call') && (
            <MenuItem
              className="cursor-pointer"
              onPointerDown={props.patientHeader.handlePhoneCallPointerDown}
              onPointerCancel={props.patientHeader.handlePhoneCallPointerCancel}
              onClick={props.patientHeader.handlePhoneCallClick}
            >
              <PhoneIcon className="size-4" />
              {props.patientHeader.phoneActionLabel}
            </MenuItem>
          )}
          {overflowPriorityActionKeys.includes('uploadFiles') && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.openUploadDialog}
            >
              <FileArrowUpIcon className="size-4" />
              {t('patientDetail.uploadFilesAction')}
            </MenuItem>
          )}
          {props.patientHeader.canManageFamily && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.openAddToFamilyDialog}
            >
              <UsersFourIcon className="size-4" />
              {patient.familyId
                ? t('families.dialog.editTitle')
                : t('families.action.addToFamily')}
            </MenuItem>
          )}
          {props.patientHeader.hasPhone && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.handleOpenSendSmsDialog}
            >
              <ChatCircleDotsIcon className="size-4" />
              {t('patientDetail.smsAction')}
            </MenuItem>
          )}
        </MenuPopup>
      </Menu>
    </div>
  );
}

function arePatientHeaderActionsPropsEqual(
  prev: PatientHeaderActionsProps,
  next: PatientHeaderActionsProps
) {
  const prevHeader = prev.patientHeader;
  const nextHeader = next.patientHeader;

  return (
    prevHeader.patient === nextHeader.patient &&
    prevHeader.canCreateVisit === nextHeader.canCreateVisit &&
    prevHeader.canEditPatient === nextHeader.canEditPatient &&
    prevHeader.canUploadAttachments === nextHeader.canUploadAttachments &&
    prevHeader.canManageFamily === nextHeader.canManageFamily &&
    prevHeader.contactAction === nextHeader.contactAction &&
    prevHeader.isPhoneCopied === nextHeader.isPhoneCopied &&
    prevHeader.patientPhone === nextHeader.patientPhone &&
    prevHeader.phoneActionLabel === nextHeader.phoneActionLabel &&
    prevHeader.hasPhone === nextHeader.hasPhone &&
    prevHeader.editPatientDialog.openDialog ===
      nextHeader.editPatientDialog.openDialog &&
    prevHeader.handleOpenCreateVisit === nextHeader.handleOpenCreateVisit &&
    prevHeader.handlePhoneCallPointerDown ===
      nextHeader.handlePhoneCallPointerDown &&
    prevHeader.handlePhoneCallPointerCancel ===
      nextHeader.handlePhoneCallPointerCancel &&
    prevHeader.handlePhoneCallClick === nextHeader.handlePhoneCallClick &&
    prevHeader.openUploadDialog === nextHeader.openUploadDialog &&
    prevHeader.openAddToFamilyDialog === nextHeader.openAddToFamilyDialog &&
    prevHeader.handleOpenSendSmsDialog === nextHeader.handleOpenSendSmsDialog
  );
}

export const PatientHeaderActions = memo(
  PatientHeaderActionsComponent,
  arePatientHeaderActionsPropsEqual
);
