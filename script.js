
/* ============================================================
   SOWROTEIMAGIART
   Production-Oriented Frontend JavaScript
   HTML + CSS + Backend API Integration
   ============================================================ */

"use strict";

/* ============================================================
   1. CONFIGURATION
   ============================================================ */

const APP_CONFIG = {
  brandName: "Sowroteimagiart",

  // Backend deploy झाल्यावर इथे त्याची खरी URL द्यायची.
  // Example: https://your-backend.com/api
  API_BASE_URL: "",

  endpoints: {
    artworks: "/artworks",
    contact: "/contact",
    newsletter: "/newsletter/subscribe"
  },

  storageKeys: {
    theme: "sowrotei-theme",
    wishlist: "sowrotei-wishlist"
  }
};


/* ============================================================
   2. APPLICATION STATE
   ============================================================ */

const state = {
  artworks: [],
  activeCategory: "all",
  searchQuery: "",
  sortOrder: "default",
  wishlist: loadWishlist()
};


/* ============================================================
   3. DOM UTILITIES
   ============================================================ */

function getElement(selector, parent = document) {
  return parent.querySelector(selector);
}

function getElements(selector, parent = document) {
  return [...parent.querySelectorAll(selector)];
}

function createElement(tag, className = "", text = "") {
  const element = document.createElement(tag);

  if (className) element.className = className;

  if (text !== undefined && text !== "") {
    element.textContent = text;
  }

  return element;
}

function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const url = new URL(value);

    return ["https:", "http:"].includes(url.protocol);
  } catch {
    return false;
  }
}


/* ============================================================
   4. NOTIFICATIONS
   ============================================================ */

function showToast(message, type = "info") {
  const toast =
    getElement("#toast") ||
    getElement(".toast");

  if (!toast) {
    console.log(message);
    return;
  }

  toast.textContent = message;
  toast.dataset.type = type;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}


/* ============================================================
   5. BACKEND API SERVICE
   ============================================================ */

