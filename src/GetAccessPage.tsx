// Shared "Get access" page shown right after sign-in: enter a beta code, or buy.
// Layout, sizes and wording live here only. Each app passes its own name, logo and handlers.
// Input and Button are each app's own stock shadcn components.
// onBuy / buyLabel: leave both out for an app that only uses beta codes (no Buy button, no OR divider).
// onStartTrial: when passed, the code box is replaced by one "Start free trial" button.
// plansOnly: no code box and no trial button, only the buy buttons.
// background: only for apps whose page is not on the shadcn theme yet.
import type { FormEvent, ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthPage, AuthError } from './AuthPage';
import { AppLogo } from './AppLogo';
import { AppLabel } from './AppLabel';
import { OrDivider } from './OrDivider';

type GetAccessPageProps = {
  // logo: for an app with no logo image yet, the same element its sign-in page shows. Leave logoSrc and logoAlt out then.
  logo?: ReactNode;
  logoSrc?: string;
  logoAlt?: string;
  logoBordered?: boolean;
  appName: string;
  email: string;
  accessCode: string;
  onAccessCodeChange: (value: string) => void;
  onSubmitCode: (e: FormEvent<HTMLFormElement>) => void;
  onStartTrial?: () => void;
  plansOnly?: boolean;
  onBuy?: () => void;
  buyLabel?: string;
  onSignOut: () => void;
  busy?: boolean;
  error?: string | null;
  notice?: string;
  background?: string;
  labelColor?: string;
  // extra: optional fields an app needs before the code or buy step (the Bar App asks business type and company name here).
  extra?: ReactNode;
  // tiers: optional list of buy buttons (Basic, Pro, Growth) shown stacked under the OR divider.
  // Each tier is a normal buy button that calls its own onBuy.
  // When tiers is left out, the page uses onBuy / buyLabel exactly as before.
  tiers?: { name: 'Basic' | 'Pro' | 'Growth'; label: string; onBuy: () => void }[];
};

export function GetAccessPage(props: GetAccessPageProps) {
  const { logo, logoSrc, logoAlt, logoBordered, email, accessCode, onAccessCodeChange, onSubmitCode, onBuy, buyLabel, onSignOut, busy, error, notice, background, labelColor, appName, extra, tiers, onStartTrial, plansOnly } = props;
  const hasTiers = !!tiers && tiers.length > 0;
  const canBuy = hasTiers || (!!onBuy && !!buyLabel);
  const introBuy = hasTiers ? tiers[0].label : buyLabel;
  return (
    <AuthPage background={background}>
      {logo ?? (logoSrc && logoAlt ? <AppLogo src={logoSrc} alt={logoAlt} bordered={logoBordered} /> : null)}
      <AppLabel color={labelColor}>{appName}</AppLabel>
      <h1 className="text-2xl font-bold mb-2">Get access</h1>
      <p className="text-base leading-relaxed text-muted-foreground mb-6">
        Signed in as {email}. {plansOnly ? 'Choose a plan.' : onStartTrial ? (canBuy ? 'Start your free trial, or choose a plan.' : 'Start your free trial.') : canBuy ? `Enter your beta access code, or ${hasTiers ? 'choose a plan' : introBuy && introBuy.toLowerCase().startsWith('buy') ? introBuy.charAt(0).toLowerCase() + introBuy.slice(1) : introBuy}.` : 'Enter your beta access code.'}
      </p>
      {notice && <p className="text-sm text-center mb-4">{notice}</p>}
      {extra}
      {plansOnly ? null : onStartTrial ? (
        <Button type="button" size="lg" className="w-full h-12 text-base font-bold" disabled={busy} onClick={onStartTrial}>
          {busy ? 'Please wait…' : 'Start free trial'}
        </Button>
      ) : (
      <form onSubmit={onSubmitCode} className="w-full flex flex-col gap-3">
        <Input id="access-code" placeholder="Beta access code" autoComplete="off" value={accessCode} onChange={(e) => onAccessCodeChange(e.target.value)} required />
        <Button type="submit" size="lg" className="w-full h-12 text-base font-bold" disabled={busy}>
          {busy ? 'Please wait…' : 'Use beta code'}
        </Button>
      </form>
      )}
      {canBuy && (
        <>
          {!plansOnly && <OrDivider />}
          {hasTiers ? (
            <div className="w-full flex flex-col gap-3">
              {tiers.map((tier) => (
                <Button key={tier.name} type="button" variant="outline" size="lg" className="w-full h-12 text-base font-bold" disabled={busy} onClick={tier.onBuy}>
                  {tier.label}
                </Button>
              ))}
            </div>
          ) : (
            <Button type="button" variant="outline" size="lg" className="w-full h-12 text-base font-bold" disabled={busy} onClick={onBuy}>
              {buyLabel}
            </Button>
          )}
        </>
      )}
      <AuthError message={error} />
      <Button type="button" variant="ghost" className="w-full mt-3" onClick={onSignOut}>
        Sign out
      </Button>
    </AuthPage>
  );
}
