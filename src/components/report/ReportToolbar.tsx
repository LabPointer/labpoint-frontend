import { DownloadIcon, FileBarChartIcon, RefreshCwIcon } from "lucide-react";
import type { MonthYear, MonthYearPeriod } from "#/lib/utils/month-year";
import { formatReportDateTime } from "#/lib/utils/report";
import { MonthYearRangePicker } from "@/components/history/MonthYearRangePicker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { reportCardClass } from "./report-ui";

type ReportToolbarProps = {
  title?: string;
  subtitle?: string;
  period: MonthYearPeriod;
  /** Último mês selecionável (o mês anterior ao atual). */
  maxMonth: MonthYear;
  onPeriodChange: (period: MonthYearPeriod) => void;
  generatedAt: string | null;
  canExport: boolean;
  isExporting: boolean;
  onExport: () => void;
  canRefresh: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
};

export function ReportToolbar({
  title = "Relatório de ocupação",
  subtitle = "Ocupação, no-show e eficiência dos espaços",
  period,
  maxMonth,
  onPeriodChange,
  generatedAt,
  canExport,
  isExporting,
  onExport,
  canRefresh,
  isRefreshing,
  onRefresh,
}: ReportToolbarProps) {
  return (
    <Card className={reportCardClass("data")}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm dark:bg-violet-400 dark:text-violet-950">
            <FileBarChartIcon
              aria-hidden="true"
              className="size-5"
              strokeWidth={2.2}
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold leading-tight">{title}</h2>
            <p className="text-sm text-muted-foreground">
              {subtitle}
              {generatedAt && (
                <span> · dados de {formatReportDateTime(generatedAt)}</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <MonthYearRangePicker
            className="min-w-0 flex-1 basis-full min-[400px]:basis-0 sm:flex-none"
            value={period}
            onChange={(range) => {
              if (range.from && range.to)
                onPeriodChange({ from: range.from, to: range.to });
            }}
            maxMonth={maxMonth}
            label={null}
            placeholder="Selecione o período"
            id="report-period"
          />
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="size-10"
            disabled={!canRefresh || isRefreshing}
            onClick={onRefresh}
            aria-label="Recalcular relatório do período"
            title="Recalcular relatório do período"
          >
            <RefreshCwIcon
              className={isRefreshing ? "animate-spin" : undefined}
            />
          </Button>
          <Button
            type="button"
            className="h-10 flex-1 gap-2 px-4 sm:flex-none"
            disabled={!canExport || isExporting}
            onClick={onExport}
          >
            {isExporting ? <Spinner /> : <DownloadIcon />}
            {isExporting ? "Gerando PDF..." : "Exportar PDF"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
