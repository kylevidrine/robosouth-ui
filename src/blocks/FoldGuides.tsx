// "Fold-open guides" block: cards of step-by-step guides that open one at a time. Written once here and offered on
// every site; it starts empty unless a site passes starting content. Phone and desktop: one column. Stock shadcn pieces
// from the site (accordion, badge, card). Colors: shadcn theme variables only.
import type { ComponentConfig } from '@puckeditor/core';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface FoldStep {
  title: string;
  detail: string;
}

export interface FoldGuide {
  title: string;
  steps: FoldStep[];
}

export interface FoldGroup {
  icon: string;
  name: string;
  description: string;
  guides: FoldGuide[];
}

export interface FoldGuidesProps {
  groups: FoldGroup[];
}

// The site's own shadcn accordion is either Radix (needs type and collapsible) or Base UI (opens one at a time already).
const oneAtATime = { type: 'single', collapsible: 'true' } as object;

export function createFoldGuidesBlock(startingGroups: FoldGroup[] = []): ComponentConfig<FoldGuidesProps> {
  return {
    label: 'Fold-open guides V1',
    fields: {
      groups: {
        type: 'array',
        label: 'Cards',
        arrayFields: {
          icon: { type: 'text', label: 'Emoji (optional)' },
          name: { type: 'text', label: 'Card title' },
          description: { type: 'textarea', label: 'Text under the card title (optional)' },
          guides: {
            type: 'array',
            label: 'Fold-open sections',
            arrayFields: {
              title: { type: 'text', label: 'Section title' },
              steps: {
                type: 'array',
                label: 'Steps',
                arrayFields: {
                  title: { type: 'text', label: 'Step' },
                  detail: { type: 'textarea', label: 'Details (optional)' },
                },
                defaultItemProps: { title: '', detail: '' },
                getItemSummary: (step: FoldStep) => step.title || 'Step',
              },
            },
            defaultItemProps: { title: '', steps: [] },
            getItemSummary: (guide: FoldGuide) => guide.title || 'Section',
          },
        },
        defaultItemProps: { icon: '', name: '', description: '', guides: [] },
        getItemSummary: (group: FoldGroup) => group.name || 'Card',
      },
    },
    defaultProps: { groups: startingGroups },
    render: ({ groups, puck }) => {
      if (!groups.length) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add cards in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className="site-colors mx-auto flex w-full max-w-3xl flex-col gap-8">
          {groups.map((group, g) => {
            const guides = group.guides ?? [];
            return (
              <Card key={g}>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    {group.icon && <span className="text-2xl">{group.icon}</span>}
                    <div className="flex flex-col gap-1">
                      <CardTitle className="site-heading text-base">{group.name}</CardTitle>
                      {group.description && <p className="text-sm text-muted-foreground">{group.description}</p>}
                    </div>
                    {guides.length > 0 && (
                      <Badge variant="outline" className="ml-auto whitespace-nowrap">
                        {guides.length} {guides.length === 1 ? 'guide' : 'guides'}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <Accordion {...oneAtATime} className="w-full">
                    {guides.map((guide, i) => (
                      <AccordionItem key={i} value={String(i)} className={i === guides.length - 1 ? 'border-b-0' : ''}>
                        <AccordionTrigger className="py-3 text-sm font-medium hover:text-primary hover:no-underline">
                          {guide.title}
                        </AccordionTrigger>
                        <AccordionContent>
                          <ol className="mt-1 flex flex-col gap-4">
                            {(guide.steps ?? []).map((step, s) => (
                              <li key={s} className="flex gap-3">
                                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{s + 1}</span>
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-sm font-medium text-foreground">{step.title}</span>
                                  {step.detail && <span className="text-sm text-muted-foreground">{step.detail}</span>}
                                </div>
                              </li>
                            ))}
                          </ol>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            );
          })}
        </div>
      );
    },
  };
}
