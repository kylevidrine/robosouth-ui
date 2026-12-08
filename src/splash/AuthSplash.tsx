// First screen of the two-step sign-in: logo, app name, one tagline, then "Open an account" (filled) and
// "Sign in" (outline). Opt-in: an app gets it only by rendering it. Same card on phone and desktop (AuthCard).
// Stock shadcn components: Card, Button.
import { Button } from '@/components/ui/button';
import { AuthCard } from './AuthCard';
import { AuthCardBrand } from './AuthCardBrand';

type AuthSplashProps = {
  logoSrc: string;
  appName: string;
  logoBordered?: boolean;
  tagline: string;
  onOpenAccount: () => void;
  onSignIn: () => void;
  openAccountLabel?: string;
  signInLabel?: string;
  // notice: one short message under the buttons.
  notice?: string;
};

export function AuthSplash({ logoSrc, appName, logoBordered, tagline, onOpenAccount, onSignIn, openAccountLabel = 'Open an account', signInLabel = 'Sign in', notice }: AuthSplashProps) {
  return (
    <AuthCard>
      <AuthCardBrand logoSrc={logoSrc} appName={appName} bordered={logoBordered} belowSpacing="splash" />
      <p className="mb-10 text-base text-muted-foreground">{tagline}</p>
      <Button type="button" size="lg" className="mb-3 h-12 w-full text-base font-bold" onClick={onOpenAccount}>
        {openAccountLabel}
      </Button>
      <Button type="button" size="lg" variant="outline" className="h-12 w-full text-base font-bold" onClick={onSignIn}>
        {signInLabel}
      </Button>
      {notice && <p className="mt-4 text-center text-sm">{notice}</p>}
    </AuthCard>
  );
}
