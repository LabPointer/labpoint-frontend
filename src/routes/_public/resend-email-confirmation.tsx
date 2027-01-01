import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ResendEmailConfirmationForm } from "#/components/ResendEmailConfirmation";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import { useState } from "react";
import { postAuthResendConfirmation } from "#/lib/api/generated/endpoints";
import type { ApiError } from "#/lib/types/error-types";

export const Route = createFileRoute("/_public/resend-email-confirmation")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  async function handleOnSubmitForm(email: string) {
    setIsSubmitting(true);
    try {
      await postAuthResendConfirmation({ email });
    } catch (error) {
      notifyError(error as ApiError);
      return;
    } finally {
      setIsSubmitting(false);
    }

    setIsRedirecting(true);
    notifySuccess("Email de confirmação enviado com sucesso!");
    setTimeout(() => navigate({ to: "/" }), 3000);
  }

  return (
    <ResendEmailConfirmationForm
      onSubmitForm={handleOnSubmitForm}
      isSubmitting={isSubmitting}
      isRedirectting={isRedirecting}
    />
  );
}
