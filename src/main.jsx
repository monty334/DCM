
import { DiscordSDK, patchUrlMappings } from "@discord/embedded-app-sdk";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

const params = new URLSearchParams(window.location.search);

const isDiscord =
  params.has("frame_id") ||
  window.location.hostname.endsWith(".discordsays.com");

window.__DISCORD_ACTIVITY__ = isDiscord;

// Set up the TMDB proxy before the app starts making requests.
if (isDiscord) {
  patchUrlMappings([
  {
    prefix: "/tmdb-images",
    target: "image.tmdb.org"
  },
  {
    prefix: "/tmdb",
    target: "api.themoviedb.org"
  }
]);
}

// Render the website immediately.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Connect to Discord separately.
if (isDiscord) {
  const discordSdk = new DiscordSDK(
    import.meta.env.VITE_DISCORD_CLIENT_ID
  );

  discordSdk.ready()
    .then(() => {
      console.log("Discord Activity connected!");
    })
    .catch((error) => {
      console.error("Discord connection failed:", error);
    });
}
