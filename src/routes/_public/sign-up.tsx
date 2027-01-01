import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SignUpForm } from "@/components/SignUpForm";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import { useState } from "react";
import { postAuthSignUp } from "#/lib/api/generated/endpoints";
import type { ApiError } from "#/lib/types/error-types";

export const Route = createFileRoute("/_public/sign-up")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  async function handleFormSubmit(
    name: string,
    registration: string,
    email: string,
    password: string,
  ) {
    setIsSubmitting(true);
    try {
      await postAuthSignUp({ username: name, registration, email, password });
    } catch (error) {
      notifyError(error as ApiError);
      return;
    } finally {
      setIsSubmitting(false);
    }

    setIsRedirecting(true);
    notifySuccess(
      "Usuário criado com sucesso! Aguarde um administrador ativar sua conta.",
    );
    setTimeout(() => navigate({ to: "/" }), 5000);
  }

  return (
    <SignUpForm
      onFormSubmit={handleFormSubmit}
      isLoading={isSubmitting}
      isRedirecting={isRedirecting}
    />
  );
}
