import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

function PatientInformationGridSkeleton(props: { itemCount: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
      {Array.from({ length: props.itemCount }).map((_, index) => (
        <div
          key={`patient-information-item-${index}`}
          className="flex min-w-0 flex-col gap-1 overflow-hidden"
        >
          <Skeleton className="h-3 w-16 rounded-md" />
          <Skeleton className="h-4 w-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}

function PatientSectionHeaderSkeleton(props: { actionWidth?: string }) {
  return (
    <div className="flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="h-5 w-36 rounded-md" />
      </div>
      {props.actionWidth ? (
        <Skeleton className="h-9 rounded-md" style={{ width: props.actionWidth }} />
      ) : null}
    </div>
  );
}

export function PatientHeaderSkeleton() {
  return (
    <div className="flex sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <div className="flex items-center gap-3 md:gap-4">
        <Skeleton className="size-14 md:size-18 rounded-full" />
        <div className="flex flex-col gap-2 items-start min-w-0">
          <Skeleton className="h-6 w-40 rounded-md" />
          <Skeleton className="h-8 w-56 rounded-lg" />
        </div>
      </div>
      <div className="flex items-center gap-2 self-center">
        <Skeleton className="size-10 sm:h-10 sm:w-28 rounded-md" />
        <Skeleton className="size-10 sm:h-10 sm:w-28 rounded-md" />
        <Skeleton className="size-10 rounded-md" />
      </div>
    </div>
  );
}

export function PatientInformationSkeleton() {
  return (
    <div className="flex min-w-0 flex-col overflow-y-auto overflow-x-hidden flex-1 min-h-0 px-0.5 pt-4 hide-scrollbar">
      <section className="flex flex-col gap-3">
        <PatientSectionHeaderSkeleton />
        <PatientInformationGridSkeleton itemCount={6} />
      </section>
      <Separator className="my-6" />
      <section className="flex flex-col gap-3">
        <PatientSectionHeaderSkeleton />
        <PatientInformationGridSkeleton itemCount={5} />
      </section>
      <Separator className="my-6" />
      <section className="flex flex-col gap-3">
        <PatientSectionHeaderSkeleton />
        <div className="flex min-w-0 flex-wrap gap-1.5 overflow-hidden">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
      </section>
      <section className="flex flex-col gap-3 flex-1 min-h-0 mt-6 pt-6 border-t">
        <PatientSectionHeaderSkeleton actionWidth="6.5rem" />
        <div className="grid gap-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`attachment-skeleton-${index}`}
              className="group relative flex items-center gap-3 p-3 rounded-xl border border-border-default bg-background-card"
            >
              <Skeleton className="size-14 rounded-full shrink-0" />
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <Skeleton className="h-4 w-36 rounded-md" />
                <div className="flex items-center gap-2 flex-wrap">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-3 w-16 rounded-md" />
                </div>
              </div>
              <Skeleton className="size-8 rounded-md shrink-0" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function PatientTeethDiagramSkeleton() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background-surface">
      <div className="flex flex-1 min-h-0">
        <div className="hidden md:flex flex-col w-90 shrink-0 m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
          <div className="px-2 pt-2 pb-2 space-y-1.5 h-full">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={`visit-card-skeleton-${index}`}
                className="h-28 w-full rounded-xl"
              />
            ))}
          </div>
        </div>
        <div className="flex items-center flex-1 min-w-0 h-[calc(100vh-111px)] flex-col bg-background-default overflow-hidden px-4 py-6">
          <div className="flex h-full w-full max-w-4xl items-center justify-center rounded-2xl border border-border-default bg-background-base">
            <div className="grid grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton
                  key={`tooth-skeleton-${index}`}
                  className="size-12 md:size-16 rounded-xl"
                />
              ))}
            </div>
          </div>
        </div>
        <div className="hidden xl:flex max-2xl:w-60 w-96 shrink-0 flex-col m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
          <div className="border-b border-border-default px-3 py-3">
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="grid max-2xl:grid-cols-1 grid-cols-2 gap-3 p-2.5">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton
                key={`treatment-skeleton-${index}`}
                className="h-28 w-full rounded-xl"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PatientVisitHistorySkeleton() {
  return (
    <div className="flex flex-col h-full bg-background-base -mx-4">
      <div className="flex items-center justify-between gap-3 border-b border-border-default px-4 py-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-20 rounded-md" />
          <Skeleton className="h-9 w-9 rounded-md" />
        </div>
      </div>
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="hidden md:flex w-16 shrink-0 flex-col border-e border-border-default px-2 py-3 gap-3">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton
              key={`calendar-time-skeleton-${index}`}
              className="h-4 w-full rounded-md"
            />
          ))}
        </div>
        <div className="flex flex-1 flex-col p-3 gap-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton
                key={`calendar-column-header-${index}`}
                className="h-12 w-full rounded-lg"
              />
            ))}
          </div>
          <div className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, columnIndex) => (
              <div
                key={`calendar-column-${columnIndex}`}
                className="rounded-xl border border-border-default bg-background-base p-3 space-y-3"
              >
                {Array.from({ length: 5 }).map((_, rowIndex) => (
                  <Skeleton
                    key={`calendar-event-skeleton-${columnIndex}-${rowIndex}`}
                    className="h-18 w-full rounded-xl"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
