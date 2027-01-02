"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink } from "lucide-react";
import { useForm } from "react-hook-form";
import { trpc } from "~/clients/trpc";
import { getRefusal } from "~/clients/trpc/errors";
import {
  showSuccessToast,
  showTrpcErrorToast,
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
import {
  saveOwnKeyInput,
  type SaveOwnKeyInput,
} from "~/server/api/routers/own-key/save.schema";
import { useKeyChanged } from "./use-key-changed";

const CONSOLE_URL = "https://platform.claude.com/keys/api-keys";

interface ApiKeyFormProps {
  onSaved: () => void;
  /** Missing if there is no key to go back to. */
  onCancel?: () => void;
}

export function ApiKeyForm({ onSaved, onCancel }: ApiKeyFormProps) {
  const refresh = useKeyChanged();
  const form = useForm<SaveOwnKeyInput>({
    resolver: zodResolver(saveOwnKeyInput),
    defaultValues: { key: "" },
  });
  const save = trpc.ownKey.save.useMutation({ onSuccess: refresh });

  const handleSubmit = async (values: SaveOwnKeyInput) => {
    try {
      await save.mutateAsync(values);
      showSuccessToast("API key saved");
      form.reset();
      onSaved();
    } catch (error) {
      const message = getRefusal(error);
      if (message) form.setError("key", { message });
      else showTrpcErrorToast(error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)}>
        <FormField
          control={form.control}
          name="key"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Claude API key</FormLabel>
              <div className="flex gap-2">
                <FormControl>
                  <Input
                    type="password"
                    className="h-11 pointer-fine:h-9"
                    placeholder="sk-ant-…"
                    // Or a browser offers to fill in or keep a password
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    autoFocus={onCancel !== undefined}
                    {...field}
                  />
                </FormControl>
                <Button
                  type="submit"
                  variant="outline"
                  size="fit"
                  disabled={!form.formState.isDirty || save.isPending}
                >
                  {save.isPending && <Spinner />}
                  Save
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="mt-2 -mb-2 flex flex-wrap items-center justify-between gap-x-3">
          <Button asChild variant="link" size="fit" className="px-0">
            <a href={CONSOLE_URL} target="_blank" rel="noopener noreferrer">
              Get a key from Claude
              <ExternalLink aria-hidden />
            </a>
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="fit"
              disabled={save.isPending}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}