const API = {
  async request(endpoint, options = {}) {
    if (!APP_CONFIG.API_BASE_URL) {
      throw new Error(
        "Backend is not configured. API URL is missing."
      );
    }

    const baseURL = APP_CONFIG.API_BASE_URL.replace(/\/$/, "");
    const path = endpoint.replace(/^\//, "");

    const response = await fetch(`${baseURL}/${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        ...options.headers
      }
    });

    let result = {};

    try {
      result = await response.json();
    } catch {
      result = {};
    }

    if (!response.ok) {
      throw new Error(
        result.message ||
        result.error ||
        `Request failed with status ${response.status}`
      );
    }

    return result;
  },

  getArtworks() {
    return this.request(APP_CONFIG.endpoints.artworks);
  },

  submitContact(data) {
    return this.request(APP_CONFIG.endpoints.contact, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  subscribeNewsletter(data) {
    return this.request(APP_CONFIG.endpoints.newsletter, {
      method: "POST",
      body: JSON.stringify(data)
    });
  }
};


/* ============================================================
   6. THEME MANAGEMENT
   ============================================================ */

function getPreferredTheme() {
  const saved = localStorage.getItem(
    APP_CONFIG.storageKeys.theme
  );

  if (saved === "light" || saved === "dark") {
    return saved;
  }

  return window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches ? "dark" : "light";
}

function applyTheme(theme) {
  const selected = theme === "dark" ? "dark" : "light";

  document.documentElement.setAttribute(
    "data-theme",
    selected
  );

  document.body.setAttribute(
    "data-theme",
    selected
  );

  localStorage.setItem(
    APP_CONFIG.storageKeys.theme,
    selected
  );

  const button =
    getElement("#themeToggle") ||
    getElement("[data-theme-toggle]");

  if (button) {
    button.setAttribute(
      "aria-label",
      selected === "dark"
        ? "Switch to light theme"
        : "Switch to dark theme"
    );

    button.setAttribute(
      "aria-pressed",
      String(selected === "dark")
    );
  }
}

function initializeTheme() {
  applyTheme(getPreferredTheme());

  const button =
    getElement("#themeToggle") ||
    getElement("[data-theme-toggle]");

  button?.addEventListener("click", () => {
    const current =
      document.documentElement.getAttribute("data-theme");

    applyTheme(current === "dark" ? "light" : "dark");
  });
}


/* ============================================================
   7. WISHLIST
   ============================================================ */

function loadWishlist() {
  try {
    const saved = localStorage.getItem(
      APP_CONFIG.storageKeys.wishlist
    );

    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWishlist() {
  localStorage.setItem(
    APP_CONFIG.storageKeys.wishlist,
    JSON.stringify(state.wishlist)
  );

  updateWishlistCount();
}

function isWishlisted(id) {
  return state.wishlist.includes(id);
}

function updateWishlistCount() {
  const counter =
    getElement("#wishlistCount") ||
    getElement("[data-wishlist-count]");

  if (counter) {
    counter.textContent = String(state.wishlist.length);
  }
}

function toggleWishlist(id) {
  if (isWishlisted(id)) {
    state.wishlist = state.wishlist.filter(
      item => item !== id
    );

    showToast("Removed from wishlist.");
  } else {
    state.wishlist.push(id);

    showToast("Added to wishlist.");
  }

  saveWishlist();
  renderArtworks();
}


/* ============================================================
   8. ARTWORK CARD
   ============================================================ */

function createArtworkCard(artwork) {
  const card = createElement("article", "art-card");

  card.dataset.artworkId = artwork.id;

  const imageWrapper = createElement(
    "div",
    "artwork-image-wrapper"
  );

  if (isValidHttpUrl(artwork.image)) {
    const image = createElement("img");

    image.src = artwork.image;
    image.alt = artwork.title || "Original artwork";
    image.loading = "lazy";
    image.decoding = "async";

    image.addEventListener("error", () => {
      image.remove();
      imageWrapper.classList.add("image-placeholder");
    });

    imageWrapper.appendChild(image);
  } else {
    imageWrapper.classList.add("image-placeholder");

    imageWrapper.appendChild(
      createElement(
        "span",
        "artwork-placeholder-text",
        "Artwork image unavailable"
      )
    );
  }

  const wishlistButton = createElement(
    "button",
    "wishlist-button",
    isWishlisted(artwork.id) ? "♥" : "♡"
  );

  wishlistButton.type = "button";

  wishlistButton.setAttribute(
    "aria-label",
    isWishlisted(artwork.id)
      ? "Remove from wishlist"
      : "Add to wishlist"
  );

  wishlistButton.setAttribute(
    "aria-pressed",
    String(isWishlisted(artwork.id))
  );

  wishlistButton.addEventListener("click", () => {
    toggleWishlist(artwork.id);
  });

  imageWrapper.appendChild(wishlistButton);

  const content = createElement(
    "div",
    "art-card-content"
  );

  content.appendChild(
    createElement(
      "span",
      "artwork-category",
      artwork.category || "Artwork"
    )
  );

  content.appendChild(
    createElement(
      "h3",
      "",
      artwork.title || "Untitled Artwork"
    )
  );

  content.appendChild(
    createElement(
      "p",
      "",
      artwork.description || ""
    )
  );

  if (
    artwork.price !== null &&
    artwork.price !== undefined &&
    Number.isFinite(Number(artwork.price))
  ) {
    content.appendChild(
      createElement(
        "p",
        "art-price",
        `₹${Number(artwork.price).toLocaleString("en-IN")}`
      )
    );
  }

  if (isValidHttpUrl(artwork.amazonUrl)) {
    const link = createElement(
      "a",
      "amazon-buy-link",
      "View on Amazon ↗"
    );

    link.href = artwork.amazonUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer sponsored";

    content.appendChild(link);
  }

  card.append(imageWrapper, content);

  return card;
}


/* ============================================================
   9. FILTERING AND SORTING
   ============================================================ */

function getFilteredArtworks() {
  let results = [...state.artworks];

  if (state.activeCategory !== "all") {
    results = results.filter(artwork =>
      String(artwork.category).toLowerCase() ===
      state.activeCategory
    );
  }

  if (state.searchQuery) {
    const query = state.searchQuery.toLowerCase();

    results = results.filter(artwork => {
      const text = [
        artwork.title,
        artwork.category,
        artwork.description
      ].filter(Boolean).join(" ").toLowerCase();

      return text.includes(query);
    });
  }

  switch (state.sortOrder) {
    case "name-asc":
      results.sort((a, b) =>
        a.title.localeCompare(b.title)
      );
      break;

    case "name-desc":
      results.sort((a, b) =>
        b.title.localeCompare(a.title)
      );
      break;

    case "price-low":
      results.sort((a, b) =>
        (Number(a.price) || 0) - (Number(b.price) || 0)
      );
      break;

    case "price-high":
      results.sort((a, b) =>
        (Number(b.price) || 0) - (Number(a.price) || 0)
      );
      break;
  }

  return results;
}


/* ============================================================
   10. RENDERING
   ============================================================ */

function renderArtworkGrid(container, artworks) {
  if (!container) return;

  container.replaceChildren();

  artworks.forEach(artwork => {
    container.appendChild(createArtworkCard(artwork));
  });
}

function renderArtworks() {
  const featuredGrid = getElement("#featuredGrid");
  const artworkGrid = getElement("#artworkGrid");

  const featured = state.artworks.filter(
    artwork => artwork.featured === true
  );

  const filtered = getFilteredArtworks();

  renderArtworkGrid(featuredGrid, featured);
  renderArtworkGrid(artworkGrid, filtered);

  const emptyState =
    getElement("#emptyState") ||
    getElement(".empty-state");

  if (emptyState) {
    emptyState.hidden = filtered.length > 0;
  }

  updateWishlistCount();
}


/* ============================================================
   11. CATEGORY FILTERS
   ============================================================ */

function initializeCategoryFilters() {
  const buttons = getElements(
    ".category-filters button, .filter-buttons button, [data-filter]"
  );

  buttons.forEach(button => {
    button.addEventListener("click", () => {
      const category =
        button.dataset.filter ||
        button.dataset.category ||
        button.textContent.trim().toLowerCase();

      state.activeCategory = category.toLowerCase();

      buttons.forEach(item => {
        item.classList.remove("active");
        item.setAttribute("aria-pressed", "false");
      });

      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");

      renderArtworks();
    });
  });
}


/* ============================================================
   12. SEARCH
   ============================================================ */

function initializeSearch() {
  const input =
    getElement("#searchInput") ||
    getElement("#artworkSearch") ||
    getElement(".search-panel input");

  input?.addEventListener("input", event => {
    state.searchQuery = event.target.value.trim();
    renderArtworks();
  });

  const toggle =
    getElement("#searchToggle") ||
    getElement("[data-search-toggle]");

  const panel = getElement("#searchPanel");

  toggle?.addEventListener("click", () => {
    if (!panel) return;

    const open = panel.classList.toggle("active");

    toggle.setAttribute("aria-expanded", String(open));

    if (open) input?.focus();
  });
}


/* ============================================================
   13. SORTING
   ============================================================ */

function initializeSorting() {
  const select =
    getElement("#sortSelect") ||
    getElement("#sortArtwork") ||
    getElement("[data-sort]");

  select?.addEventListener("change", event => {
    state.sortOrder = event.target.value;
    renderArtworks();
  });
}


/* ============================================================
   14. CONTACT FORM - REAL API SUBMISSION
   ============================================================ */

function initializeContactForm() {
  const form =
    getElement("#contactForm") ||
    getElement(".contact form");

  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const submitButton = form.querySelector(
      'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    const formData = new FormData(form);

    const data = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      subject: String(formData.get("subject") || "").trim(),
      message: String(formData.get("message") || "").trim()
    };

    if (!data.name || !data.email || !data.message) {
      showToast("Please complete all required fields.", "error");
      return;
    }

    if (!APP_CONFIG.API_BASE_URL) {
      showToast("Contact service is not connected yet.", "error");
      return;
    }

    try {
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";
      }

      await API.submitContact(data);

      showToast(
        "Your message has been submitted successfully.",
        "success"
      );

      form.reset();

    } catch (error) {
      console.error("Contact submission error:", error);

      showToast(
        error.message || "Unable to send your message.",
        "error"
      );

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    }
  });
}


/* ============================================================
   15. NEWSLETTER - REAL API SUBMISSION
   ============================================================ */

function initializeNewsletterForm() {
  const form =
    getElement("#newsletterForm") ||
    getElement(".newsletter form");

  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const submitButton = form.querySelector(
      'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    const formData = new FormData(form);

    const email = String(
      formData.get("email") || ""
    ).trim().toLowerCase();

    if (!email) {
      showToast("Please enter your email address.", "error");
      return;
    }

    if (!APP_CONFIG.API_BASE_URL) {
      showToast("Newsletter service is not connected yet.", "error");
      return;
    }

    try {
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Subscribing...";
      }

      await API.subscribeNewsletter({ email });

      showToast(
        "You have successfully subscribed!",
        "success"
      );

      form.reset();

    } catch (error) {
      console.error("Newsletter error:", error);

      showToast(
        error.message || "Unable to subscribe right now.",
        "error"
      );

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    }
  });
}


/* ============================================================
   16. BACK TO TOP
   ============================================================ */

function initializeBackToTop() {
  const button =
    getElement("#backToTop") ||
    getElement(".back-to-top");

  if (!button) return;

  window.addEventListener("scroll", () => {
    button.classList.toggle(
      "visible",
      window.scrollY > 450
    );
  }, { passive: true });

  button.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });
}


/* ============================================================
   17. FAQ
   ============================================================ */

function initializeFAQ() {
  const items = getElements(".faq details");

  items.forEach(item => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;

      items.forEach(other => {
        if (other !== item) {
          other.open = false;
        }
      });
    });
  });
}


/* ============================================================
   18. LOAD ARTWORKS FROM BACKEND
   ============================================================ */

async function loadArtworks() {
  const emptyState =
    getElement("#emptyState") ||
    getElement(".empty-state");

  try {
    const result = await API.getArtworks();

    const artworks = Array.isArray(result)
      ? result
      : result.artworks;

    if (!Array.isArray(artworks)) {
      throw new Error("Invalid artwork data received.");
    }

    state.artworks = artworks;
    renderArtworks();

  } catch (error) {
    console.error("Artwork loading error:", error);

    state.artworks = [];
    renderArtworks();

    if (emptyState) {
      emptyState.hidden = false;
      emptyState.textContent =
        "Artwork could not be loaded. Please try again later.";
    }

    showToast("Unable to connect to the artwork service.", "error");
  }
}


/* ============================================================
   19. PAGE LOADER
   ============================================================ */

function hidePageLoader() {
  const loader =
    getElement("#pageLoader") ||
    getElement(".page-loader");

  loader?.classList.add("hidden");
}


/* ============================================================
   20. INITIALIZE APPLICATION
   ============================================================ */

async function initializeApp() {
  initializeTheme();

  initializeCategoryFilters();
  initializeSearch();
  initializeSorting();

  initializeContactForm();
  initializeNewsletterForm();

  initializeBackToTop();
  initializeFAQ();

  updateWishlistCount();

  await loadArtworks();

  hidePageLoader();

  console.info(
    `${APP_CONFIG.brandName} initialized.`
  );
}


/* ============================================================
   21. START
   ============================================================ */

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeApp,
    { once: true }
  );
} else {
  initializeApp();
}
