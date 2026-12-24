/**
 * Ends notifications in this browser and returns the endpoint that was in use.
 * Enough by itself, as when logging out: the push service then reports the
 * endpoint as gone and the server forgets it. Never throws.
 */
export async function stopDevicePush(): Promise<string | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager?.getSubscription();
    if (!subscription) return null;
    await subscription.unsubscribe();
    return subscription.endpoint;
  } catch {
    return null;
  }
}
