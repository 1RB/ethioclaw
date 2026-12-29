"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import {
  saveCrewMemberInput,
  type SaveCrewMemberInput,
} from "~/server/api/routers/assistant/saveCrewMember.schema";
import { DeleteCrewMember } from "./delete-crew-member";

interface CrewEditorFormProps {
  /** The submit button is in the footer of the sheet, outside the form. */
  formId: string;
  onSavingChange: (isSaving: boolean) => void;
  draft: SaveCrewMemberInput;
  onClose: () => void;
}

export function CrewEditorForm({
  formId,
  draft,
  onSavingChange,
  onClose,
}: CrewEditorFormProps) {
  const utils = trpc.useUtils();
  const form = useForm<SaveCrewMemberInput>({
    resolver: zodResolver(saveCrewMemberInput),
    defaultValues: draft,
  });
  const saveCrewMember = trpc.assistant.saveCrewMember.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => void utils.assistant.listCrew.invalidate(),
  });

  const handleSubmit = async (values: SaveCrewMemberInput) => {
    onSavingChange(true);
    try {
      await saveCrewMember.mutateAsync(values);
      showSuccessToast(
        draft.id ? "Changes saved" : `${values.name} joined your crew`,
      );
      onClose();
    } catch {
      // trpcToastOnError already told the user
    }
    onSavingChange(false);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        id={formId}
        className="space-y-6 pt-2"
      >
        <div className="grid grid-cols-[4.5rem_1fr] items-start gap-3">
          <FormField
            control={form.control}
            name="emoji"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Emoji</FormLabel>
                <FormControl>
                  <Input className="h-11 text-center" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    // Not the emoji: the first key would replace it
                    data-autofocus
                    className="h-11"
                    autoComplete="off"
                    placeholder="Scout"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>What they do</FormLabel>
              <FormControl>
                <Input
                  className="h-11"
                  placeholder="Researches a question and reports back"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="instructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>How they should work</FormLabel>
              <FormControl>
                <Textarea className="min-h-40" {...field} />
              </FormControl>
              <FormDescription>
                Optional. What good work looks like, and what to avoid.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {draft.id && (
          <DeleteCrewMember
            id={draft.id}
            name={draft.name}
            onDeleted={onClose}
          />
        )}
      </form>
    </Form>
  );
}
