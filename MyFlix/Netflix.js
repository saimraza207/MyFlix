/* ===========================
   MyFlix — Final (dynamic blurred background + redirect trailers)
   API key already inserted
   =========================== */

const apiKey = "68f5f55ec12cf7f269ddfcc7c56ec340";
const baseUrl = "https://api.themoviedb.org/3";
const imgBase = "https://image.tmdb.org/t/p";

/* Build URL helper: endpoints passed with trailing ? or & to make concatenation consistent */
function buildUrl(endpoint) {
  if (!endpoint) return null;
  return endpoint.includes("?")
    ? `${baseUrl}${endpoint}api_key=${apiKey}`
    : `${baseUrl}${endpoint}?api_key=${apiKey}`;
}

/* Fetch helper */
async function fetchData(endpoint) {
  try {
    const url = buildUrl(endpoint);
    const res = await fetch(url);
    const json = await res.json();
    return json.results || [];
  } catch (err) {
    console.error("API fetch error:", err);
    return [];
  }
}

/* TMDB page URL */
function tmdbPageUrl(item) {
  const type = item.media_type || (item.title && !item.name ? "movie" : "tv");
  return type === "movie"
    ? `https://www.themoviedb.org/movie/${item.id}`
    : `https://www.themoviedb.org/tv/${item.id}`;
}

/* Escape text for safety */
function escapeHtml(text = "") {
  return String(text).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

/* Guess type */
function guessTypeFromItem(item) {
  if (item.media_type) return item.media_type;
  if (item.title && !item.name) return "movie";
  return "tv";
}

/* Create card */
function createCard(item) {
  const card = document.createElement("article");
  card.className = "card";

  const img = document.createElement("img");
  img.src = item.poster_path ? `${imgBase}/w500${item.poster_path}` : `https://via.placeholder.com/300x450?text=No+Image`;
  img.alt = item.title || item.name || "Title";
  card.appendChild(img);

  const overlay = document.createElement("div");
  overlay.className = "card-overlay";
  overlay.innerHTML = `
    <h4>${escapeHtml(item.title || item.name || "Untitled")}</h4>
    <div class="card-actions">
      <button class="online-btn">🔗 Watch Online</button>
      <button class="trailer-btn">▶ Trailer</button>
    </div>
  `;
  card.appendChild(overlay);

  overlay.querySelector(".online-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    const url = tmdbPageUrl(item);
    window.open(url, "_blank");
  });

  overlay.querySelector(".trailer-btn").addEventListener("click", async (e) => {
    e.stopPropagation();
    await openTrailerInYoutube(item.id, item.media_type || guessTypeFromItem(item));
  });

  card.addEventListener("click", () => {
    const title = item.title || item.name || "Untitled";
    const overview = item.overview || "No description available.";
    alert(`${title}\n\n${overview}`);
  });

  return card;
}

/* Build row */
async function buildRow(row) {
  const endpoint = row.dataset.endpoint;
  const container = row.querySelector(".row-cards");
  container.innerHTML = `<p style="color:var(--muted)">Loading...</p>`;

  const items = await fetchData(endpoint);
  container.innerHTML = "";
  if (!items.length) {
    container.innerHTML = `<p style="color:var(--muted)">No items found.</p>`;
    return;
  }

  items.slice(0, 16).forEach(it => container.appendChild(createCard(it)));
}

/* HERO & dynamic background */
let heroItems = [];
let heroIndex = 0;
let heroTimer;

async function loadHero() {
  const items = await fetchData("/trending/all/week?");
  if (!items.length) return;

  heroItems = items.filter(i => i.backdrop_path).slice(0, 8);
  const heroSlider = document.getElementById("heroSlider");
  heroSlider.innerHTML = "";

  heroItems.forEach((it, idx) => {
    const slide = document.createElement("div");
    slide.className = "hero-slide";
    slide.style.backgroundImage = `url(${imgBase}/original${it.backdrop_path})`;
    slide.dataset.index = idx;

    const inner = document.createElement("div");
    inner.className = "hero-inner";
    inner.innerHTML = `<div class="hero-content">
      <h2 class="hero-title">${escapeHtml(it.title || it.name)}</h2>
      <p class="hero-overview">${escapeHtml((it.overview || "").slice(0, 220))}${(it.overview && it.overview.length>220) ? "..." : ""}</p>
      <div class="hero-cta">
        <button class="btn play" data-id="${it.id}" data-type="${it.media_type || guessTypeFromItem(it)}">▶ Play</button>
        <button class="btn info" data-id="${it.id}" data-type="${it.media_type || guessTypeFromItem(it)}">ℹ More Info</button>
      </div>
    </div>`;

    slide.appendChild(inner);
    heroSlider.appendChild(slide);
  });

  heroIndex = 0;
  setActiveHero(heroIndex);
  startHeroTimer();

  // hook hero CTA
  document.querySelectorAll(".hero-cta .play").forEach(btn =>
    btn.addEventListener("click", async (e) => {
      const id = e.currentTarget.dataset.id;
      const type = e.currentTarget.dataset.type;
      await openTrailerInYoutube(id, type);
    })
  );
  document.querySelectorAll(".hero-cta .info").forEach(btn =>
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      const type = e.currentTarget.dataset.type;
      const url = type === "movie" ? `https://www.themoviedb.org/movie/${id}` : `https://www.themoviedb.org/tv/${id}`;
      window.open(url, "_blank");
    })
  );
}

