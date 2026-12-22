import { getDaysInMonth, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgendaEventRow } from "#/components/calendar/AgendaEventRow";
import { MonthEventChip } from "#/components/calendar/MonthEventChip";
import { StatusFilterButton } from "#/components/calendar/StatusFilterButton";
import {
  EventCalendar,
  type EventCalendarApi,
} from "#/components/reui/event-calendar/event-calendar.tsx";
import { EventCalendarContent } from "#/components/reui/event-calendar/event-calendar-content.tsx";
import type { EventCalendarI18nOverrides } from "#/components/reui/event-calendar/event-calendar-i18n.tsx";
import {
  EventCalendarNav,
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
  EventCalendarToolbar,
  EventCalendarViewSwitcher,
} from "#/components/reui/event-calendar/event-calendar-nav.tsx";
import type {
  CalendarEvent,
  CalendarView,
  EventCalendarRangeInfo,
} from "#/components/reui/event-calendar/event-calendar-types.tsx";
import { Card, CardContent } from "#/components/ui/card.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { useMediaQuery } from "#/hooks/use-media-query";
import { useMonthReserves } from "#/lib/queries/reserves";
import { useMonthResourceReserves } from "#/lib/queries/resource-reserves";
import type {
  ReservationEventData,
  ReservationStatus,
} from "#/lib/types/reservation-types";
import {
  RESERVE_STATUS_LIST,
  reservesToCalendarEvents,
} from "#/lib/utils/reservation-utils";

// ---------------------------------------------------------------------------
// i18n PT-BR
// ---------------------------------------------------------------------------

const PT_BR_I18N: EventCalendarI18nOverrides = {
  labels: {
    today: "Hoje",
    previous: "Anterior",
    next: "Próximo",
    allDay: "Dia inteiro",
    more: (count) => `+${count} mais`,
    noEvents: "Sem reservas",
    loading: "Carregando reservas...",
    selectView: "Selecionar visualização",
    goToDate: "Ir para data",
    dropNotAllowed: "Não é possível mover aqui",
    continues: "continua",
    timeFrom: (time) => `A partir de ${time}`,
    timeUntil: (time) => `Até ${time}`,
    timeRange: (from, to) => `${from} – ${to}`,
    resources: "Recursos",
    week: (n) => `S${n}`,
    event: "reserva",
    events: (count) => (count === 1 ? "1 reserva" : `${count} reservas`),
    addEvent: "Nova reserva",
    moreCompact: (count) => `+${count}`,
    toggleDayEvents: (count, expanded) =>
      expanded ? `Recolher ${count} reservas` : `Expandir ${count} reservas`,
    eventDetails: (title) => `Detalhes: ${title}`,
  },
  viewNames: {
    month: "Mês",
    week: "Semana",
    day: "Dia",
    days: (count) => `${count} dias`,
    agenda: "Agenda",
    resource: "Grade de Horários",
  },
  formats: {
    monthTitle: "MMMM yyyy",
    dayTitle: "EEEE, d 'de' MMMM 'de' yyyy",
    monthDayHeader: "EEE",
    monthDayHeaderNarrow: "EEEEE",
    agendaDayHeader: "EEEE, d 'de' MMMM",
    timeGridDayHeader: "EEE d",
    agendaDayNumber: "d",
    agendaWeekday: "EEE",
    moreDayHeader: "EEEE, d 'de' MMMM",
    monthCellAriaLabel: "PPPP",
    dayAria: "PPPP",
    timeGutter: "HH:mm",
    timeGutterMinute: "HH:mm",
    eventTime: "HH:mm",
    monthCellDay: "d",
  },
};

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

/**
 * Calendário de histórico de reservas.
 *
 * - Busca as reservas do mês via GET /space-reserve (StartAt/EndAt)
 * - Exibe nas views Mês e Agenda (somente)
 * - View Agenda cobre apenas o mês selecionado (dia 1 ao último)
 * - Eventos não são arrastáveis
 * - Chips do mês abrem popup com detalhes
 * - Linhas da agenda têm botão "!" que abre modal com detalhes
 */
