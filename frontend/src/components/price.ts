const grossFirstClassName =
  "tabular-nums [&_.price]:flex [&_.price]:flex-col [&_.amount]:block [&_.amount--netto]:order-1 [&_br]:hidden [&_small]:[font-size:inherit]";

const formerPriceClassName =
  "[&_del]:text-mute [&_del_.amount]:text-small [&_del_.amount]:font-normal [&_del_.amount]:text-mute [&_del:has(.amount--netto)]:hidden";

export const priceClassName = `${grossFirstClassName} [&_.amount]:text-body [&_.amount]:font-semibold [&_.amount]:text-ink [&_.amount--netto]:text-small [&_.amount--netto]:font-normal [&_.amount--netto]:text-mute ${formerPriceClassName}`;

export const productPagePriceClassName = `${grossFirstClassName} [&_.price>.amount:not(.amount--netto)]:text-figure lg:[&_.price>.amount:not(.amount--netto)]:text-title [&_.amount]:font-bold [&_.amount]:text-ink [&_.amount--netto]:text-body [&_.amount--netto]:font-semibold ${formerPriceClassName}`;
