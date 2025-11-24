export function fireAnalyticsEvent(type: "share_from_modal") {
  try {
    (
      window as unknown as {
        dataLayer: { push: (e: { event: string }) => void };
      }
    ).dataLayer.push({ event: type });
  } catch (e) {
    console.warn(e);
  }
}
