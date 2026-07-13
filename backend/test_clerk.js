const clerk = require('@clerk/clerk-sdk-node');
console.log("Keys:", Object.keys(clerk));
if (clerk.clerkClient) {
  console.log("clerkClient exists!");
} else {
  console.log("clerkClient does NOT exist!");
}
if (clerk.users) {
  console.log("users exists!");
}
