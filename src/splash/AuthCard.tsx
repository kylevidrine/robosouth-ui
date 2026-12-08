// The card frame for the two-step sign-in (first screen with two buttons, then sign in or open an account).
// Desktop: one narrow card centered on the page. Phone: the card starts lower on the screen, boxes and
// form buttons are taller. The page scrolls itself, so it works even when an app locks body scrolling.
// onClose: shows the close button in the card's corner. The shared footer sits at the bottom of the card.
// Stock shadcn components: Card, Button.
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AppFooter } from '../AppFooter';

type AuthCardProps = {
  children: ReactNode;
  onClose?: () => void;
};

export function AuthCard({ children, onClose }: AuthCardProps) {
  return (
    <div className="h-dvh w-full overflow-y-auto bg-muted/40">
      <div className="flex min-h-full items-center justify-center px-4 py-8 max-md:items-start max-md:px-5 max-md:pt-[max(8.5rem,calc(env(safe-area-inset-top)+2rem))]">
        <Card className="relative w-full max-w-sm shrink-0 py-0">
          <CardContent className="flex flex-col items-center p-6 text-center max-md:pb-7 max-md:pt-0 [&_input]:h-10 max-md:[&_input]:h-12 max-md:[&_button[type=submit]]:h-12">
            {onClose && (
              <Button type="button" variant="ghost" size="icon" className="absolute right-3 top-3" aria-label="Close" onClick={onClose}>
                <X />
              </Button>
            )}
            {children}
            <AppFooter />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
