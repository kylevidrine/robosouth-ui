// Shared email form that opens under the email buttons (sign in or create account).
// Boxes, spacing, button size and wording live here only.
// Input and Button are each app's own stock shadcn components.
// onDarkPage / buttonColor: only for apps whose page is not on the shadcn theme yet
// (Sports Network keeps its see-through white boxes and red button).
// Optional, all off by default: submitLabel / busyLabel (button words), passwordToggle (show or hide the password),
// tallButton (the full-size button), className (replaces the top spacing).
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export type EmailFormMode = 'signin' | 'signup';

type EmailFormProps = {
  mode: EmailFormMode;
  values: { name: string; email: string; password: string };
  onChange: (field: 'name' | 'email' | 'password', value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  busy?: boolean;
  onDarkPage?: boolean;
  buttonColor?: string;
  buttonTextColor?: string;
  submitLabel?: string;
  busyLabel?: string;
  passwordToggle?: boolean;
  tallButton?: boolean;
  className?: string;
};

export function EmailForm({ mode, values, onChange, onSubmit, busy, onDarkPage, buttonColor, buttonTextColor, submitLabel, busyLabel, passwordToggle, tallButton, className = 'mt-4' }: EmailFormProps) {
  const signup = mode === 'signup';
  const [showPassword, setShowPassword] = useState(false);
  const inputClass = onDarkPage ? 'text-white placeholder:text-white/50' : undefined;
  const inputStyle = onDarkPage ? { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.3)' } : undefined;
  return (
    <form onSubmit={onSubmit} className={`w-full flex flex-col gap-3 text-left ${className}`}>
      {signup && (
        <Input id="name" placeholder="Your name" autoComplete="name" className={inputClass} style={inputStyle}
          value={values.name} onChange={(e) => onChange('name', e.target.value)} required />
      )}
      <Input id="email" type="email" placeholder="Email address" autoComplete="email" className={inputClass} style={inputStyle}
        value={values.email} onChange={(e) => onChange('email', e.target.value)} required />
      <div className="relative">
        <Input id="password" type={showPassword ? 'text' : 'password'} placeholder={signup ? 'Password (8+ characters)' : 'Password'}
          autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined}
          className={`${inputClass ?? ''} ${passwordToggle ? 'pr-11' : ''}`} style={inputStyle}
          value={values.password} onChange={(e) => onChange('password', e.target.value)} required />
        {passwordToggle && (
          <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 my-auto"
            aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        )}
      </div>
      <Button type="submit" className={`w-full font-bold ${tallButton ? 'h-12 text-base' : 'h-11 text-sm'}`} disabled={busy}
        style={buttonColor ? { backgroundColor: buttonColor, color: buttonTextColor ?? '#FFFFFF' } : undefined}>
        {busy ? (busyLabel ?? (signup ? 'Creating account…' : 'Signing in…')) : (submitLabel ?? (signup ? 'Create account' : 'Sign in'))}
      </Button>
    </form>
  );
}
