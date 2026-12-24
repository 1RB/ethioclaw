"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import {
  addMemoryInput,
  type AddMemoryInput,
} from "~/server/api/routers/assistant/addMemory.schema";

export function AddMemoryForm() {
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
      showSuccessToast("Memory added");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)}>
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Add a memory</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="I'm vegetarian, and I prefer morning meetings."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="mt-3 h-11 pointer-fine:h-9"
          disabled={addMemory.isPending}
        >
          {addMemory.isPending && <Spinner />}
          Add
        </Button>
      </form>
    </Form>
  );
}
