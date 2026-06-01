import type { Telegraf } from "telegraf";
import { isOwner } from "./auth";
import { commandArg } from "./text";

export function registerHandlers(bot: Telegraf, pipelineApp: any) {
  bot.command("video", async (ctx) => {
    if (!isOwner(ctx.chat.id.toString())) return;

    const link = commandArg(ctx.message.text, "link");
    if (!link) {
      await ctx.reply("❌ Please provide a YouTube link.");
      return;
    }

    try {
  const link = ctx.message.text.split(" ").slice(1).join(" ").trim();

      await pipelineApp.invoke(
        {
          chatId: ctx.chat.id.toString(),
          error: "",
          blogPost: { title: "", content: "", videoUrl: link },
          video: {
            videoUrl: link,
            title: "",
            description: "",
            chatId: ctx.chat.id.toString(),
            transcript: "", // ✨ This prevents .slice() from crashing on startup!
          },
        },
        {
          configurable: { bot: bot },
        },
      );
    } catch (error) {
      console.error("Failed to run pipeline:", error);
      await ctx.reply(
        "❌ An error occurred while executing the automation pipeline.",
      );
    }
  });
}
