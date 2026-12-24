"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "~/clients/trpc";
import {
  showErrorToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { getDeviceSubscription, readDevicePush } from "./read-device-push";
import { startDevicePush } from "./start-device-push";
import { stopDevicePush } from "./stop-device-push";

/** Notifications in this browser. `device` is null until it is known. */
export function useNotifications() {
  const status = trpc.conversation.pushStatus.useQuery();
  const publicKey = status.data?.publicKey ?? null;
  const device = useQuery({
    queryKey: ["device-push", publicKey],
    queryFn: () => (publicKey ? readDevicePush(publicKey) : null),
    enabled: publicKey !== null,
    networkMode: "always",
    staleTime: 0,
    // They may come back from the browser's settings
    refetchOnWindowFocus: "always",
  });
  const subscribe = trpc.conversation.subscribePush.useMutation({
    onError: trpcToastOnError,
  });
  const { mutateAsync: keepAlive } =
    trpc.conversation.subscribePush.useMutation();
  const unsubscribe = trpc.conversation.unsubscribePush.useMutation();
  const isOn = device.data === "on";

  // Notices go to whoever is signed in here, also if the server lost track.
  useEffect(() => {
    if (!isOn || !publicKey) return;
    const renew = async () => {
      if (!(await getDeviceSubscription(publicKey))) return;
      await keepAlive(await startDevicePush(publicKey));
    };
    renew().catch(() => {
      // The next visit tries again
    });
  }, [isOn, publicKey, keepAlive]);

  /** Call it straight from a tap: browsers only ask for permission then. */
  const turnOn = async (): Promise<boolean> => {
    if (!publicKey) return false;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      await device.refetch();
      return false;
    }
    let subscription;
    try {
      subscription = await startDevicePush(publicKey);
    } catch {
      showErrorToast("This browser couldn't turn on notifications. Try again.");
      return false;
    }
    try {
      await subscribe.mutateAsync(subscription);
    } catch {
      // trpcToastOnError already told the user
      await stopDevicePush();
      return false;
    }
    await device.refetch();
    return true;
  };

  const turnOff = async () => {
    const endpoint = await stopDevicePush();
    await device.refetch();
    if (!endpoint) return;
    try {
      await unsubscribe.mutateAsync({ endpoint });
    } catch {
      // This browser is off already, and the server finds out with the next push
    }
  };

  return {
    isLoading: status.isLoading || device.isLoading,
    /** False while push isn't set up on this server. */
    isAvailable: publicKey !== null,
    hasTelegram: status.data?.hasTelegram ?? false,
    device: device.data ?? null,
    turnOn,
    turnOff,
  };
}
