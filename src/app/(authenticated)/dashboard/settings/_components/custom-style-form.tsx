"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { updateIdentityInput } from "~/server/api/routers/trustclaw/updateIdentity.schema";

const styleInput = updateIdentityInput.pick({ customStyle: true }).required();
type StyleInput = z.infer<typeof styleInput>;

interface CustomStyleFormProps {
  /** Empty until they wrote one. */
  saved: string;
  onSaved: () => void;
}

export function CustomStyleForm({ saved, onSaved }: CustomStyleFormProps) {
  const utils = trpc.useUtils();
  const form = useForm<StyleInput>({
    resolver: zodResolver(styleInput),
    values: { customStyle: saved },
  });
  const updateIdentity = trpc.trustclaw.updateIdentity.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getInstance.invalidate(),
  });

  const handleSubmit = async ({ customStyle }: StyleInput) => {
    try {
      await updateIdentity.mutateAsync({ writingStyle: "custom", customStyle });
      showSuccessToast("Writing style updated");
      onSaved();
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-1 pl-7">
        <FormField
          control={form.control}
          name="customStyle"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Your own writing style</FormLabel>
              <FormControl>
                <Textarea
                  className="max-h-72 min-h-24 md:text-base"
                  placeholder="Short sentences, a bit dry, no emoji. Say the answer first."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="mt-2 h-11 pointer-fine:h-9"
          disabled={!form.formState.isDirty || updateIdentity.isPending}
        >
          {updateIdentity.isPending && <Spinner />}
          Save
        </Button>
      </form>
    </Form>
  );
}
