import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HomeView } from "@/components/marketing/HomeView";
import { requireRole } from "@/lib/session";
import { getEditorState } from "@/modules/site-design/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Vista privada del borrador, solo para el administrador y para el iframe del diseñador. */
export default async function SitePreviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireRole("ADMIN"))) notFound();
  const { draft } = await getEditorState();
  return <HomeView locale={locale} doc={draft} editing />;
}
