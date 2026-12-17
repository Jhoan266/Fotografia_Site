"use client";

import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { useCallback, useState, type ReactNode } from "react";
import { EditorialProvider } from "@/components/marketing/EditorialContext";
import { fontFamily, globalTypographyCSS } from "@/modules/editorial/fonts";
import { defaults, expand, isModule, type Values } from "@/modules/editorial/schema";
import { type Layout } from "@/modules/editorial/design";
import { DesignBridge } from "./DesignBridge";

export function EditorialPreview({ children, locale, messages, media, channels, contactEnabled, design, layout }: {
  children: ReactNode;
  locale: string;
  messages: AbstractIntlMessages;
  media: Values;
  channels: Values;
  contactEnabled: boolean;
  design: Values;
  layout: Layout;
}) {
  const [updates, setUpdates] = useState<Record<string, Values>>({});
  const change = useCallback((module: string, values: Values) => {
    if (!isModule(module)) return;
    const allowed = Object.keys(defaults(locale, module));
    const safeValues = Object.fromEntries(allowed.map((key) => [key, values[key] ?? ""]));
    setUpdates((previous) => ({ ...previous, [module]: safeValues }));
  }, [locale]);
  const liveMessages = { ...messages };
  for (const [module, values] of Object.entries(updates)) {
    if (Object.hasOwn(messages, module)) liveMessages[module] = expand(values) as AbstractIntlMessages;
  }
  const liveDesign = updates.design ?? design;
  return (
    <NextIntlClientProvider locale={locale} messages={liveMessages}>
      <EditorialProvider
        media={updates.media ?? media}
        channels={updates.channels ?? channels}
        contactEnabled={updates.launch ? updates.launch.contactEnabled === "true" : contactEnabled}
      >
        <main className="marketing-site" style={{ fontFamily: fontFamily(liveDesign.bodyFont) }}>
          <style>{globalTypographyCSS(liveDesign)}</style>
          {children}
          <DesignBridge layout={layout} onContent={change} />
        </main>
      </EditorialProvider>
    </NextIntlClientProvider>
  );
}
