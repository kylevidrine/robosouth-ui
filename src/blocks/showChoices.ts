// A page saved before a choice existed has no value for it, and the editor would show no button selected. This fills
// in, inside the editor only, the value that is already in effect, so the panel shows what the page looks like.
// Every value here MUST match what the block's render does with no value. Nothing is saved until the owner publishes.
import type { ComponentConfig, Config } from '@puckeditor/core';

type Props = Record<string, unknown>;
type Blank = { fields?: Props; items?: Record<string, Props> };

const BLANK: Record<string, Blank> = {
  HighlightCards: { fields: { size: 'normal', width: 'narrow' } },
  SplitSection: { fields: { formSide: 'right', colors: 'purple' } },
  PriceCards: { fields: { style: 'badge', align: 'left' }, items: { plans: { look: 'normal', buttonOpens: 'link' } } },
  ContactCard: { items: { links: { icon: 'link' }, moreLinks: { icon: 'link' } } },
  UpdatesLog: { items: { entries: { status: '' } } },
};

function fill(props: Props, blank: Props) {
  const missing = Object.keys(blank).filter((key) => props[key] === undefined);
  return missing.length ? { ...props, ...Object.fromEntries(missing.map((key) => [key, blank[key]])) } : props;
}

function fillAll(props: Props, { fields = {}, items = {} }: Blank) {
  let next = fill(props, fields);
  for (const [name, blank] of Object.entries(items)) {
    const list = next[name];
    if (!Array.isArray(list)) continue;
    const filled = list.map((item: Props) => fill(item, blank));
    if (filled.some((item, i) => item !== list[i])) next = { ...next, [name]: filled };
  }
  return next;
}

export function showChoices<T extends Config['components']>(components: T): T {
  const out: Config['components'] = { ...components };
  for (const [name, blank] of Object.entries(BLANK)) {
    const block = out[name] as ComponentConfig | undefined;
    if (!block) continue;
    const own = block.resolveData;
    out[name] = {
      ...block,
      // The block's own resolver runs first (for example the colors a newly added block gets).
      resolveData: async (data, params) => {
        const first = own ? await own(data, params) : data;
        const props = { ...data.props, ...first.props };
        return { ...first, props: fillAll(props, blank) };
      },
    } as ComponentConfig;
  }
  return out as T;
}
