import {
  formatPercent,
  limitList,
  pluralize,
  type ReportData,
} from "#/lib/utils/report";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type ReportMode, ReportSkeleton, reportCardClass } from "./report-ui";

type ReportSummaryCardsProps = { report: ReportData; mode: ReportMode };

/** Quantos itens (laboratórios ou recursos) empatados têm o nome listado no card (o resto vira "e mais N"). */
const MAX_DISPUTED_NAMES = 3;

export function ReportSummaryCards({ report, mode }: ReportSummaryCardsProps) {
  const { summary, copy } = report;
  const hasData = mode === "data";
  const disputed = summary.mostDisputedSpaces;
  const tied = disputed.length > 1;
  const { visible, hidden } = limitList(disputed, MAX_DISPUTED_NAMES);

  return (
    // Pelo espaço da página: 1 coluna, depois 2 (o terceiro cartão ocupa a linha inteira) e 3.
    <div className="@container/summary">
      <div className="grid gap-4 @lg/summary:grid-cols-2 @lg/summary:[&>*:last-child]:col-span-2 @3xl/summary:grid-cols-3 @3xl/summary:[&>*:last-child]:col-span-1">
        <SummaryCard label={copy.averageLabel} mode={mode}>
          {hasData && summary.averageOccupancyRate !== null ? (
            <>
              <Value>{formatPercent(summary.averageOccupancyRate)}</Value>
              <Caption>{copy.averageCaption}</Caption>
            </>
          ) : (
            <ValueSkeleton mode={mode} />
          )}
        </SummaryCard>

        <SummaryCard label="Taxa de ociosidade / no-show" mode={mode}>
          {hasData && summary.idleRate !== null ? (
            <>
              <Value className="text-destructive">
                {formatPercent(summary.idleRate)}
              </Value>
              <Caption>
                dos horários reservados ·{" "}
                {pluralize(
                  summary.absentReserves,
                  "reserva ausente",
                  "reservas ausentes",
                )}{" "}
                de {summary.totalReserves}
              </Caption>
            </>
          ) : (
            <ValueSkeleton mode={mode} />
          )}
        </SummaryCard>

        <SummaryCard
          label={tied ? copy.mostDisputedMany : copy.mostDisputedOne}
          mode={mode}
        >
          {hasData && disputed.length === 1 ? (
            <>
              <Value
                className="truncate text-violet-600 dark:text-violet-400"
                title={disputed[0].name}
              >
                {disputed[0].name}
              </Value>
              <Caption>
                {formatPercent(disputed[0].occupancyRate)} de {copy.rate}
              </Caption>
            </>
          ) : hasData && tied ? (
            <>
              <ul className="flex flex-col py-0.5">
                {visible.map((space) => (
                  <li
                    key={space.spaceId}
                    title={space.name}
                    className="truncate text-xl font-bold leading-snug text-violet-600 dark:text-violet-400"
                  >
                    {space.name}
                  </li>
                ))}
              </ul>
              {hidden > 0 && (
                <Caption>
                  e mais {hidden} {hidden === 1 ? copy.tiedOne : copy.tiedMany}
                </Caption>
              )}
              <Caption>
                {formatPercent(disputed[0].occupancyRate)} de {copy.rate} cada
              </Caption>
            </>
          ) : hasData ? (
            <>
              <Value className="text-muted-foreground">—</Value>
              <Caption>{copy.noneWithReserves}</Caption>
            </>
          ) : (
            <ValueSkeleton mode={mode} />
          )}
        </SummaryCard>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  mode,
  children,
}: {
  label: string;
  mode: ReportMode;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn(reportCardClass(mode), "min-w-0 gap-1")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      {children}
    </Card>
  );
}

function Value({
  className,
  children,
  title,
}: {
  className?: string;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <p
      title={title}
      className={cn(
        "text-3xl font-bold leading-tight text-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}

const Caption = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs text-muted-foreground">{children}</p>
);

function ValueSkeleton({ mode }: { mode: ReportMode }) {
  return (
    <div className="flex flex-col gap-2 py-1" aria-hidden="true">
      <ReportSkeleton mode={mode} className="h-8 w-28" />
      <ReportSkeleton mode={mode} className="h-3 w-40" />
    </div>
  );
}
