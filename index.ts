import "dotenv/config";
import { Telegraf } from "telegraf";
import chalk from "chalk";
import { WELCOME } from "./Telegram/constants";
import { registerHandlers } from "./Telegram/handlers";
import { workflow } from "./langgraph/graph/graph_builder";

export async function runTelegramMode() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const ownerId = process.env.TELEGRAM_OWNER_ID;

  const bot = new Telegraf(token!);
  const pipeline = workflow.compile()
  registerHandlers(bot,pipeline)

  await bot.telegram.sendMessage(ownerId!, WELCOME, { parse_mode: "Markdown" });
  console.log(chalk.green("Sent welcome message to Telegram.\n"));

  bot.launch();
  console.log(chalk.green("Telegram bot is running. Press Ctrl+C to stop.\n"));

  await new Promise<void>((resolve) => {
    const stop = () => {
      bot.stop("SIGINT");
      resolve();
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  });
}

await runTelegramMode();