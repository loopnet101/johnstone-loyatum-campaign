import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listPublicArticles } from "@/lib/public-content.functions";

const articlesQueryOptions = queryOptions({
  queryKey: ["public-articles"],
  queryFn: () => listPublicArticles(),
});

function formatPublishedDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "long", timeZone: "Africa/Nairobi" }).format(date);
}

export const Route = createFileRoute("/updates/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(articlesQueryOptions),
  head: () => ({
    meta: [
      { title: "Campaign Updates — Johnstone Loyatum, Pokot South" },
      { name: "description", content: "Read published campaign announcements and updates for Pokot South." },
      { property: "og:title", content: "Campaign Updates — Johnstone Loyatum" },
      { property: "og:description", content: "Published announcements and updates from the Johnstone Loyatum campaign." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UpdatesArchivePage,
});

function UpdatesArchivePage() {
  const { data: articles } = useSuspenseQuery(articlesQueryOptions);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const categories = [...new Set(articles.map((article) => article.category.trim()).filter(Boolean))].sort(
    (first, second) => first.localeCompare(second),
  );
  const normalizedSearch = search.trim().toLocaleLowerCase("en-KE");
  const visibleArticles = articles.filter((article) => {
    const matchesCategory = category === "all" || article.category === category;
    const searchable = `${article.title} ${article.summary} ${article.category} ${article.body}`.toLocaleLowerCase("en-KE");
    return matchesCategory && (!normalizedSearch || searchable.includes(normalizedSearch));
  });

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto max-w-5xl px-5 py-10 md:py-16">
        <header className="border-b border-border pb-7">
          <p className="text-sm font-bold uppercase text-bead">Pokot South · Campaign desk</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-5xl sm:text-6xl">Campaign updates.</h1>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                Announcements and articles published by the campaign team.
              </p>
            </div>
            <Link to="/track" className="inline-flex items-center gap-2 pb-1 text-sm font-bold text-bead underline underline-offset-4">
              Track public activity <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </header>

        <div className="space-y-4 border-b border-border py-5">
          <label className="relative block max-w-2xl">
            <span className="sr-only">Search campaign updates</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search updates"
              className="pl-9"
            />
          </label>
          {categories.length > 0 ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by update category">
              <Button type="button" size="sm" variant={category === "all" ? "default" : "outline"} aria-pressed={category === "all"} onClick={() => setCategory("all")}>
                All updates
              </Button>
              {categories.map((item) => (
                <Button key={item} type="button" size="sm" variant={category === item ? "default" : "outline"} aria-pressed={category === item} onClick={() => setCategory(item)}>
                  {item}
                </Button>
              ))}
            </div>
          ) : null}
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {visibleArticles.length} {visibleArticles.length === 1 ? "update" : "updates"}
            {search || category !== "all" ? " match these filters" : " published"}
          </p>
        </div>

        {visibleArticles.length > 0 ? (
          <div>
            {visibleArticles.map((article) => {
              const publishedDate = formatPublishedDate(article.published_at);
              return (
                <Link
                  key={article.id}
                  to="/updates/$slug"
                  params={{ slug: article.slug }}
                  className="group block border-b border-border py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <article className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
                    {article.cover ? (
                      <img
                        src={article.cover.public_url}
                        alt={article.cover.alt_text || article.title}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover sm:aspect-square"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-muted-foreground">
                        {article.category ? <span className="font-bold uppercase text-bead">{article.category}</span> : null}
                        {publishedDate ? (
                          <time dateTime={article.published_at ?? undefined} className="inline-flex items-center gap-2">
                            <CalendarDays aria-hidden="true" className="size-4" /> {publishedDate}
                          </time>
                        ) : null}
                      </div>
                      <h2 className="mt-3 text-2xl font-extrabold leading-snug group-hover:text-bead">{article.title}</h2>
                      {article.summary ? <p className="mt-2 text-base leading-relaxed text-muted-foreground">{article.summary}</p> : null}
                      {article.author_name ? <p className="mt-3 text-sm font-semibold text-muted-foreground">By {article.author_name}</p> : null}
                      <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-bead">
                        Read update <ArrowUpRight aria-hidden="true" className="size-4" />
                      </span>
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="py-12">
            <h2 className="font-display text-3xl">{articles.length === 0 ? "No public updates yet." : "No matching updates."}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
              {articles.length === 0
                ? "Official campaign articles will appear here once they are reviewed and published."
                : "Try another search or clear the selected category."}
            </p>
            {articles.length > 0 ? (
              <Button type="button" variant="outline" className="mt-5" onClick={() => { setSearch(""); setCategory("all"); }}>
                Clear filters
              </Button>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
}