import { setRequestLocale } from "next-intl/server";
import { HomeView } from "@/components/marketing/HomeView";
import { getPublishedDoc } from "@/modules/site-design/queries";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HomeView locale={locale} doc={await getPublishedDoc()} />;
}