/* Set active hero slide and update background (blurred) */
function setActiveHero(i) {
  const slides = document.querySelectorAll(".hero-slide");
  slides.forEach(s => s.classList.remove("active"));
  if (slides[i]) slides[i].classList.add("active");

  const item = heroItems[i];
  const pageBg = document.getElementById("pageBg");
  if (item && item.backdrop_path) {
    const url = `${imgBase}/original${item.backdrop_path}`;
    // use background-image change to trigger smooth transition
    pageBg.style.backgroundImage = `url('${url}')`;
  }
}

function startHeroTimer() {
  stopHeroTimer();
  heroTimer = setInterval(() => {
    if (!heroItems.length) return;
    heroIndex = (heroIndex + 1) % heroItems.length;
    setActiveHero(heroIndex);
  }, 8000);
}
function stopHeroTimer(){ if (heroTimer) clearInterval(heroTimer); }

/* hero nav */
document.getElementById("heroPrev").addEventListener("click", () => {
  stopHeroTimer();
  heroIndex = (heroIndex - 1 + heroItems.length) % heroItems.length;
  setActiveHero(heroIndex);
  startHeroTimer();
});
document.getElementById("heroNext").addEventListener("click", () => {
  stopHeroTimer();
  heroIndex = (heroIndex + 1) % heroItems.length;
  setActiveHero(heroIndex);
  startHeroTimer();
});

/* Scroll buttons (outside rows) */
function addScrollButtons() {
  document.querySelectorAll(".row").forEach(row => {
    const container = row.querySelector(".row-cards");
    const left = row.querySelector(".scroll-btn.left");
    const right = row.querySelector(".scroll-btn.right");

    if (!container || !left || !right) return;

    // remove old handlers by cloning
    left.replaceWith(left.cloneNode(true));
    right.replaceWith(right.cloneNode(true));
    const newLeft = row.querySelector(".scroll-btn.left");
    const newRight = row.querySelector(".scroll-btn.right");

    newLeft.addEventListener("click", () => container.scrollBy({ left: -520, behavior: "smooth" }));
    newRight.addEventListener("click", () => container.scrollBy({ left: 520, behavior: "smooth" }));
  });

  // search results scroll buttons
  const sr = document.getElementById("searchResults");
  if (sr) {
    const container = sr.querySelector(".row-cards");
    const left = sr.querySelector(".scroll-btn.left");
    const right = sr.querySelector(".scroll-btn.right");
    if (container && left && right) {
      left.replaceWith(left.cloneNode(true));
      right.replaceWith(right.cloneNode(true));
      sr.querySelector(".scroll-btn.left").addEventListener("click", () => container.scrollBy({ left: -520, behavior: "smooth" }));
      sr.querySelector(".scroll-btn.right").addEventListener("click", () => container.scrollBy({ left: 520, behavior: "smooth" }));
    }
  }
}

/* SEARCH */
async function searchMovies(query) {
  const searchSection = document.getElementById("searchResults");
  const container = searchSection.querySelector(".row-cards");
  if (!query) {
    searchSection.style.display = "none";
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `<p style="color:var(--muted)">Searching...</p>`;
  const results = await fetchData(`/search/multi?query=${encodeURIComponent(query)}&`);
  container.innerHTML = "";

  if (!results.length) {
    container.innerHTML = `<p style="color:var(--muted)">No results found.</p>`;
    searchSection.style.display = "block";
    return;
  }

  results.slice(0, 20).forEach(it => container.appendChild(createCard(it)));
  searchSection.style.display = "block";
  addScrollButtons();
}

document.getElementById("searchBtn").addEventListener("click", () => {
  const q = document.getElementById("searchInput").value.trim();
  searchMovies(q);
});
document.getElementById("searchInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchMovies(e.target.value.trim());
});

/* Open trailer in YouTube (new tab) */
async function openTrailerInYoutube(id, type = "movie") {
  try {
    const url = `${baseUrl}/${type}/${id}/videos?api_key=${apiKey}`;
    const res = await fetch(url);
    const json = await res.json();
    const trailer = (json.results || []).find(v => v.site === "YouTube" && v.type === "Trailer") || (json.results || [])[0];
    if (trailer) {
      const yt = `https://www.youtube.com/watch?v=${trailer.key}`;
      window.open(yt, "_blank");
    } else {
      alert("Trailer not available.");
    }
  } catch (err) {
    console.error("Trailer error:", err);
    alert("Could not load trailer.");
  }
}

/* INIT */
async function init() {
  document.getElementById("year").textContent = new Date().getFullYear();

  // hero + dynamic background
  await loadHero();

  // rows
  const rows = document.querySelectorAll(".row");
  for (const r of rows) await buildRow(r);

  addScrollButtons();
}

window.addEventListener("load", init);

