import { useState } from 'react';
import { api } from '@/lib/convex/api';
import type { Id } from '@convex-be/_generated/dataModel';
import { useAction, useMutation } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/utils/common/cn';

export interface ProposedAction {
  id: string;
  name: string;
  arguments: string;
  side: 'read' | 'write' | 'destructive';
}

interface ProposedActionCardProps {
  conversationId: string;
  action: ProposedAction;
  onResolved?: () => void;
}

export function ProposedActionCard({
  conversationId,
  action,
  onResolved
}: ProposedActionCardProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<'confirm' | 'cancel' | null>(null);
  const executeToolCall = useAction(api.aiAssistant.executePendingToolCall);
  const cancelToolCall = useMutation(api.aiAssistant.cancelToolCall);

  const isDestructive = action.side === 'destructive';
  const argsPreview = formatArgsPreview(action.arguments);

  const handleConfirm = async () => {
    setBusy('confirm');
    try {
      await executeToolCall({
        conversationId: conversationId as unknown as Id<'aiConversations'>,
        toolCallId: action.id,
        confirmationPhrase: isDestructive ? 'CONFIRM' : undefined
      });
      onResolved?.();
    } catch (err) {
      toast.error(
        t('ai.action.confirmFailed', {
          defaultValue: 'Could not run that action.'
        })
      );
      console.error(err);
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = async () => {
    setBusy('cancel');
    try {
      await cancelToolCall({
        conversationId: conversationId as unknown as Id<'aiConversations'>,
        toolCallId: action.id
      });
      onResolved?.();
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card
      className={cn(
        'w-full p-3 flex flex-col gap-2 border',
        isDestructive
          ? 'border-destructive/40 bg-destructive/5'
          : 'border-primary/30 bg-primary/5'
      )}
      data-action-id={action.id}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {t(`ai.toolSide.${action.side}`, {
              defaultValue:
                action.side === 'destructive'
                  ? 'Destructive action'
                  : action.side === 'write'
                    ? 'Pending action'
                    : 'Read action'
            })}
          </span>
          <span className="text-sm font-semibold text-text-primary truncate">
            {humanizeToolName(action.name)}
          </span>
          {argsPreview ? (
            <pre className="mt-1 text-xs text-text-tertiary whitespace-pre-wrap wrap-break-word font-mono max-h-32 overflow-auto">
              {argsPreview}
            </pre>
          ) : null}
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <Button
          size="sm"
          variant="ghost"
          onClick={handleCancel}
          disabled={busy !== null}
        >
          {t('ai.action.cancel', { defaultValue: 'Cancel' })}
        </Button>
        <Button
          size="sm"
          variant={isDestructive ? 'destructive' : 'primary'}
          onClick={handleConfirm}
          disabled={busy !== null}
        >
          {busy === 'confirm'
            ? t('ai.action.confirming', { defaultValue: 'Working…' })
            : isDestructive
              ? t('ai.action.confirmDestructive', {
                  defaultValue: 'Yes, do it'
                })
              : t('ai.action.confirm', { defaultValue: 'Confirm' })}
        </Button>
      </div>
    </Card>
  );
}

function humanizeToolName(name: string): string {
  return name
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

function formatArgsPreview(json: string): string | null {
  if (!json || json.trim().length === 0) return null;
  try {
    const obj = JSON.parse(json);
    if (typeof obj !== 'object' || obj === null) return json;
    const entries = Object.entries(obj as Record<string, unknown>);
    if (entries.length === 0) return null;

    return entries.map(([k, v]) => `${k}: ${stringifyValue(v)}`).join('\n');
  } catch {
    return json;
  }
}

function stringifyValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);

  return JSON.stringify(v);
}
