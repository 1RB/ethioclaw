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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import {
  saveCrewMemberInput,
  type SaveCrewMemberInput,
} from "~/server/api/routers/assistant/saveCrewMember.schema";
import { DeleteCrewMember } from "./delete-crew-member";

interface CrewEditorFormProps {
  draft: SaveCrewMemberInput;
  onClose: () => void;
}

export function CrewEditorForm({ draft, onClose }: CrewEditorFormProps) {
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
    try {
      await saveCrewMember.mutateAsync(values);
      showSuccessToast(
        draft.id ? "Changes saved" : `${values.name} joined your crew`,
      );
      onClose();
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-1 flex-col"
      >
        <div className="flex-1 space-y-6 px-4 pb-6 md:px-6">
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
        </div>
        <div className="border-border bg-background sticky bottom-0 flex gap-2 border-t p-4 md:px-6">
          <Button
            type="submit"
            className="h-11 flex-1"
            disabled={saveCrewMember.isPending}
          >
            {saveCrewMember.isPending && <Spinner />}
            {draft.id ? "Save changes" : "Add to crew"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            onClick={onClose}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
