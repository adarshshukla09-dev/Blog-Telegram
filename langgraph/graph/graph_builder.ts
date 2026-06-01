import { END, START, StateGraph } from "@langchain/langgraph";
import { BlogState } from "../state/blog_state";
import { BlogNodes } from "../nodes/blog_nodes";
import "dotenv/config";



const workflow = new StateGraph(BlogState)
.addNode("generateTitle", BlogNodes.generateTitle)
.addNode("generateContent", BlogNodes.generateContent)

.addEdge(START,"generateTitle")
.addEdge("generateTitle","generateContent")
.addEdge("generateContent",END);


const blogApp = workflow.compile();
export default blogApp