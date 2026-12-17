import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GalleryClient } from "@/components/client/GalleryClient";
import { PackRequest } from "@/components/client/PackRequest";
import { Icon } from "@/components/ui/Icon";
import { getAuthenticatedSession } from "@/lib/session";
import { createProjectOrder } from "@/modules/orders/actions";
import { getClientProjectGallery } from "@/modules/projects/gallery-queries";
import { isGalleryAvailable } from "@/modules/projects/delivery-policy";
import { GalleryStory } from "@/components/client/GalleryStory";
import { availableStoryItems } from "@/modules/projects/story-policy";
import { AlbumProofViewer } from "@/components/client/AlbumProofViewer";
import { readProofPages } from "@/modules/projects/album-proof-policy";

export default async function ProjectGalleryPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = (await getAuthenticatedSession(true))?.user;
  if (!user) redirect(`/${locale}/login`);
  if (user.mustChangePassword) redirect(`/${locale}/account/password`);
  const t = await getTranslations("client");
  const p = await getTranslations("client.portal");
  const ap = await getTranslations("albumProof");
  const project = await getClientProjectGallery(id, user.id);
  if (!project) notFound();
  if (
    user.role === "CLIENT" &&
    (project.client.userId !== user.id || !isGalleryAvailable(project))
  )
    redirect(`/${locale}/app`);
  const photos = project.photos.map((photo) => ({
    id: photo.id,
    albumId: photo.albumId,
    filename: photo.filename,
    thumbUrl: `/api/media/${photo.thumbKey || photo.storageKey}`,
    previewUrl: `/api/media/${photo.thumbKey || photo.storageKey}?view=large`,
    favorite: photo.favorites.length > 0,
    selected: photo.selections.some((s) => s.status === "SELECTED"),
    comments: photo.comments.map((c) => ({
      id: c.id,
      body: c.body,
      author: c.user.name,
      createdAt: c.createdAt.toISOString(),
    })),
  }));
  const cover = photos.find(photo => photo.id === project.coverPhotoId) ?? photos[0];
  const proof=project.albumProofs[0],proofPages=readProofPages(proof?.pages);
  const story = project.storyEnabled && project.storyIntro.trim()
    ? availableStoryItems(project.storyItems,new Set(photos.map(photo=>photo.id))).map(item=>{
      const photo=photos.find(photo=>photo.id===item.photoId)!;
      return {id:photo.id,src:photo.previewUrl,caption:item.caption,filename:photo.filename};
    }) : [];
  return (
    <div className="portal-gallery-page">
      <section className="portal-gallery-cover">
        {cover && (
          <Image
            src={cover.thumbUrl}
            alt=""
            fill
            sizes="100vw"
            unoptimized
            priority
          />
        )}
        <div className="portal-gallery-cover-shade" />
        <div className="portal-gallery-cover-content">
          <Link href={`/${locale}/app`} className="portal-gallery-back">
            <Icon name="arrow" width="15" />
            {p("mySessions")}
          </Link>
          <div className="portal-gallery-title">
            <p className="portal-eyebrow">
              <Icon name="lock" width="12" />
              {p("privateGallery")}
            </p>
            <h1>{project.title}</h1>
            <p>
              {project.sessionDate && (
                <>
                  <span>
                    {new Intl.DateTimeFormat(locale, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "Europe/Madrid",
                    }).format(project.sessionDate)}
                  </span>
                  <span className="portal-meta-dot" />
                </>
              )}
              <span>{t("photos", { count: photos.length })}</span>
            </p>
          </div>
          <span className="portal-cover-stamp">{p("madeForYou")}</span>
        </div>
      </section>
      {proof&&proofPages&&<nav className="proof-shortcuts" aria-label={ap("nav")}><a href="#gallery-photos">{ap("allPhotos")}</a><a href="#album-proof">{ap("openReview")} ↗</a></nav>}
      {story.length>0 && <GalleryStory key={project.storyVersion} title={project.storyTitle} intro={project.storyIntro} photos={story} />}
      <section id="gallery-photos" tabIndex={-1} className="portal-gallery-content">
        <div className="portal-gallery-intro">
          <div>
            <p className="portal-eyebrow">{p("yourStoryInImages")}</p>
            <h2>{p("galleryIntro")}</h2>
          </div>
          <p>{p("galleryInstructions")}</p>
        </div>
        <GalleryClient locale={locale} projectId={project.id} photos={photos}
          selectionVersion={project.selectionVersion} selectionConfirmedAt={project.selectionConfirmedAt?.toISOString() ?? null}
          canConfirm={user.role === "CLIENT"}
          albums={project.albums.map(a => ({ id: a.id, name: a.name }))}
          downloadsEnabled={user.role === "ADMIN" || project.downloadsEnabled} />
      </section>
      {proof&&proofPages&&<AlbumProofViewer key={proof.id} projectId={project.id} canReview={user.role==="CLIENT"} proof={{id:proof.id,title:proof.title,version:proof.version,approvedAt:proof.approvedAt?.toISOString()??null,comments:proof.comments.map(c=>({id:c.id,page:c.page,text:c.text})),pages:proofPages.map(page=>({caption:page.caption,photos:page.photoIds.map(id=>{const photo=photos.find(p=>p.id===id);return photo?{id:photo.id,src:photo.previewUrl,filename:photo.filename}:null;})}))}}/>}
      {project.packs.length > 0 && (
        <section className="portal-albums">
          <div className="portal-albums-heading">
            <div>
              <p className="portal-eyebrow">{p("beyondTheScreen")}</p>
              <h2>{p("albumTitle")}</h2>
            </div>
            <p>{p("albumIntro")}</p>
          </div>
          <ul className="portal-album-grid">
            {project.packs.map(({ pack }) => (
              <li key={pack.id}>
                <span className="portal-album-icon">
                  <Icon name="projects" width="32" height="32" />
                </span>
                <div className="portal-album-details">
                  <h3>{pack.name}</h3>
                  <p>{pack.description}</p>
                  <strong>
                    {new Intl.NumberFormat(locale, {
                      style: "currency",
                      currency: pack.currency,
                    }).format(pack.priceCents / 100)}
                  </strong>
                  <PackRequest
                    action={createProjectOrder.bind(null, project.id, pack.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
