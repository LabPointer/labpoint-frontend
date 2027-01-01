import { createFileRoute, useRouter } from "@tanstack/react-router";
import { SignInForm } from "@/components/SignInForm";
import { getClientSession } from "#/lib/client/session";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import { useState } from "react";
import { postAuthSignIn } from "#/lib/api/generated/endpoints";
import type { ApiError } from "#/lib/types/error-types";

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
    try {
      await postAuthSignIn({ registration, password, rememberMe });
    } catch (error) {
      const apiError = error as ApiError;
      apiError.message ||= "Erro ao fazer login.";
      notifyError(apiError);
      return;
    } finally {
      setIsSubmitting(false);
    }

    if (!getClientSession()) {
      setIsRedirecting(false);
      notifyError({
        statusCode: 200,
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
        statusCode: 200,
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
