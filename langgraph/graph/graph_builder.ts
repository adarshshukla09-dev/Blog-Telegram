import "dotenv/config";
import { END, START, StateGraph } from "@langchain/langgraph";
import GraphState from "../state/blog_state";
import { blogContentNode, createTitle, deliverBlogNode, validateAndExtractNode } from "../nodes/blog_nodes";

export const workflow = new StateGraph(GraphState)
.addNode("validateAndExtractNode", validateAndExtractNode,)
.addNode("createTitle", createTitle)
.addNode("ContentNode", blogContentNode)
.addNode("deliver", deliverBlogNode)

.addEdge(START, "validateAndExtractNode")
.addEdge("validateAndExtractNode", "createTitle")
.addEdge("createTitle", "ContentNode")
.addEdge("ContentNode", "deliver")
.addEdge("deliver", END);

 

