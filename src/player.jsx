
import { useState, useEffect, useRef } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

export default function Player({ title, onClose, onPlaybackEvent }) {
  const isTV = title.media_type === "tv";

  const iframeRef = useRef(null);

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [status, setStatus] = useState("Loading player...");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const embedURL = isTV
    ? `https://cinesrc.st/embed/tv/${title.id}?s=${season}&e=${episode}&color=%23e50914`
    : `https://cinesrc.st/embed/movie/${title.id}?color=%23e50914`;

  // Listen for messages from CineSrc
  useEffect(() => {
    function handleMessage(event) {
      if (event.origin !== "https://cinesrc.st") return;

      const message = event.data;
      if (!message || typeof message.type !== "string") return;

      switch (message.type) {
  case "cinesrc:ready":
    setStatus("Player ready");
    break;

  case "cinesrc:play":
    setStatus("Playing");
    onPlaybackEvent?.({ type: "play" });
    break;

  case "cinesrc:pause":
    setStatus("Paused");
    onPlaybackEvent?.({ type: "pause" });
    break;

  case "cinesrc:timeupdate":
    setCurrentTime(message.currentTime || 0);
    setDuration(message.duration || 0);
    break;

  case "cinesrc:seeked":
    onPlaybackEvent?.({
      type: "seek",
      currentTime: message.currentTime || 0
    });
    break;

  case "cinesrc:ended":
    setStatus("Finished");
    break;

  case "cinesrc:error":
    setStatus("Playback error");
    console.error("CineSrc error:", message.error);
    break;

  case "cinesrc:nextepisode":
    if (!message.internalNavigation) {
      setSeason(message.season || season);
      setEpisode(message.episode || episode);
    }
    break;
}
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [season, episode]);

  // Send commands to CineSrc
  function sendCommand(command, args = []) {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: "cinesrc:command",
        command,
        args
      },
      "https://cinesrc.st"
    );
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }

  return (
    <div className="player-backdrop">
      <div className="player-window">
        <header className="player-header">
          <div>
            <span className="tag">NOW WATCHING</span>
            <h2>{title.title || title.name}</h2>
          </div>

          <button className="modal-close" onClick={onClose}>
            <X />
          </button>
        </header>

        {isTV && (
          <div className="episode-controls">
            <button onClick={() => {
              setSeason(Math.max(1, season - 1));
              setEpisode(1);
            }}>
              <ChevronLeft size={17} /> Season
            </button>

            <span>Season {season}</span>

            <button onClick={() => {
              setSeason(season + 1);
              setEpisode(1);
            }}>
              Season <ChevronRight size={17} />
            </button>

            <button onClick={() => setEpisode(Math.max(1, episode - 1))}>
              −
            </button>

            <span>Episode {episode}</span>

            <button onClick={() => setEpisode(episode + 1)}>
              +
            </button>
          </div>
        )}

        <div className="video-container">
          <iframe
            ref={iframeRef}
            key={embedURL}
            src={embedURL}
            title={title.title || title.name}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="origin"
          />
        </div>

        <div className="player-note">
          <span>{status}</span>
          <span>
            {formatTime(currentTime)}
            {duration > 0 && ` / ${formatTime(duration)}`}
          </span>
        </div>
      </div>
    </div>
  );
}
