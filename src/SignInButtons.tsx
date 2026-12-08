// Shared official sign-in buttons for every RoboSouth LA app.
// Size, corners, font and spacing live here only.
// Brand colors are fixed on purpose: Apple's white button (for dark pages) and
// Google's dark theme button and Facebook's blue button are the companies' official looks, not app theme colors.
// Button is each app's own stock shadcn Button (resolved through the app's "@" alias).
import { Button } from '@/components/ui/button';

type SignInButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  // comingSoon: shows the button grayed out and not clickable, with "Coming soon".
  comingSoon?: boolean;
  // label: other official wording for the same button, e.g. "Continue with Apple" (Apple and Google only).
  label?: string;
};

const shape = 'w-full h-12 text-base font-bold mb-3 gap-3';

export function AppleSignInButton({ onClick, disabled, busy, comingSoon, label = 'Sign in with Apple' }: SignInButtonProps) {
  return (
    <Button
      type="button"
      size="lg"
      className={`${shape} bg-white text-black hover:bg-white/90`}
      disabled={disabled || comingSoon}
      onClick={onClick}
    >
      <svg width="18" height="18" viewBox="0 0 384 512" fill="currentColor" aria-hidden="true">
        <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
      </svg>
      {busy ? 'Please wait…' : label}
      {comingSoon && <span className="text-xs font-semibold">(Coming soon)</span>}
    </Button>
  );
}

export function GoogleSignInButton({ onClick, disabled, busy, comingSoon, label = 'Sign in with Google' }: SignInButtonProps) {
  return (
    <Button
      type="button"
      size="lg"
      className={`${shape} border border-[#8E918F] bg-[#131314] text-[#E3E3E3] hover:bg-[#131314]/90`}
      disabled={disabled || comingSoon}
      onClick={onClick}
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {busy ? 'Please wait…' : label}
      {comingSoon && <span className="text-xs font-semibold">(Coming soon)</span>}
    </Button>
  );
}

// Facebook's official blue button. Opt-in: an app shows it only if it renders it (Robo Marketing).
export function FacebookSignInButton({ onClick, disabled, busy, comingSoon }: SignInButtonProps) {
  return (
    <Button
      type="button"
      size="lg"
      className={`${shape} bg-[#1877F2] text-white hover:bg-[#1877F2]/90`}
      disabled={disabled || comingSoon}
      onClick={onClick}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
      </svg>
      {busy ? 'Please wait…' : 'Sign in with Facebook'}
      {comingSoon && <span className="text-xs font-semibold">(Coming soon)</span>}
    </Button>
  );
}
