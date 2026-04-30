export function RoutePending() {
  return (
    <main className="flex h-dvh overflow-hidden bg-background-base text-text-primary">
      <aside className="hidden w-16 shrink-0 border-e border-border-default bg-background-surface md:block" />
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border-default px-4">
          <div className="h-8 w-8 rounded-full bg-background-elevated" />
          <div className="h-2 w-24 rounded-full bg-muted" />
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          <div className="h-9 w-full max-w-sm rounded-md bg-background-elevated" />
          <div className="h-11 rounded-md bg-background-surface" />
          <div className="grid gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-11 rounded-md border border-border-default bg-background-base"
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
