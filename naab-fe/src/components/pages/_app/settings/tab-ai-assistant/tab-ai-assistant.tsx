import { useState } from 'react';
import { api } from '@/lib/convex/api';
import { Sparkle } from '@phosphor-icons/react';
import { useAction, useMutation, useQuery } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/utils/common/cn';

const TOPUP_PACKS = [
  { id: 'ai_tokens_100k' as const, tokens: 100_000, label: '100k tokens' },
  { id: 'ai_tokens_1m' as const, tokens: 1_000_000, label: '1M tokens' },
  { id: 'ai_tokens_10m' as const, tokens: 10_000_000, label: '10M tokens' }
];

export function TabAiAssistant() {
  const { t } = useTranslation();
  const usage = useQuery(api.aiAssistant.getUsage, {});
  const settings = useQuery(api.aiAssistant.getSettings, {});
  const topUps = useQuery(api.aiAssistant.listTopUpHistory, { limit: 25 });
  const updateSettings = useMutation(api.aiAssistant.updateSettings);
  const purchaseTopUp = useAction(api.aiAssistant.purchaseTopUp);

  const [purchasing, setPurchasing] = useState<string | null>(null);

  const handlePurchase = async (pack: (typeof TOPUP_PACKS)[number]['id']) => {
    setPurchasing(pack);
    try {
      const successUrl = `${window.location.origin}/settings?tab=aiAssistant&topup=success`;
      const cancelUrl = `${window.location.origin}/settings?tab=aiAssistant&topup=cancelled`;
      const result = await purchaseTopUp({ pack, successUrl, cancelUrl });
      if (result?.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(
        t('ai.settings.topup.failed', {
          defaultValue: 'Could not start checkout: {{error}}',
          error: msg
        })
      );
    } finally {
      setPurchasing(null);
    }
  };

  const handleToggle = async (
    field:
      | 'autoExecuteSafeWrites'
      | 'allowExternalProviders'
      | 'saveVoiceTranscripts'
      | 'redactPii',
    value: boolean
  ) => {
    try {
      await updateSettings({ [field]: value } as never);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg);
    }
  };

  const used = usage?.used ?? 0;
  const allowance = usage?.planAllowance ?? 0;
  const topUp = usage?.topUpAvailable ?? 0;
  const remaining = usage?.remaining ?? 0;
  const total = allowance + topUp;
  const usedPct =
    total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  return (
    <div className="flex flex-col gap-6 pt-4 pb-8">
      <Card className="p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Sparkle weight="fill" className="text-primary size-5" />
          <h3 className="text-base font-semibold">
            {t('ai.settings.usage.title', { defaultValue: 'Token usage' })}
          </h3>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">
            {t('ai.settings.usage.usedLabel', {
              defaultValue: '{{used}} / {{total}} tokens',
              used: used.toLocaleString(),
              total: total.toLocaleString()
            })}
          </span>
          <span className="font-medium">
            {t('ai.settings.usage.remaining', {
              defaultValue: '{{remaining}} remaining',
              remaining: remaining.toLocaleString()
            })}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-background-subtle overflow-hidden">
          <div
            className={cn(
              'h-full transition-[width]',
              usedPct >= 90
                ? 'bg-destructive'
                : usedPct >= 75
                  ? 'bg-amber-500'
                  : 'bg-primary'
            )}
            style={{ width: `${usedPct}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-text-tertiary">
          <span>
            {t('ai.settings.usage.plan', {
              defaultValue: 'Plan allowance: {{n}}',
              n: allowance.toLocaleString()
            })}
          </span>
          <span>
            {t('ai.settings.usage.topUps', {
              defaultValue: 'Top-ups: {{n}}',
              n: topUp.toLocaleString()
            })}
          </span>
        </div>
      </Card>
      <Card className="p-4 flex flex-col gap-3">
        <h3 className="text-base font-semibold">
          {t('ai.settings.topup.title', { defaultValue: 'Buy more tokens' })}
        </h3>
        <p className="text-sm text-text-secondary">
          {t('ai.settings.topup.description', {
            defaultValue:
              'Top-up packs are added to your balance and drained when you exceed your monthly plan allowance.'
          })}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TOPUP_PACKS.map((pack) => (
            <Card key={pack.id} className="p-3 flex flex-col gap-2">
              <span className="text-sm font-semibold">{pack.label}</span>
              <span className="text-xs text-text-tertiary">
                {pack.tokens.toLocaleString()} tokens
              </span>
              <Button
                size="sm"
                variant="primary"
                disabled={purchasing !== null}
                onClick={() => handlePurchase(pack.id)}
              >
                {purchasing === pack.id
                  ? t('ai.settings.topup.purchasing', {
                      defaultValue: 'Opening checkout…'
                    })
                  : t('ai.settings.topup.buy', { defaultValue: 'Buy' })}
              </Button>
            </Card>
          ))}
        </div>
      </Card>
      <Card className="p-4 flex flex-col gap-3">
        <h3 className="text-base font-semibold">
          {t('ai.settings.preferences.title', {
            defaultValue: 'Assistant preferences'
          })}
        </h3>
        <ToggleRow
          label={t('ai.settings.preferences.autoExecute', {
            defaultValue: 'Auto-execute safe write actions'
          })}
          description={t('ai.settings.preferences.autoExecuteDesc', {
            defaultValue:
              'Skip the confirmation card for non-destructive write tools.'
          })}
          value={settings?.autoExecuteSafeWrites === true}
          onChange={(v) => handleToggle('autoExecuteSafeWrites', v)}
        />
        <Separator />
        <ToggleRow
          label={t('ai.settings.preferences.allowExternal', {
            defaultValue: 'Allow external AI providers'
          })}
          description={t('ai.settings.preferences.allowExternalDesc', {
            defaultValue:
              'Send conversations to remote providers (OpenAI, Anthropic) when configured. Local Ollama is unaffected.'
          })}
          value={settings?.allowExternalProviders === true}
          onChange={(v) => handleToggle('allowExternalProviders', v)}
        />
        <Separator />
        <ToggleRow
          label={t('ai.settings.preferences.redactPii', {
            defaultValue: 'Redact PII before sending to remote providers'
          })}
          description={t('ai.settings.preferences.redactPiiDesc', {
            defaultValue:
              'Mask phone numbers, emails, and government ids in remote requests.'
          })}
          value={settings?.redactPii !== false}
          onChange={(v) => handleToggle('redactPii', v)}
        />
        <Separator />
        <ToggleRow
          label={t('ai.settings.preferences.saveVoiceTranscripts', {
            defaultValue: 'Save voice transcripts'
          })}
          description={t('ai.settings.preferences.saveVoiceTranscriptsDesc', {
            defaultValue: 'Persist voice-to-text transcripts in conversations.'
          })}
          value={settings?.saveVoiceTranscripts === true}
          onChange={(v) => handleToggle('saveVoiceTranscripts', v)}
        />
      </Card>
      <Card className="p-4 flex flex-col gap-3">
        <h3 className="text-base font-semibold">
          {t('ai.settings.history.title', {
            defaultValue: 'Top-up history'
          })}
        </h3>
        {!topUps || topUps.length === 0 ? (
          <p className="text-sm text-text-tertiary">
            {t('ai.settings.history.empty', {
              defaultValue: 'No top-ups yet.'
            })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {topUps.map((row) => (
              <li
                key={String(row.id)}
                className="py-2 flex items-center justify-between text-sm"
              >
                <div className="flex flex-col">
                  <span className="font-medium">{row.pack}</span>
                  <span className="text-xs text-text-tertiary">
                    {new Date(row.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span>
                    {row.tokensRemaining.toLocaleString()} /{' '}
                    {row.tokens.toLocaleString()}
                  </span>
                  <span
                    className={cn(
                      'text-xs uppercase tracking-wide',
                      row.status === 'succeeded'
                        ? 'text-green-600'
                        : row.status === 'failed'
                          ? 'text-destructive'
                          : 'text-text-tertiary'
                    )}
                  >
                    {row.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow(props: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-medium">{props.label}</span>
        {props.description ? (
          <span className="text-xs text-text-tertiary mt-0.5">
            {props.description}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={props.value}
        onClick={() => props.onChange(!props.value)}
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors',
          props.value ? 'bg-primary' : 'bg-background-subtle'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform',
            props.value ? 'translate-x-4' : 'translate-x-0.5'
          )}
        />
      </button>
    </div>
  );
}
