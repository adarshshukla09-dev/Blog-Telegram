import blogApp from "./langgraph/graph/graph_builder";
import "dotenv/config";


async function main() {

    console.log("Hello world!");
const inputState ={
    topic:"The best thing about a boolean is even if you are wrong, you are only off by a bit",
}
console.log("Starting the Blog Generation Graph...");
  const finalState = await blogApp.invoke(inputState);

  console.log("\n=================================");
  console.log("       FINAL BLOG OUTPUT        ");
  console.log("=================================");
  console.log(`TITLE:\n${finalState.Blog.title}\n`);
  console.log(`CONTENT:\n${finalState.Blog.content}`);
  console.log("=================================");
}

main().catch(console.error);