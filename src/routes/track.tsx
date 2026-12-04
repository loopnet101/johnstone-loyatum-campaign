import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays, MapPin, Radio, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listPublicActivities, type PublicActivity } from "@/lib/public-content.functions";

const activitiesQueryOptions = queryOptions({
  queryKey: ["public-activities"],
  queryFn: () => listPublicActivities(),
});

type ActivityFilter = "all" | PublicActivity["status"];

const activityFilters: { value: ActivityFilter; label: string }[] = [
  { value: "all", label: "All activity" },
  { value: "scheduled", label: "Upcoming" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const activityStatusStyle: Record<PublicActivity["status"], string> = {
  scheduled: "bg-sun text-ink",
  completed: "bg-highland text-accent-foreground",
  cancelled: "bg-muted text-muted-foreground",
};

const activityStatusLabel: Record<PublicActivity["status"], string> = {
  scheduled: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatActivityDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(date);
}

export const Route = createFileRoute("/track")({
  loader: ({ context }) => context.queryClient.ensureQueryData(activitiesQueryOptions),
  head: () => ({
    meta: [
      { title: "Track Campaign Activity — Johnstone Loyatum, Pokot South" },
      { name: "description", content: "Search published, verified campaign activities and events across Pokot South." },
      { property: "og:title", content: "Track Campaign Activity — Johnstone Loyatum" },
      { property: "og:description", content: "Published, verified campaign activities and events from Pokot South." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TrackPage,
});

function TrackPage() {
  const { data: activities } = useSuspenseQuery(activitiesQueryOptions);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ActivityFilter>("all");
  const [category, setCategory] = useState("all");
  const categories = [...new Set(activities.map((activity) => activity.category.trim()).filter(Boolean))].sort(
    (first, second) => first.localeCompare(second),
  );
  const normalizedSearch = search.trim().toLocaleLowerCase("en-KE");
  const visibleActivities = activities.filter((activity) => {
    const matchesStatus = status === "all" || activity.status === status;
    const matchesCategory = category === "all" || activity.category === category;
    const searchable = `${activity.title} ${activity.description} ${activity.location} ${activity.category}`
      .toLocaleLowerCase("en-KE");
    return matchesStatus && matchesCategory && (!normalizedSearch || searchable.includes(normalizedSearch));
  });

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid max-w-6xl md:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-label="Verified campaign activity" className="min-w-0 border-x border-border">
          <header className="sticky top-0 z-20 border-b border-border bg-background/95 px-5 py-5 backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase text-bead">Pokot South · Public campaign log</p>
                <h1 className="mt-1 font-display text-4xl">Track the work.</h1>
              </div>
              <span className="grid size-11 shrink-0 place-items-center bg-ink text-sun" aria-label="Campaign activity">
                <Radio aria-hidden="true" className="size-5" />
              </span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Only activities published after campaign verification appear here.</p>
          </header>

          <div className="space-y-4 border-b border-border px-5 py-4">
            <label className="relative block">
              <span className="sr-only">Search campaign activity</span>
              <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Search activities, places, topics"
                className="pl-9"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex max-w-full gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by activity status">
                {activityFilters.map((filter) => (
                  <Button
                    key={filter.value}
                    type="button"
                    variant={status === filter.value ? "default" : "outline"}
                    size="sm"
                    aria-pressed={status === filter.value}
                    onClick={() => setStatus(filter.value)}
                  >
                    {filter.label}
                  </Button>
                ))}
              </div>
              {categories.length > 0 ? (
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger aria-label="Filter by category" className="ml-auto w-full sm:w-48">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {categories.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : null}
            </div>
          </div>

          <p className="px-5 py-3 text-sm font-semibold text-muted-foreground" aria-live="polite">
            {visibleActivities.length} {visibleActivities.length === 1 ? "activity" : "activities"}
            {search || status !== "all" || category !== "all" ? " match these filters" : " published"}
          </p>

          {visibleActivities.length > 0 ? (
            <div>
              {visibleActivities.map((activity) => {
                const eventDate = formatActivityDate(activity.event_at);
                const publishedDate = formatActivityDate(activity.published_at);
                return (
                  <article key={activity.id} className="border-t border-border px-5 py-5 transition-colors hover:bg-muted/30">
                    <div className="flex gap-3">
                      <span className="grid size-11 shrink-0 place-items-center bg-bead font-display text-lg text-primary-foreground" aria-hidden="true">
                        JL
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                          <span className="font-extrabold">Johnstone Loyatum</span>
                          <span className="text-muted-foreground">· {publishedDate ? `Published ${publishedDate}` : "Campaign update"}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-1 text-xs font-extrabold uppercase ${activityStatusStyle[activity.status]}`}>
                            {activityStatusLabel[activity.status]}
                          </span>
                          {activity.category ? <span className="text-xs font-semibold text-bead">{activity.category}</span> : null}
                        </div>
                        <h2 className="mt-3 text-xl font-extrabold leading-snug">{activity.title}</h2>
                        {activity.description ? <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-foreground/90">{activity.description}</p> : null}

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-muted-foreground">
                          {eventDate ? (
                            <span className="inline-flex items-center gap-2">
                              <CalendarDays aria-hidden="true" className="size-4 text-bead" />
                              <time dateTime={activity.event_at ?? undefined}>{eventDate}</time>
                            </span>
                          ) : null}
                          {activity.location ? (
                            <span className="inline-flex items-center gap-2">
                              <MapPin aria-hidden="true" className="size-4 text-highland" />
                              {activity.location}
                            </span>
                          ) : null}
                        </div>

                        {activity.media.map((media) => (
                          <figure key={media.id} className="mt-4 overflow-hidden border border-border bg-muted">
                            <img
                              src={media.public_url}
                              alt={media.alt_text || activity.title}
                              loading="lazy"
                              className="aspect-[16/9] w-full object-cover"
                            />
                            {media.caption ? <figcaption className="px-3 py-2 text-xs text-muted-foreground">{media.caption}</figcaption> : null}
                          </figure>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="border-t border-border px-5 py-12">
              <p className="font-display text-3xl">{activities.length === 0 ? "No public activity yet." : "No matching activity."}</p>
              <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
                {activities.length === 0
                  ? "Published campaign activities will appear here after the team verifies their details."
                  : "Try another search or clear the selected filters."}
              </p>
              {activities.length > 0 ? (
                <Button type="button" variant="outline" className="mt-5" onClick={() => { setSearch(""); setStatus("all"); setCategory("all"); }}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          )}
          <div className="border-t border-border px-5 py-7 text-center text-sm font-semibold text-muted-foreground">
            Public record · No unverified claims or sample posts are shown.
          </div>
        </section>

        <aside className="hidden space-y-6 px-5 py-6 md:block">
          <section className="border-y border-border py-5">
            <p className="text-xs font-extrabold uppercase text-bead">Keep moving</p>
            <Link to="/updates" className="mt-3 flex items-center justify-between py-2 text-sm font-bold hover:text-bead">
              Read campaign updates <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <Link to="/join" className="flex items-center justify-between py-2 text-sm font-bold hover:text-bead">
              Send the team a message <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </section>
        </aside>
      </div>
      <footer className="mx-auto max-w-6xl px-5 py-3 text-right">
        <Link to="/admin" className="text-xs font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Campaign team · Preview
        </Link>
      </footer>
    </main>
  );
}