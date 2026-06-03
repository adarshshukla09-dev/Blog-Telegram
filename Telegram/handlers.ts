import { Markup, type Telegraf } from "telegraf";
import { isOwner } from "./auth";
import { commandArg } from "./text";

export function registerHandlers(bot: Telegraf, pipelineApp: any) {
 

  
  // --- COMMAND INTERACTION INITIALIZATION ---
  bot.command("video", async (ctx) => {
    if (!isOwner(ctx.chat.id.toString())) return;

    const link = ctx.message.text.split(" ").slice(1).join(" ").trim();
    if (!link) {
      await ctx.reply("❌ Please provide a YouTube link.");
      return;
    }

    try {
      await pipelineApp.invoke(
        {
          chatId: ctx.chat.id.toString(),
          error: "",
          blogPost: { title: "", content: "", videoUrl: link, titleOptions: [] },
          video: {
            videoUrl: link,
            title: "",
            description: "",
            chatId: ctx.chat.id.toString(),
            transcript: "", 
          },
        },
        { configurable: { bot: bot, thread_id: String(ctx.chat.id) } },
      );
    } catch (error) {
      console.error("Failed to run pipeline:", error);
      await ctx.reply("❌ An error occurred while executing the automation pipeline.");
    }
  });

  // --- 1. USER SELECTS A TITLE OPTION ---
  bot.action(/^select_title_(\d+)$/, async (ctx) => {
    try {
      const index = Number(ctx.match[1]);
      const config = { configurable: { thread_id: String(ctx.chat!.id) } };
      
      // Pull current graph snapshot
      const currentSnapshot = await pipelineApp.getState(config);
      const titleOptions = currentSnapshot.values?.blogPost?.titleOptions ?? [];
      const selectedTitle = titleOptions[index];

      if (!selectedTitle) {
        return ctx.answerCbQuery("❌ Error: Options expired. Please restart.");
      }

      // Update state dynamically with selected temporary title
      await pipelineApp.updateState(config, {
        blogPost: {
          ...currentSnapshot.values.blogPost,
          selectedTemp: selectedTitle
        }
      });

      await ctx.editMessageText(
        `Selected Option:\n👉 *${selectedTitle}*\n\nWould you like to use this title or generate alternative options?`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [
              Markup.button.callback("✅ Confirm Selection", "title_confirm"),
              Markup.button.callback("🔄 Recreate All Options", "title_recreate_all")
            ],
            [Markup.button.callback("⬅️ Back to Options", "title_back_to_list")]
          ])
        }
      );
      await ctx.answerCbQuery();
    } catch (err) {
      console.error("Error selecting title:", err);
    }
  });

  // --- 2. USER CONFIRMS THE SELECTED TITLE (RESUME THE GRAPH) ---
  bot.action("title_confirm", async (ctx) => {
    try {
      const config = { configurable: { bot: bot, thread_id: String(ctx.chat!.id) } };
      const currentSnapshot = await pipelineApp.getState(config);
      const selected = currentSnapshot.values?.blogPost?.selectedTemp;

      if (!selected) {
        return ctx.answerCbQuery("❌ No title picked!");
      }

      // Finalize selection & clear temporary placeholder
      const updatedBlogPost = { ...currentSnapshot.values.blogPost };
      updatedBlogPost.title = selected;
      delete updatedBlogPost.selectedTemp;

      await pipelineApp.updateState(config, { blogPost: updatedBlogPost });

      await ctx.editMessageText(`✨ **Title Confirmed!**\n\n📌 *${selected}*\n\n*Generating full blog post now...*`, { parse_mode: 'Markdown' });
      await ctx.answerCbQuery("Title locked!");

      // 🚀 RESUME THE GRAPH TO MOVE ONTO GENERATE_CONTENT
      await pipelineApp.invoke(null, config);

    } catch (err) {
      console.error("Error confirming title:", err);
    }
  });

  // --- 3. RECREATE ALL TITLES (RERUN CURRENT NODE) ---
  bot.action("title_recreate_all", async (ctx) => {
    try {
      await ctx.editMessageText("🔄 Regenerating alternative titles, please wait...");
      await ctx.answerCbQuery();

      const config = { configurable: { bot: bot, thread_id: String(ctx.chat!.id) } };
      
      // Passing state updates or updating thread to jump backwards can be forced here
      // Invoking passing null tells LangGraph to continue from where it stopped or rerun its last task context
      await pipelineApp.updateState(config, {
        blogPost: { titleOptions: [] } // Wipe current options
      }, "create_title"); // Forcing the step scope back to create_title if needed

      await pipelineApp.invoke(null, config);
    } catch (err) {
      console.error("Error triggering recreation:", err);
    }
  });

  // --- 4. BACK TO TITLE LIST ---
  bot.action("title_back_to_list", async (ctx) => {
    try {
      const config = { configurable: { thread_id: String(ctx.chat!.id) } };
      const currentSnapshot = await pipelineApp.getState(config);
      const titles = currentSnapshot.values?.blogPost?.titleOptions ?? [];

      const keyboardButtons = [
        ...titles.map((t: string, idx: number) => 
          [Markup.button.callback(`${idx + 1}️⃣ ${t}`, `select_title_${idx}`)]
        ),
        [Markup.button.callback("🔄 Recreate All Options", "title_recreate_all")]
      ];

      await ctx.editMessageText(
        "🤔 **Select a title option below or ask to regenerate them:**",
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard(keyboardButtons)
        }
      );
      await ctx.answerCbQuery();
    } catch (err) {
      console.error("Error returning to options list:", err);
    }
  });
}

