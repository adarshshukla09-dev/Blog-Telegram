// since we are using in-memory storage



// A simple global object mapping user IDs to their current state
export const userStatesMemory: Record<number, any> = {};

export function getUserState(userId: number) {
  if (!userStatesMemory[userId]) {
    // Initialize default structure if it doesn't exist
    userStatesMemory[userId] = { blogPost: { titleOptions: [], title: "" } };
  }
  return userStatesMemory[userId];
}