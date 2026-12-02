import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPublicArticle } from "@/lib/public-content.functions";

const articleQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: ["public-article", slug],
    queryFn: async () => {
      const article = await getPublicArticle({ data: slug });
      if (!article) throw notFound();
      return article;
    },
  });

function formatPublishedDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "long" }).format(date);
}

export const Route = createFileRoute("/updates/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(articleQueryOptions(params.slug)),
  head: ({ loaderData }) => {
    const article = loaderData;
    const title = article?.seo_title?.trim() || article?.title || "Campaign update";
    const description = article?.seo_description?.trim() || article?.summary || "Updates from Johnstone Loyatum's Pokot South campaign.";
    const image = article?.cover?.public_url;
    const absoluteImage = image?.startsWith("https://") ? image : undefined;

    return {
      meta: [
        { title: `${title} — Johnstone Loyatum` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: absoluteImage ? "summary_large_image" : "summary" },
        ...(absoluteImage
          ? [
              { property: "og:image", content: absoluteImage },
              { name: "twitter:image", content: absoluteImage },
            ]
          : []),
      ],
    };
  },
  component: ArticlePage,
  errorComponent: () => (
    <main className="min-h-[65svh] px-5 py-16 text-center">
      <h1 className="font-display text-4xl">Update unavailable.</h1>
      <p className="mt-3 text-muted-foreground">Please try again later.</p>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/updates">Back to updates</Link>
      </Button>
    </main>
  ),
  notFoundComponent: () => (
    <main className="min-h-[65svh] px-5 py-16 text-center">
      <h1 className="font-display text-4xl">Update not found.</h1>
      <p className="mt-3 text-muted-foreground">This update may have been removed or is not public.</p>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/updates">Back to updates</Link>
      </Button>
    </main>
  ),
});

function ArticlePage() {
  const { slug } = Route.useParams();
  const { data: article } = useSuspenseQuery(articleQueryOptions(slug));
  const paragraphs = article.body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const publishedDate = formatPublishedDate(article.published_at);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <article className="mx-auto max-w-3xl px-5 py-10 md:py-16">
        <Link to="/updates" className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> All updates
        </Link>
        <header className="mt-8 border-b border-border pb-7">
          <p className="text-sm font-bold uppercase text-bead">{article.category || "Campaign update"}</p>
          <h1 className="mt-3 font-display text-5xl leading-tight sm:text-6xl">{article.title}</h1>
          {article.summary ? <p className="mt-5 text-xl leading-relaxed text-muted-foreground">{article.summary}</p> : null}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-muted-foreground">
            {publishedDate ? (
              <span className="inline-flex items-center gap-2">
                <CalendarDays aria-hidden="true" className="size-4 text-bead" />
                <time dateTime={article.published_at ?? undefined}>{publishedDate}</time>
              </span>
            ) : null}
            {article.author_name ? <span>{article.author_name}</span> : null}
          </div>
        </header>

        {article.cover ? (
          <figure className="mt-8 overflow-hidden border border-border bg-muted">
            <img
              src={article.cover.public_url}
              alt={article.cover.alt_text || article.title}
              className="aspect-video w-full object-cover"
              loading="eager"
            />
            {article.cover.caption ? (
              <figcaption className="px-4 py-3 text-sm text-muted-foreground">{article.cover.caption}</figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="mt-8 space-y-5 text-lg leading-relaxed text-foreground/90">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => <p key={`${article.id}-${index}`}>{paragraph}</p>)
          ) : article.summary ? (
            <p>{article.summary}</p>
          ) : null}
        </div>
      </article>
    </main>
  );
}