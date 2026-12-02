import { createClient } from "redis";

export const client = createClient({
  username: "default",
  password: "InVkVDzIXS7aaYZyl5l6HZWjXURoxNz0",
  socket: {
    host: "macrosteady-neosolid-beds-22385.db.redis.io",
    port: 19013,
    reconnectStrategy: (retries) => {
      console.log(`Redis reconnect attempt ${retries}`);
      return Math.min(retries * 100, 3000);
    },
  },
});

client.on("error", (err) => console.log("Redis Client Error", err));

client.on("connect", () => {
  console.log("Redis Connected");
});

client.on("reconnecting", () => {
  console.log("Redis Reconnecting...");
});

client.on("ready", () => {
  console.log("Redis Ready");
});

await client.connect();
