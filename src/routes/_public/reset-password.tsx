import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import z from "zod";
import { ResetPasswordForm } from "#/components/ResetPasswordForm";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import { useState } from "react";
import { postAuthResetPassword } from "#/lib/api/generated/endpoints";
import type { ApiError } from "#/lib/types/error-types";

const tokenSearchSchema = z.object({
  email: z.email("Email inválido"),
  token: z.string(),
});

export const Route = createFileRoute("/_public/reset-password")({
  validateSearch: tokenSearchSchema,
  onError: () => {
    throw redirect({ to: "/" });
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { token, email } = Route.useSearch();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  async function handleFormSubmit(newPassword: string) {
    setIsSubmitting(true);
    try {
      await postAuthResetPassword({ email, token, newPassword });
    } catch (error) {
      notifyError(error as ApiError);
      return;
    } finally {
      setIsSubmitting(false);
    }

    setIsRedirecting(true);
    notifySuccess("Senha redefinida com sucesso!");
    setTimeout(() => navigate({ to: "/" }), 3000);
  }

  return (
    <ResetPasswordForm
      onFormSubmitSuccess={handleFormSubmit}
      isSubmitting={isSubmitting}
      isRedirectting={isRedirecting}
    />
  );
}
