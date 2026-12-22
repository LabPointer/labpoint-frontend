import { createFileRoute, useRouter } from "@tanstack/react-router";
import { SignInForm } from "@/components/SignInForm";
import { getClientSession } from "#/lib/client/session";
import { api } from "#/lib/utils/restapi";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import { useState } from "react";

export const Route = createFileRoute("/_public/")({ component: Home });

function Home() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  async function handleFormSubmit(
    registration: string,
    password: string,
    rememberMe: boolean,
  ) {
    setIsSubmitting(true);
    const { response, error } = await api.POST("/auth/sign-in", {
      body: { registration, password, rememberMe },
    });
    setIsSubmitting(false);

    if (!response.ok) {
      notifyError(
        error ?? {
          statusCode: response.status,
          message: "Erro ao fazer login.",
          logout: false,
        },
      );
      return;
    }

    if (!getClientSession()) {
      setIsRedirecting(false);
      notifyError({
        statusCode: response.status,
        message:
          "O login foi aceito, mas a sessão não foi encontrada no cookie auth-info.",
        logout: false,
      });
      return;
    }

    setIsRedirecting(true);
    await router.navigate({ to: "/space-reserve", replace: true });
    if (router.state.location.pathname !== "/space-reserve") {
      setIsRedirecting(false);
      notifyError({
        statusCode: response.status,
        message:
          "A sessão foi lida, mas não foi possível abrir a página de reservas.",
        logout: false,
      });
      return;
    }

    notifySuccess("Bem vindo ao Labpoint!");
  }

  return (
    <SignInForm
      onFormSubmit={handleFormSubmit}
      isLoading={isSubmitting}
      isRedirecting={isRedirecting}
    />
  );
}