export function HistoryCalendar() {
  const apiRef = useRef<EventCalendarApi<ReservationEventData> | null>(null);

  // Mês atualmente visível — define a query e o agendaDayCount
  const [activeMonth, setActiveMonth] = useState<Date>(() =>
    startOfMonth(new Date()),
  );
  const monthQuery = {
    year: activeMonth.getFullYear(),
    month: activeMonth.getMonth(),
  };
  const reserves = useMonthReserves(monthQuery);
  // reservas de recurso SEM sala (as vinculadas já vêm dentro da reserva de sala, no mesmo card)
  const resourceReserves = useMonthResourceReserves(monthQuery);
  // Filtro de status aplicado no cliente: os dados do mês continuam em cache ao alternar os status
  const [visibleStatuses, setVisibleStatuses] = useState<ReservationStatus[]>(
    () => [...RESERVE_STATUS_LIST],
  );
  const events = useMemo<CalendarEvent<ReservationEventData>[]>(
    () =>
      reservesToCalendarEvents(
        reserves.data ?? [],
        resourceReserves.data ?? [],
      ).filter(
        (event) => event.data && visibleStatuses.includes(event.data.status),
      ),
    [reserves.data, resourceReserves.data, visibleStatuses],
  );

  // Detecta mudança de mês no calendário (navegação) e ancora a agenda no dia 1
  const handleRangeChange = useCallback(
    (info: EventCalendarRangeInfo) => {
      const newMonth = startOfMonth(info.date);
      if (newMonth.getTime() === activeMonth.getTime()) return;

      setActiveMonth(newMonth);
      if (info.view === "agenda") {
        requestAnimationFrame(() => apiRef.current?.goTo(newMonth));
      }
    },
    [activeMonth],
  );

  // Ao mudar para agenda, garante âncora no dia 1 do mês
  const handleViewChange = useCallback(
    (view: CalendarView) => {
      if (view === "agenda") {
        requestAnimationFrame(() =>
          apiRef.current?.goTo(startOfMonth(activeMonth)),
        );
      }
    },
    [activeMonth],
  );

  // ---------------------------------------------------------------------------
  // agendaDayCount: cobre exatamente do dia 1 ao último do mês
  // ---------------------------------------------------------------------------
  const agendaDayCount = getDaysInMonth(activeMonth);

  // No celular as células do mês ficam pequenas demais: abre na Agenda (uma vez; depois vale a escolha do usuário).
  const isNarrow = useMediaQuery("(max-width: 639px)");
  const calendarReady = !reserves.isPending;
  const openedAgenda = useRef(false);
  useEffect(() => {
    if (!isNarrow || !calendarReady || openedAgenda.current || !apiRef.current)
      return;
    openedAgenda.current = true;
    apiRef.current.setView("agenda");
  }, [isNarrow, calendarReady]);

  // ---------------------------------------------------------------------------
  // renderEvent — chip para a view de Mês (renderizado dentro do wrapper do chip)
  // ---------------------------------------------------------------------------
  const renderMonthEvent = useCallback(
    ({
      occurrence,
    }: {
      occurrence: { event: CalendarEvent<ReservationEventData> };
    }) => {
      const data = occurrence.event.data;
      if (!data) return undefined;
      return <MonthEventChip data={data} />;
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // renderAgendaEvent — linha para a view de Agenda
  // ---------------------------------------------------------------------------
  const renderAgendaEvent = useCallback(
    ({
      occurrence,
    }: {
      occurrence: { event: CalendarEvent<ReservationEventData> };
    }) => {
      const data = occurrence.event.data;
      if (!data) return undefined;
      return <AgendaEventRow data={data} />;
    },
    [],
  );

  // Skeleton na primeira carga
  if (reserves.isPending) {
    return (
      <div className="w-full p-4">
        <Card className="w-full py-0">
          <CardContent className="p-0">
            <div className="flex flex-col gap-3 p-4">
              <div className="flex gap-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-32" />
              </div>
              <Skeleton className="h-140 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full md:p-4">
      <Card className="w-full py-0 bg-white/70 dark:bg-black/70 backdrop-blur-xl rounded-md border dark:border-violet-500/10 shadow-md hover:shadow-lg p-2 sm:p-4 dark:shadow-violet-300/15">
        <CardContent className="p-0">
          <EventCalendar<ReservationEventData>
            events={events}
            defaultView="month"
            views={["month", "agenda"]}
            defaultDate={activeMonth}
            agendaDayCount={agendaDayCount}
            loading={reserves.isFetching || resourceReserves.isFetching}
            locale={ptBR}
            i18n={PT_BR_I18N}
            weekStartsOn={0}
            // Desabilita todas as interações de drag/resize/criação de slot
            interactions={{ drag: false, resize: false, selectSlot: false }}
            apiRef={apiRef}
            onRangeChange={handleRangeChange}
            onViewChange={handleViewChange}
            renderEvent={renderMonthEvent}
            renderAgendaEvent={renderAgendaEvent}
            className="h-160 w-full"
          >
            {/* Barra de navegação — sem botões de Settings e New Event. No celular: mês e setas na primeira
                linha; Hoje e a troca de visão na segunda. */}
            <div className="flex flex-wrap items-center gap-2 pe-2">
              <EventCalendarNav className="w-full min-w-0 sm:w-auto sm:flex-1">
                <EventCalendarNavToday className="order-2 sm:order-0" />
                <EventCalendarViewSwitcher className="order-2 sm:order-0" />
                <div className="order-1 flex items-center sm:order-0">
                  <EventCalendarNavPrev />
                  <EventCalendarNavNext />
                </div>
                <EventCalendarTitle className="order-1 ms-1 sm:order-0 sm:ms-3" />
                <span
                  aria-hidden="true"
                  className="order-1 h-0 basis-full sm:hidden"
                />
              </EventCalendarNav>
              <EventCalendarToolbar>
                <StatusFilterButton
                  value={visibleStatuses}
                  onChange={setVisibleStatuses}
                />
              </EventCalendarToolbar>
            </div>
            <EventCalendarContent />
          </EventCalendar>
        </CardContent>
      </Card>
    </div>
  );
}
