import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
import { Toaster } from "#/components/ui/sonner";
import { getClientSession } from "#/lib/client/session";
import {
  getAppTheme,
  persistAppThemeCookie,
  useAppTheme,
} from "#/lib/client/theme";
import { getServerRootContext } from "#/lib/server/root-context";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import appCss from "../styles.css?url";

// `sessionInfo` e `theme` são adicionados pelo `beforeLoad`; o contexto inicial só precisa do queryClient.
interface MyRouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  beforeLoad: async () => {
    if (import.meta.env.SSR) {
      return getServerRootContext();
    }

    return {
      sessionInfo: getClientSession(),
      theme: getAppTheme(),
    };
  },
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Labpoint",
      },
      {
        name: "description",
        content:
          "Labpoint é um sistema de agendamento de laboratórios feito para o SENAI Roberto Mange que organiza a disposição das aulas e ajuda professores a planejar as atividades de acordo com as necessidades das disciplinas.",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const { theme: serverTheme } = Route.useRouteContext();
  const theme = useAppTheme(serverTheme);

  useEffect(() => {
    persistAppThemeCookie(getAppTheme());
  }, []);

  return (
    <html lang="pt-BR" className={theme === "dark" ? "dark" : undefined}>
      <head>
        <HeadContent />
      </head>
      <body>
        <Toaster />
        {children}
        <TanStackDevtools
          config={{
            position: "bottom-right",
          }}
          plugins={[
            {
              name: "Tanstack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
            TanStackQueryDevtools,
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}
