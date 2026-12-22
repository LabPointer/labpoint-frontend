import { useRouteContext } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import { setAppTheme, useAppTheme } from "#/lib/client/theme";
import { Button } from "./ui/button";

export function ThemeToggle() {
  const { theme: serverTheme } = useRouteContext({ from: "__root__" });
  const theme = useAppTheme(serverTheme);

  function toggleTheme() {
    setAppTheme(theme === "dark" ? "light" : "dark");
  }

  return (
    <Button
      className="ml-auto rounded-full"
      variant={"outline"}
      size="icon-lg"
      onClick={toggleTheme}
    >
      {theme === "light" ? (
        <Sun className="size-5 text-yellow-600" />
      ) : (
        <Moon className="size-5 text-blue-300" />
      )}
    </Button>
  );
}
