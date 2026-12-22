import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_private/admin")({
  beforeLoad: ({ context }) => {
    const { sessionInfo } = context;
    if (
      sessionInfo &&
      !(
        sessionInfo.roles.includes("Admin") ||
        sessionInfo.roles.includes("Root")
      )
    ) {
      throw redirect({ to: "/space-reserve" });
    }
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <Outlet />;
}
