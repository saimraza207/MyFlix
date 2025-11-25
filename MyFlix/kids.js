/* kids.js
   Kids page content using your TMDB API key
   - Family (10751) and Animation (16) filters
   - Watch Now -> TMDB page
   - Watch Trailer -> opens YouTube in new tab (if available)
*/

const API_KEY = "68f5f55ec12cf7f269ddfcc7c56ec340";
const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

// helper to build URL; endpoints provided include trailing ? or & to simplify
function buildUrl(endpoint) {
  if (!endpoint) return null;
  return endpoint.includes("?")
    ? `${BASE}${endpoint}api_key=${API_KEY}`
    : `${BASE}${endpoint}?api_key=${API_KEY}`;
}

async function fetchData(endpoint) {
  try {
    const url = buildUrl(endpoint);
    const r = await fetch(url);
    const json = await r.json();
    return json.results || [];
  } catch (err) {
    console.error("Kids fetch error:", err);
    return [];
  }
}

/* Create a kids card DOM */
function createKidsCard(item) {
  const card = document.createElement("div");
  card.className = "kids-card";

  const img = document.createElement("img");
  img.alt = item.title || item.name || "Kids title";
  img.src = item.poster_path ? `${IMG}/w300${item.poster_path}` : "https://via.placeholder.com/300x450?text=No+Image";
  card.appendChild(img);

  const info = document.createElement("div");
  info.className = "kc-info";
  const title = document.createElement("h4");
  title.textContent = (item.title || item.name || "Untitled");
  info.appendChild(title);

  const actions = document.createElement("div");
  actions.className = "kc-actions";

  const watch = document.createElement("button");
  watch.className = "kids-btn watch";
  watch.textContent = "Watch Now";
  watch.addEventListener("click", (e) => {
    e.stopPropagation();
    const type = item.title && !item.name ? "movie" : "tv";
    const url = type === "movie" ? `https://www.themoviedb.org/movie/${item.id}` : `https://www.themoviedb.org/tv/${item.id}`;
    window.open(url, "_blank");
  });

  const trailer = document.createElement("button");
  trailer.className = "kids-btn trailer";
  trailer.textContent = "Trailer";
  trailer.addEventListener("click", async (e) => {
    e.stopPropagation();
    const type = item.title && !item.name ? "movie" : "tv";
    await openTrailerInYoutube(item.id, type);
  });

  actions.appendChild(watch);
  actions.appendChild(trailer);

  card.appendChild(info);
  card.appendChild(actions);

  // quick click shows short description (safe preview)
  card.addEventListener("click", () => {
    const overview = item.overview || "No description available.";
    alert(`${item.title || item.name}\n\n${overview}`);
  });

  return card;
}

/* Build row contents */
async function buildKidsRow(row) {
  const endpoint = row.dataset.endpoint;
  const container = row.querySelector(".kids-cards");
  container.innerHTML = `<p style="color:#376">Loading...</p>`;

  const items = await fetchData(endpoint);
  container.innerHTML = "";
  if (!items.length) {
    container.innerHTML = `<p style="color:#376">No items found.</p>`;
    return;
  }

  // show first 14 items
  items.slice(0, 14).forEach(it => container.appendChild(createKidsCard(it)));
}

/* Scroll arrows for each row */
function addKidsScroll() {
  document.querySelectorAll(".kids-row").forEach(row => {
    const container = row.querySelector(".kids-cards");
    const left = row.querySelector(".kids-scroll.left");
    const right = row.querySelector(".kids-scroll.right");
    if (!container || !left || !right) return;

    // clone buttons to avoid duplicate handlers
    left.replaceWith(left.cloneNode(true));
    right.replaceWith(right.cloneNode(true));
    const nLeft = row.querySelector(".kids-scroll.left");
    const nRight = row.querySelector(".kids-scroll.right");

    nLeft.addEventListener("click", () => container.scrollBy({ left: -440, behavior: "smooth" }));
    nRight.addEventListener("click", () => container.scrollBy({ left: 440, behavior: "smooth" }));
  });
}

/* Search not required on kids page but you can add if needed */

/* Open trailer on YouTube (new tab) */
async function openTrailerInYoutube(id, type = "movie") {
  try {
    const url = `${BASE}/${type}/${id}/videos?api_key=${API_KEY}`;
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

/* Init page */
async function kidsInit() {
  document.getElementById("kidsYear").textContent = new Date().getFullYear();

  const rows = document.querySelectorAll(".kids-row");
  for (const r of rows) await buildKidsRow(r);

  addKidsScroll();
}

window.addEventListener("load", kidsInit);
