"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { useMediaQuery } from "~/components/core/use-media-query";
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
import {
  addMemoryInput,
  type AddMemoryInput,
} from "~/server/api/routers/assistant/addMemory.schema";
import { SettingsCard } from "../../settings/_components/settings-card";

export function AddMemoryForm() {
  const hasMouse = useMediaQuery("(pointer: fine)");
  const utils = trpc.useUtils();
  const form = useForm<AddMemoryInput>({
    resolver: zodResolver(addMemoryInput),
    defaultValues: { content: "" },
  });
  const addMemory = trpc.assistant.addMemory.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => void utils.trustclaw.getMemories.invalidate(),
  });

  const handleSubmit = async (values: AddMemoryInput) => {
    try {
      await addMemory.mutateAsync(values);
      form.reset();
      // The button is off again. On a phone this would bring back the keyboard.
      if (hasMouse) form.setFocus("content");
      showSuccessToast("Memory added");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsCard>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">Add a memory</FormLabel>
                <div className="flex items-end gap-2">
                  <FormControl>
                    <Textarea
                      rows={1}
                      placeholder="Add a fact, like “I'm vegetarian”"
                      className="max-h-60 min-h-11 resize-none pointer-fine:min-h-9 pointer-fine:py-1.5"
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="submit"
                    variant="outline"
                    size="fit"
                    disabled={!form.formState.isDirty || addMemory.isPending}
                  >
                    {addMemory.isPending && <Spinner />}
                    Add
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </SettingsCard>
  );
}
