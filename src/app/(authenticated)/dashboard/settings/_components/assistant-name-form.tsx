"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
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
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { updateIdentityInput } from "~/server/api/routers/trustclaw/updateIdentity.schema";

const nameInput = updateIdentityInput.pick({ name: true }).required();
type NameInput = z.infer<typeof nameInput>;

export function AssistantNameForm({ name }: { name: string }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const form = useForm<NameInput>({
    resolver: zodResolver(nameInput),
    values: { name },
  });
  const updateIdentity = trpc.trustclaw.updateIdentity.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      void utils.assistant.getOverview.invalidate();
      await utils.trustclaw.getInstance.invalidate();
    },
  });

  const handleSubmit = async (values: NameInput) => {
    try {
      await updateIdentity.mutateAsync(values);
      // The header of the conversation has it from the server
      router.refresh();
      showSuccessToast("Name updated");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <div className="flex gap-2">
                <FormControl>
                  <Input
                    className="h-11 pointer-fine:h-9"
                    autoComplete="off"
                    enterKeyHint="done"
                    {...field}
                  />
                </FormControl>
                <Button
                  type="submit"
                  variant="outline"
                  size="fit"
                  disabled={!form.formState.isDirty || updateIdentity.isPending}
                >
                  {updateIdentity.isPending && <Spinner />}
                  Save
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
