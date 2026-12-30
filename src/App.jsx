import { createParty, joinParty } from "./parties";
import { supabase } from "./supabase";
import Player from "./player.jsx";
import { useEffect, useState } from "react";
import {
  Search, Home, Compass, Film, Tv, Users,
  Plus, Play, Bell, Settings, Clapperboard, X
} from "lucide-react";
import "./App.css";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE = "https://api.themoviedb.org/3";
const IMAGE = "https://image.tmdb.org/t/p/";

function poster(path, size = "w500") {
  return path ? `${IMAGE}${size}${path}` : "";
}

function App() {
  const [movies, setMovies] = useState([]);
  const [trending, setTrending] = useState([]);
  const [tvShows, setTvShows] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
const [selected, setSelected] = useState(null);
const [playing, setPlaying] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [party, setParty] = useState(null);
const [partyLoading, setPartyLoading] = useState(false);
const [partyError, setPartyError] = useState("");
const [showJoin, setShowJoin] = useState(false);
const [joinCode, setJoinCode] = useState("");
const [joinError, setJoinError] = useState("");
const [joining, setJoining] = useState(false);
const [isHost, setIsHost] = useState(false);
const [remoteCommand, setRemoteCommand] = useState(null);

  useEffect(() => {
    async function loadCinema() {
      try {
        if (!API_KEY) throw new Error("TMDB API key is missing. Check your .env file.");

        const requests = [
          fetch(`${BASE}/trending/movie/week?api_key=${API_KEY}`),
          fetch(`${BASE}/movie/popular?api_key=${API_KEY}`),
          fetch(`${BASE}/tv/popular?api_key=${API_KEY}`)
        ];

        const responses = await Promise.all(requests);
        if (responses.some(response => !response.ok)) {
          throw new Error("TMDB couldn't load the films. Check your API key.");
        }

        const data = await Promise.all(responses.map(response => response.json()));

        setTrending(data[0].results.filter(item => !item.adult));
        setMovies(data[1].results.filter(item => !item.adult));
        setTvShows(data[2].results.filter(item => !item.adult));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadCinema();
  }, []);

  useEffect(() => {
    if (!search.trim()) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${BASE}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(search)}&include_adult=false`,
          { signal: controller.signal }
        );

        if (!response.ok) throw new Error("Search failed. Please try again.");

        const data = await response.json();
        const results = data.results.filter(
          item => !item.adult && ["movie", "tv"].includes(item.media_type)
        );

        setMovies(results.filter(item => item.media_type === "movie"));
        setTvShows(results.filter(item => item.media_type === "tv"));
        setCategory("All");
        setError("");
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  useEffect(() => {
    if (search.trim()) return;

    async function restoreLists() {
      try {
        const [movieResponse, tvResponse] = await Promise.all([
          fetch(`${BASE}/movie/popular?api_key=${API_KEY}`),
          fetch(`${BASE}/tv/popular?api_key=${API_KEY}`)
        ]);
        const [movieData, tvData] = await Promise.all([
          movieResponse.json(),
          tvResponse.json()
        ]);
        setMovies(movieData.results.filter(item => !item.adult));
        setTvShows(tvData.results.filter(item => !item.adult));
      } catch {
        // Initial loading effect handles the main error state.
      }
    }

    restoreLists();
  }, [search]);

  const allTitles = [
    ...movies.map(item => ({ ...item, media_type: "movie" })),
    ...tvShows.map(item => ({ ...item, media_type: "tv" }))
  ];

  const visibleTitles = allTitles.filter(item => {
    if (category === "Movies") return item.media_type === "movie";
    if (category === "TV Shows") return item.media_type === "tv";
    return true;
  });

  const featured = trending[0];

  function titleName(item) {
    return item.title || item.name || "Untitled";
  }

  function openTitle(item) {
  setParty(null);
  setPartyError("");

  setSelected({
    ...item,
    media_type: item.media_type || "movie"
  });
}
async function handleCreateParty() {
  if (!selected || !selected.id) {
    setPartyError("Please select a film or TV show first.");
    return;
  }

  try {
    setPartyLoading(true);
    setPartyError("");

    const newParty = await createParty(selected);

    setParty(newParty);
    setIsHost(true);
    setPlaying(selected);

  } catch (error) {
    setPartyError(error.message || "Couldn't create your party.");
  } finally {
    setPartyLoading(false);
  }
}
async function handleJoinParty() {
  if (joinCode.length !== 6) return;

  setJoining(true);
  setJoinError("");

  try {
    const partyId = await joinParty(joinCode);

    const { data, error } = await supabase
      .from("watch_parties")
      .select("*")
      .eq("id", partyId)
      .single();

    if (error) throw error;

   setParty({
  id: data.id,
  code: data.code,
  title: data.media_title,
  media_id: data.media_id,
  media_type: data.media_type
});

setIsHost(false);
setPlaying({
  id: data.media_id,
  title: data.media_title,
  name: data.media_title,
  media_type: data.media_type
});
    setShowJoin(false);
    setJoinCode("");
  } catch (error) {
    setJoinError(error.message || "Couldn't join that party.");
  } finally {
    setJoining(false);
  }
}
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <Clapperboard size={27} />
          <span>DISCORD <span className="red">CINEMA</span></span>
        </div>

        <p className="nav-label">MENU</p>
        <nav>
          <a className="active"><Home /> Home</a>
          <a><Compass /> Discover</a>
          <a><Film /> Movies</a>
          <a><Tv /> TV Shows</a>
          <a><Users /> Watch Parties</a>
        </nav>

        <div className="sidebar-bottom">
          <a><Settings /> Settings</a>
          <div className="profile">
            <div className="avatar">D</div>
            <div><b>Discord User</b><small>Welcome back</small></div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-logo">DISCORD <span className="red">CINEMA</span></div>
          <div className="search">
            <Search size={19} />
            <input
              placeholder="Search thousands of films and TV shows..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
            {search && <button className="clear-search" onClick={() => setSearch("")}><X size={16}/></button>}
          </div>
          <button className="icon-button"><Bell /></button>
          <button
  className="create-button"
  onClick={() => {
    if (!selected) {
      setPartyError("Click a film poster first to select a film.");
      return;
    }

    handleCreateParty();
  }}
>
  <Plus size={18} /> Create Party
</button>
        </header>

        {!search && featured && (
          <section
            className="hero"
            style={{
              backgroundImage: `linear-gradient(90deg, #090909 0%, rgba(9,9,9,.88) 35%, rgba(9,9,9,.1) 100%), url('${poster(featured.backdrop_path, "original")}')`
            }}
          >
            <div className="hero-content">
              <span className="tag">TRENDING THIS WEEK</span>
              <h1>{titleName(featured).toUpperCase()}</h1>
              <div className="meta">
                {featured.release_date?.slice(0, 4) || "Recently released"}
                <span>•</span> Movie
                {featured.vote_average > 0 && <><span>•</span> ★ {featured.vote_average.toFixed(1)}</>}
              </div>
              <p>{featured.overview || "Discover what's trending and find your next film to watch."}</p>
              <button className="watch-button" onClick={() => openTitle(featured)}>
                <Play size={18} fill="currentColor" /> View Details
              </button>

<div className="party-buttons">
  <button
    className="create-button"
    onClick={() => {
      if (selected) {
        handleCreateParty();
      } else {
        setPartyError("Open a film first to create a party.");
      }
    }}
  >
    <Plus size={18} /> Create Party
  </button>

  <button
    className="join-button"
    onClick={() => {
      setJoinError("");
      setShowJoin(true);
    }}
  >
    <Users size={18} /> Join Party
  </button>
</div>

{party && (
  <div className="party-code">
    <h3>Your party is ready!</h3>
    <p>Share this code with your friends:</p>
    <strong>{party.code}</strong>
    <button onClick={() => navigator.clipboard.writeText(party.code)}>
      Copy Code
    </button>
  </div>
)}

{partyError && <p className="error-message">{partyError}</p>}

            </div>
          </section>
        )}

        <section className="library">
          <div className="section-heading">
            <div>
              <h2>{search ? "Search Results" : "Explore Cinema"}</h2>
              <p>{search ? `Results for "${search}"` : "Discover films and shows from TMDB."}</p>
            </div>
            <span className="count">{visibleTitles.length} TITLES</span>
          </div>

          {!search && (
            <div className="filters">
              {["All", "Movies", "TV Shows"].map(item => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  className={category === item ? "selected" : ""}
                >
                  {item}
                </button>
              ))}
            </div>
          )}

          {error && <p className="error-message">{error}</p>}
          {loading && <p className="loading-message">Loading cinema...</p>}

          {!loading && !error && (
            <div className="movie-grid">
              {visibleTitles.map(item => (
                <article className="movie-card" key={`${item.media_type}-${item.id}`} onClick={() => openTitle(item)}>
                  <div className="poster">
                    {item.poster_path ? (
                      <img src={poster(item.poster_path)} alt={titleName(item)} loading="lazy" />
                    ) : <div className="no-poster">No poster available</div>}
                    <div className="poster-overlay">
                      <button aria-label={`View ${titleName(item)}`}><Play fill="currentColor" /></button>
                    </div>
                  </div>
                  <h3>{titleName(item)}</h3>
                  <small>
                    {(item.release_date || item.first_air_date || "").slice(0, 4) || "Unknown year"}
                    {" · "}
                    {item.media_type === "tv" ? "TV Show" : "Movie"}
                    {item.vote_average > 0 ? ` · ★ ${item.vote_average.toFixed(1)}` : ""}
                  </small>
                </article>
              ))}
            </div>
          )}

          {!loading && !error && visibleTitles.length === 0 && (
            <p className="empty">No titles found. Try another search.</p>
          )}
        </section>
      </main>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <section className="details-modal" onClick={event => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)}><X /></button>
            {selected.backdrop_path && (
              <img className="modal-backdrop-image" src={poster(selected.backdrop_path, "w1280")} alt="" />
            )}
            <div className="modal-info">
              <span className="tag">{selected.media_type === "tv" ? "TV SHOW" : "MOVIE"}</span>
              <h2>{titleName(selected)}</h2>
              <p className="modal-meta">
                {(selected.release_date || selected.first_air_date || "").slice(0, 4)}
                {selected.vote_average > 0 && ` · ★ ${selected.vote_average.toFixed(1)}/10`}
              </p>
              <p>{selected.overview || "No description available."}</p>
              <div className="modal-actions">
  <button
    className="watch-button"
    onClick={() => {
      setPlaying(selected);
      setSelected(null);
    }}
  >
    <Play size={18} fill="currentColor" /> Watch
  </button>

  <button
    className="create-button"
    onClick={handleCreateParty}
    disabled={partyLoading}
  >
    <Plus size={18} />
    {partyLoading ? "Creating..." : "Create Watch Party"}
  </button>
