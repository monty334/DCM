import {
  DiscordSDK,
  patchUrlMappings
} from "@discord/embedded-app-sdk";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

const discordSdk = new DiscordSDK(
  import.meta.env.VITE_DISCORD_CLIENT_ID
);

async function startApp() {
  try {
    await discordSdk.ready();

    patchUrlMappings([
      {
        prefix: "/tmdb",
        target: "api.themoviedb.org"
      }
    ]);

    window.__DISCORD_ACTIVITY__ = true;

    console.log("Discord Activity connected!");
  } catch (error) {
    window.__DISCORD_ACTIVITY__ = false;
    console.log("Running in normal browser:", error);
  }

  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

startApp();