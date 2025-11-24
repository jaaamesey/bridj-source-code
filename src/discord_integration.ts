import { DiscordSDK } from "@discord/embedded-app-sdk";

export const discordIntegration = await (async () => {
  try {
    const clientId = "1435813290273017999";
    const discordSdk = new DiscordSDK(clientId);
    await discordSdk.ready();
    const { code } = await discordSdk.commands.authorize({
      client_id: clientId,
      scope: ["identify"],
    });
    const { token } = await fetch("/api/discord_activity_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code,
      }),
    }).then((r) => r.json());
    await discordSdk.commands.authenticate({
      access_token: token,
    });
    return {
      enabled: true,
      customId: discordSdk.customId,
      share: async (message: string, customId: string) => {
        await discordSdk.commands.shareLink({
          message,
          custom_id: customId,
        });
      },
    };
  } catch (e) {
    console.trace(e);
    return { enabled: false };
  }
})();
