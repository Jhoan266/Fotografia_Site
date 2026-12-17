"use client";
import { createContext, useContext, useMemo } from "react";
import { useLocale } from "next-intl";
import { localizeMedia } from "@/modules/editorial/design";
import { brand, heroImage, aboutImage, gallery } from "@/lib/content";

export const EditorialContext = createContext({
  media: {
    heroImage,
    aboutImage,
    heroAlt: "Fotografía de portada",
    aboutAlt: "Retrato de la fotógrafa",
    ...Object.fromEntries(
      gallery.flatMap((item) => [
        [item.id + "Image", item.src],
        [item.id + "Alt", item.alt],
      ]),
    ),
  } as Record<string, string>,
  contactEnabled: true,
  channels: {
    email: brand.email,
    whatsapp: brand.whatsapp,
    whatsappMessage: brand.whatsappMessage,
  } as Record<string, string>,
});
export const useEditorial = () => useContext(EditorialContext);
export function EditorialProvider({
  children,
  media,
  channels,
  contactEnabled,
}: {
  children: React.ReactNode;
  contactEnabled: boolean;
  media: Record<string, string>;
  channels: Record<string, string>;
}) {
  const locale = useLocale();
  const localized = useMemo(() => localizeMedia(media, locale), [media, locale]);
  return (
    <EditorialContext.Provider value={{ media: localized, channels, contactEnabled }}>
      {children}
    </EditorialContext.Provider>
  );
}
