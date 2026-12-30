import { DiscordSDK } from "@discord/embedded-app-sdk";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

const discordSdk = new DiscordSDK(
  import.meta.env.VITE_DISCORD_CLIENT_ID
);

async function startDiscord() {
  try {
    await discordSdk.ready();
    console.log("Discord Activity connected!");
  } catch (error) {
    console.log("Running outside Discord:", error);
  }
}

startDiscord();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
