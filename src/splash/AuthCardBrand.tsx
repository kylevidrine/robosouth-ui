// App logo and app name at the top of the sign-in card, the same size on phone and desktop.
// bordered: for logos whose background matches the card (outline shows the shape).
// belowSpacing: space under the name ("splash" sits closer to the tagline).
type AuthCardBrandProps = {
  logoSrc: string;
  appName: string;
  bordered?: boolean;
  belowSpacing?: 'splash' | 'form';
};

export function AuthCardBrand({ logoSrc, appName, bordered = false, belowSpacing = 'form' }: AuthCardBrandProps) {
  return (
    <>
      <img src={logoSrc} alt={appName} className={`mb-4 mt-6 size-28 rounded-3xl object-contain ${bordered ? 'border-2 border-border' : ''}`} />
      <p className={`text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground ${belowSpacing === 'splash' ? 'mb-3' : 'mb-6'}`}>{appName}</p>
    </>
  );
}