</div>

{party && (
  <div className="party-code">
    <h3>Your party is ready!</h3>
    <strong>{party.code}</strong>
    <button onClick={() => navigator.clipboard.writeText(party.code)}>
      Copy Code
    </button>
  </div>
)}

{partyError && <p className="error-message">{partyError}</p>}
            </div>
          </section>
        </div>
      )}

      {playing && (
  <Player
    title={playing}
    onClose={() => setPlaying(null)}
    onPlaybackEvent={(event) => {
      console.log("Playback event:", event);
    }}
  />
)}
      {showJoin && (
  <div className="modal-backdrop" onClick={() => setShowJoin(false)}>
    <section
      className="details-modal join-modal"
      onClick={event => event.stopPropagation()}
    >
      <button
        className="close-button"
        onClick={() => setShowJoin(false)}
      >
        <X />
      </button>

      <h2>Join a Watch Party</h2>
      <p>Enter the 6-character code shared by your friend.</p>

      <input
        className="join-input"
        value={joinCode}
        onChange={event => setJoinCode(event.target.value.toUpperCase())}
        placeholder="ABC123"
        maxLength={6}
      />

      {joinError && <p className="error-message">{joinError}</p>}

      <button
        className="create-button"
        onClick={handleJoinParty}
        disabled={joining || joinCode.length !== 6}
      >
        {joining ? "Joining..." : "Join Party"}
      </button>
    </section>
  </div>
)}
    </div>
  );
}

export default App;