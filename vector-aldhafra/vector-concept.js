const filterForm = document.querySelector("#experience-filters");
if (filterForm) {
  const townFilter = document.querySelector("#town-filter");
  const typeFilter = document.querySelector("#type-filter");
  const cards = [...document.querySelectorAll(".experience-card")];
  const emptyState = document.querySelector("#empty-state");
  const resultCount = document.querySelector("#filter-count");

  const applyExperienceFilters = (scroll = false) => {
    const town = townFilter.value;
    const kind = typeFilter.value;
    let visible = 0;
    for (const card of cards) {
      const matches = (town === "all" || card.dataset.town === town) &&
        (kind === "all" || card.dataset.kind === kind);
      card.hidden = !matches;
      if (matches) visible++;
    }
    emptyState.style.display = visible ? "none" : "block";
    resultCount.textContent = visible === cards.length
      ? `Showing all ${cards.length} experiences.`
      : `Showing ${visible} of ${cards.length} experiences.`;
    if (scroll) document.querySelector("#experiences").scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const experienceParams = new URLSearchParams(window.location.search);
  if (["al-mirfa", "ghayathi", "liwa"].includes(experienceParams.get("town"))) townFilter.value = experienceParams.get("town");
  if (["coast", "oasis", "desert"].includes(experienceParams.get("type"))) typeFilter.value = experienceParams.get("type");
  if (experienceParams.has("town") || experienceParams.has("type")) applyExperienceFilters();
  filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applyExperienceFilters(true);
  });
  townFilter.addEventListener("change", () => applyExperienceFilters());
  typeFilter.addEventListener("change", () => applyExperienceFilters());
  const experienceRoutes = cards.map((card) => ({ card, id: card.getAttribute("href")?.match(/\/experience\/(e[1-5])/)?.[1] }));
  for (const route of experienceRoutes) {
    if (route.id) route.card.href = `experience-details.html?experience=${route.id}`;
  }
  if (window.location.protocol !== "file:") {
    fetch("/api/health", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((health) => {
      if (health?.bookingEnabled) {
        for (const route of experienceRoutes) if (route.id) route.card.href = `/experience/${route.id}?lang=en`;
      }
    }).catch(() => {});
  }
}

let sellers = [];
let sales = [];
const saleForm = document.querySelector("#sale-form");
const saleSeller = document.querySelector("#sale-seller");
const payoutSummary = document.querySelector("#payout-summary");
const payoutEmpty = document.querySelector("#payout-empty");
const clearSales = document.querySelector("#clear-sales");

function fillSellerOptions() {
  if (!saleSeller) return;
  const current = saleSeller.value;
  saleSeller.replaceChildren();
  if (!sellers.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Create a seller profile first";
    saleSeller.append(option);
    const submit = saleForm?.querySelector("button[type='submit']");
    if (submit) submit.disabled = true;
    return;
  }
  for (const seller of sellers) {
    const option = document.createElement("option");
    option.value = seller.id;
    option.textContent = `${seller.id} · ${seller.name}`;
    saleSeller.append(option);
  }
  const submit = saleForm?.querySelector("button[type='submit']");
  if (submit) submit.disabled = false;
  if (current && sellers.some((seller) => seller.id === current)) saleSeller.value = current;
}

function money(amount) {
  return `AED ${Number(amount).toLocaleString("en-AE", { maximumFractionDigits: 2 })}`;
}

function renderLedger() {
  if (!payoutSummary) return;
  payoutSummary.replaceChildren();
  const active = sales.filter((sale) => sale && sale.sellerId && sale.item);
  if (payoutEmpty) payoutEmpty.hidden = active.length > 0;
  if (!active.length) return;

  const ids = [];
  for (const seller of sellers) {
    if (active.some((sale) => sale.sellerId === seller.id)) ids.push(seller.id);
  }
  for (const sale of active) {
    if (!ids.includes(sale.sellerId)) ids.push(sale.sellerId);
  }

  for (const id of ids) {
    const seller = sellers.find((item) => item.id === id) || { id, name: "Seller", payout: "To be agreed" };
    const rows = active.filter((sale) => sale.sellerId === id).reverse();
    const units = rows.reduce((sum, row) => sum + Number(row.qty), 0);
    const total = rows.reduce((sum, row) => sum + Number(row.qty) * Number(row.price), 0);
    const unpaidRows = rows.filter((row) => !row.paid);
    const unpaid = unpaidRows.reduce((sum, row) => sum + Number(row.qty) * Number(row.price), 0);

    const card = document.createElement("article");
    card.className = "payout-card";

    const head = document.createElement("div");
    head.className = "payout-card-head";
    const who = document.createElement("div");
    const idTag = document.createElement("span");
    idTag.className = "seller-id";
    idTag.textContent = seller.id;
    const name = document.createElement("h4");
    name.textContent = seller.name;
    const meta = document.createElement("p");
    meta.className = "payout-method";
    meta.textContent = `Payout method: ${seller.payout || "To be agreed"} · ${rows.length} ${rows.length === 1 ? "line" : "lines"} · ${units} ${units === 1 ? "unit" : "units"} sold`;
    who.append(idTag, name, meta);

    const due = document.createElement("div");
    due.className = "payout-due";
    const dueLabel = document.createElement("span");
    dueLabel.textContent = "Unpaid balance";
    const dueAmount = document.createElement("strong");
    dueAmount.textContent = money(unpaid);
    const dueNote = document.createElement("small");
    dueNote.className = "payout-total";
    dueNote.textContent = unpaidRows.length
      ? `Total sales: ${money(total)} · ${unpaidRows.length} of ${rows.length} ${rows.length === 1 ? "line" : "lines"} unpaid`
      : `Total sales: ${money(total)} · all paid`;
    due.append(dueLabel, dueAmount, dueNote);
    head.append(who, due);

    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    const table = document.createElement("table");
    table.className = "payout-table";
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    for (const label of ["Item sold", "Qty", "Price each", "Subtotal", "Payment"]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      headRow.append(th);
    }
    thead.append(headRow);
    const tbody = document.createElement("tbody");
    for (const row of rows) {
      const tr = document.createElement("tr");
      const item = document.createElement("td");
      item.textContent = row.item;
      const qty = document.createElement("td");
      qty.textContent = String(row.qty);
      const price = document.createElement("td");
      price.textContent = money(row.price);
      const subtotal = document.createElement("td");
      subtotal.textContent = money(Number(row.qty) * Number(row.price));
      const payment = document.createElement("td");
      payment.className = "payment-cell";
      const status = document.createElement("span");
      status.className = `status-badge ${row.paid ? "status-badge--paid" : "status-badge--unpaid"}`;
      status.textContent = row.paid ? "Paid" : "Unpaid";
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "pay-toggle";
      toggle.dataset.saleId = row.id;
      toggle.textContent = row.paid ? "Mark unpaid" : "Mark paid";
      toggle.setAttribute("aria-label", `Sale of ${row.item}: mark as ${row.paid ? "unpaid" : "paid"}`);
      toggle.addEventListener("click", () => {
        row.paid = !row.paid;
        renderLedger();
        const next = [...payoutSummary.querySelectorAll(".pay-toggle")].find((button) => button.dataset.saleId === row.id);
        if (next) next.focus();
      });
      payment.append(status, toggle);
      tr.append(item, qty, price, subtotal, payment);
      tbody.append(tr);
    }
    table.append(thead, tbody);
    wrap.append(table);
    card.append(head, wrap);
    payoutSummary.append(card);
  }
}

if (saleForm) {
  saleForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(saleForm);
    const sellerId = String(data.get("seller") || "");
    const item = String(data.get("item") || "").trim().slice(0, 60);
    const qty = Math.max(1, Math.floor(Number(data.get("qty")) || 1));
    const price = Math.max(0, Number(data.get("price")) || 0);
    if (!sellerId || !item) return;
    sales.push({ id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, sellerId, item, qty, price, paid: false, at: Date.now() });
    renderLedger();
    saleForm.reset();
    saleSeller.value = sellerId;
  });
}

if (clearSales) {
  clearSales.addEventListener("click", () => {
    sales = [];
    renderLedger();
  });
}

fillSellerOptions();
renderLedger();
const directoryForm = document.querySelector("#local-goods-search");
const directoryQuery = document.querySelector("#local-goods-query");
const directoryRegion = document.querySelector("#local-goods-region");
const directoryCategory = document.querySelector("#local-goods-category");
const directoryResults = document.querySelector("#seller-directory-results");
const directoryCount = document.querySelector("#seller-directory-count");
const topSellerList = document.querySelector("#top-sellers-list");
const topSellerCount = document.querySelector("#top-seller-count");
let directoryProfiles = [];

function renderTopSellers(profiles) {
  if (!topSellerList || !topSellerCount) return;
  topSellerList.replaceChildren();
  const latest = [...profiles]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 5);
  topSellerCount.textContent = `${latest.length} ${latest.length === 1 ? "seller" : "sellers"}`;
  if (!latest.length) {
    const empty = document.createElement("li");
    empty.className = "top-sellers-empty";
    empty.textContent = "Seller profiles will appear here.";
    topSellerList.append(empty);
    return;
  }
  for (const profile of latest) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `/p/${encodeURIComponent(profile.id)}`;
    link.textContent = profile.name;
    const details = document.createElement("span");
    details.textContent = `${profile.town} · ${profile.offerings}`;
    item.append(link, details);
    topSellerList.append(item);
  }
}

function renderSellerDirectory() {
  if (!directoryResults || !directoryCount) return;
  const query = directoryQuery?.value.trim().toLocaleLowerCase() || "";
  const region = directoryRegion?.value || "";
  const category = directoryCategory?.value || "";
  const categories = category === "food" ? ["food", "produce"] : category ? [category] : [];
  const matches = directoryProfiles.filter((profile) => {
    const searchable = [profile.name, profile.category, profile.town, profile.offerings, profile.description]
      .join(" ").toLocaleLowerCase();
    return (!query || searchable.includes(query)) && (!region || profile.town === region) &&
      (!categories.length || categories.includes(profile.category));
  });
  directoryCount.textContent = `${matches.length} ${matches.length === 1 ? "seller" : "sellers"} found`;
  directoryResults.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "seller-directory-empty";
    empty.textContent = directoryProfiles.length
      ? "No sellers match those filters. Try another search or region."
      : "No seller profiles are listed yet.";
    directoryResults.append(empty);
    return;
  }

  const regionNames = new Map([
    ["Al Mirfa", "Al Mirfa · Coast"],
    ["Ghayathi", "Ghayathi · Inland"],
    ["Liwa", "Liwa · Oasis & desert"],
    ["Elsewhere in Al Dhafra", "Other Al Dhafra locations"],
  ]);
  const categoryNames = new Map([
    ["produce", "Produce"], ["food", "Food & pantry"],
    ["craft", "Craft & design"], ["experience", "Local experience"],
  ]);
  for (const [town, label] of regionNames) {
    const regionProfiles = matches.filter((profile) => profile.town === town);
    if (!regionProfiles.length) continue;
    const section = document.createElement("section");
    section.className = "seller-region";
    const heading = document.createElement("h4");
    heading.textContent = label;
    const grid = document.createElement("div");
    grid.className = "seller-directory-grid";
    for (const profile of regionProfiles) {
      const card = document.createElement("article");
      card.className = "seller-directory-card";
      const category = document.createElement("p");
      category.className = "kicker";
      category.textContent = `${categoryNames.get(profile.category) || profile.category} · ${profile.town}`;
      const name = document.createElement("h5");
      const profileLink = document.createElement("a");
      profileLink.href = `/p/${encodeURIComponent(profile.id)}`;
      profileLink.textContent = profile.name;
      name.append(profileLink);
      const offerings = document.createElement("p");
      offerings.className = "seller-offerings";
      offerings.textContent = `Offers: ${profile.offerings}`;
      const sellerId = document.createElement("p");
      sellerId.textContent = `Seller ID: ${profile.id}`;
      const description = document.createElement("p");
      description.textContent = profile.description;
      const details = document.createElement("a");
      details.className = "text-link";
      details.href = profileLink.href;
      details.textContent = "View seller profile →";
      card.append(category, name, offerings, sellerId, description, details);
      grid.append(card);
    }
    section.append(heading, grid);
    directoryResults.append(section);
  }
}

directoryForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of [["query", directoryQuery?.value.trim() || ""], ["region", directoryRegion?.value || ""], ["category", directoryCategory?.value || ""]]) {
    if (value) params.set(key, value); else params.delete(key);
  }
  const queryString = params.toString();
  history.replaceState(null, "", `${window.location.pathname}${queryString ? `?${queryString}` : ""}#local-goods-search-section`);
  renderSellerDirectory();
});
directoryQuery?.addEventListener("input", renderSellerDirectory);
directoryRegion?.addEventListener("change", renderSellerDirectory);
directoryCategory?.addEventListener("change", renderSellerDirectory);

if (directoryForm) {
  const params = new URLSearchParams(window.location.search);
  if (directoryQuery) directoryQuery.value = params.get("query") || params.get("q") || "";
  if (directoryRegion) directoryRegion.value = params.get("region") || params.get("town") || "";
  if (directoryCategory && ["food", "craft", "produce"].includes(params.get("category"))) {
    directoryCategory.value = params.get("category");
  }
}

fetch("/api/sellers")
  .then((response) => response.ok ? response.json() : [])
  .then((profiles) => {
    if (!Array.isArray(profiles)) return;
    directoryProfiles = profiles;
    renderTopSellers(profiles);
    sellers = profiles.map((profile) => ({
      id: String(profile.id),
      name: String(profile.name),
      place: String(profile.town),
      payout: "To be agreed",
    }));
    fillSellerOptions();
    renderSellerDirectory();
  })
  .catch(() => {
    if (directoryCount) directoryCount.textContent = "Seller results are unavailable right now.";
    if (topSellerCount) topSellerCount.textContent = "";
    if (topSellerList) {
      topSellerList.replaceChildren();
      const unavailable = document.createElement("li");
      unavailable.className = "top-sellers-empty";
      unavailable.textContent = "Seller names are unavailable right now.";
      topSellerList.append(unavailable);
    }
  });

const mapHotspots = [...document.querySelectorAll(".map-hotspot")];
const highlightMapPlace = (button, active) => {
  const place = document.getElementById(`place-${button.dataset.region}`);
  place?.classList.toggle("is-map-highlighted", active);
};
mapHotspots.forEach((button) => {
  button.addEventListener("pointerenter", () => highlightMapPlace(button, true));
  button.addEventListener("pointerleave", () => highlightMapPlace(button, button.classList.contains("is-open")));
  button.addEventListener("focus", () => highlightMapPlace(button, true));
  button.addEventListener("blur", () => highlightMapPlace(button, button.classList.contains("is-open")));
});
if (mapHotspots.length && window.matchMedia("(hover: none)").matches) {
  mapHotspots.forEach((button) => {
    button.addEventListener("click", () => {
      const opening = !button.classList.contains("is-open");
      mapHotspots.forEach((other) => {
        other.classList.toggle("is-open", opening && other === button);
        other.setAttribute("aria-expanded", String(opening && other === button));
        highlightMapPlace(other, opening && other === button);
      });
    });
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest(".map-hotspot")) return;
    mapHotspots.forEach((button) => {
      button.classList.remove("is-open");
      button.setAttribute("aria-expanded", "false");
      highlightMapPlace(button, false);
    });
  });
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion && "IntersectionObserver" in window) {
  const revealTargets = document.querySelectorAll(
    ".intro > div, .guide-heading, .place-card, .section-head, .experience-card, " +
    ".approach-image, .approach-copy, .consumer-card, .seller-panel-copy, .seller-point, " +
    ".seller-step, .seller-form-wrap, .idea-card, .impact-card, .impact-note, .check-item"
  );
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

  revealTargets.forEach((element, index) => {
    element.classList.add("motion-reveal");
    element.style.setProperty("--reveal-delay", `${(index % 3) * 70}ms`);
    revealObserver.observe(element);
  });
}

// Pick the best layout from the display shape: wide view for unfolded foldables and very wide screens.
const foldSegments = window.matchMedia("(horizontal-viewport-segments: 2), (vertical-viewport-segments: 2)");
const applyBestView = () => {
  const width = window.innerWidth;
  const height = Math.max(window.innerHeight, 1);
  const ratio = width / height;
  const isDualScreen = foldSegments.matches;
  const isWideDisplay = width >= 900 && (ratio >= 1.9 || (width >= 1440 && ratio >= 1.7));
  document.body.classList.toggle("foldable-wide", isDualScreen || isWideDisplay);
};
applyBestView();
window.addEventListener("resize", applyBestView, { passive: true });
window.addEventListener("orientationchange", applyBestView, { passive: true });
foldSegments.addEventListener?.("change", applyBestView);

// Heritage cursor for mouse and trackpad: a turning Sadu-style compass ring with a trailing diamond dot
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
if (finePointer.matches) {
  const cursor = document.createElement("div");
  cursor.className = "heritage-cursor";
  cursor.id = "heritage-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = `
    <div class="heritage-cursor__pulse"></div>
    <div class="heritage-cursor__ring">
      <svg class="heritage-cursor__wheel" viewBox="0 0 48 48" focusable="false" aria-hidden="true">
        <circle cx="24" cy="24" r="19.2" fill="rgba(23,30,24,.1)" stroke="#fffdf8" stroke-width="1.5"/>
        <circle cx="24" cy="24" r="14.8" fill="none" stroke="#a64e32" stroke-width="1.5" stroke-dasharray="2.2 3.4" stroke-linecap="round"/>
        <g fill="#a64e32" stroke="#fffdf8" stroke-width=".9" stroke-linejoin="round">
          <path d="M24 1.5 26.4 6 24 10.5 21.6 6Z"/>
          <path d="M24 37.5 26.4 42 24 46.5 21.6 42Z"/>
          <path d="M1.5 24 6 21.6 10.5 24 6 26.4Z"/>
          <path d="M37.5 24 42 21.6 46.5 24 42 26.4Z"/>
        </g>
        <circle cx="24" cy="24" r="5.5" fill="none" stroke="#edc28d" stroke-width="1.2"/>
      </svg>
    </div>
    <div class="heritage-cursor__dot"></div>
  `;
  document.body.append(cursor);

  const interactiveSelector = "a, button, summary, [role='button'], .map-hotspot, .goods-card, .seller-point, .place-card, .experience-card, .consumer-card--photo, .seller-home-point, .photo-hover";
  const textSelector = "input, textarea, select, [contenteditable='true']";
  let pointerX = -100;
  let pointerY = -100;
  let dotX = -100;
  let dotY = -100;
  let started = false;
  let inWindow = true;
  let lastFrame = 0;

  const paintCursor = (now = performance.now()) => {
    const dt = lastFrame ? Math.min(Math.max(now - lastFrame, 1), 50) : 8.33;
    lastFrame = now;
    // The ring stays on the pointer. The diamond dot keeps a very short trail.
    const dotK = 1 - Math.exp(-dt / 8);
    dotX += (pointerX - dotX) * dotK;
    dotY += (pointerY - dotY) * dotK;
    cursor.style.transform = `translate3d(${pointerX.toFixed(2)}px, ${pointerY.toFixed(2)}px, 0)`;
    cursor.style.setProperty("--dot-x", `${(dotX - pointerX).toFixed(2)}px`);
    cursor.style.setProperty("--dot-y", `${(dotY - pointerY).toFixed(2)}px`);
  };

  const placeImmediately = () => {
    dotX = pointerX;
    dotY = pointerY;
    cursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
    cursor.style.setProperty("--dot-x", "0px");
    cursor.style.setProperty("--dot-y", "0px");
  };

  // Recheck the real element under the pointer every frame, so scrolling, layout changes
  // or a missed event cannot leave the hover, text-field or visibility state out of date.
  const refreshCursorState = () => {
    const docEl = document.documentElement;
    const maxX = docEl.clientWidth || window.innerWidth;
    const maxY = docEl.clientHeight || window.innerHeight;
    const inPage = started && inWindow && pointerX >= 0 && pointerY >= 0 && pointerX < maxX && pointerY < maxY;
    docEl.classList.toggle("has-heritage-cursor", inPage);
    cursor.classList.toggle("is-visible", inPage);
    if (!inPage) {
      cursor.classList.remove("is-hover", "is-hidden");
      return;
    }
    const target = document.elementFromPoint(pointerX, pointerY);
    const isText = Boolean(target && target.closest && target.closest(textSelector));
    const isInteractive = Boolean(target && target.closest && target.closest(interactiveSelector));
    cursor.classList.toggle("is-hidden", isText);
    cursor.classList.toggle("is-hover", !isText && isInteractive);
  };

  const handlePointerMove = (event) => {
    if (event.pointerType === "touch") return;
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    inWindow = true;
    if (!started) {
      started = true;
      dotX = pointerX;
      dotY = pointerY;
    }
    // Recover if the pointer was released outside the window.
    if (event.buttons === 0) cursor.classList.remove("is-down");
    if (reduceMotion) {
      placeImmediately();
    } else {
      paintCursor();
    }
    refreshCursorState();
  };

  window.addEventListener("pointermove", handlePointerMove, { passive: true, capture: true });
  document.documentElement.addEventListener("pointerenter", handlePointerMove, { passive: true });
  if (!("PointerEvent" in window)) {
    window.addEventListener("mousemove", handlePointerMove, { passive: true, capture: true });
  }

  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") return;
    handlePointerMove(event);
    if (!started) return;
    cursor.classList.add("is-down");
    cursor.classList.remove("is-pulse");
    void cursor.offsetWidth;
    cursor.classList.add("is-pulse");
  }, { passive: true, capture: true });

  const releasePointer = (event) => {
    if (event && event.pointerType === "touch") return;
    cursor.classList.remove("is-down");
  };
  window.addEventListener("pointerup", releasePointer, { passive: true, capture: true });
  window.addEventListener("pointercancel", releasePointer, { passive: true, capture: true });

  const hideCursor = () => {
    inWindow = false;
    cursor.classList.remove("is-down", "is-pulse", "is-hover", "is-hidden");
    refreshCursorState();
  };
  document.documentElement.addEventListener("mouseleave", hideCursor);
  window.addEventListener("mouseout", (event) => {
    if (!event.relatedTarget) hideCursor();
  });
  window.addEventListener("blur", hideCursor);
  window.addEventListener("focus", () => {
    lastFrame = 0;
    if (started && inWindow) {
      if (reduceMotion) placeImmediately(); else paintCursor();
      refreshCursorState();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cursor.classList.remove("is-down");
      return;
    }
    lastFrame = 0;
    if (started) {
      if (reduceMotion) placeImmediately(); else paintCursor();
      refreshCursorState();
    }
  });

  if (!reduceMotion) {
    const renderCursor = (now) => {
      // requestAnimationFrame follows the screen refresh rate (60Hz, 90Hz, 120Hz and above).
      paintCursor(now);
      refreshCursorState();
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);
  } else {
    const watchCursor = (now) => {
      refreshCursorState();
      requestAnimationFrame(watchCursor);
    };
    requestAnimationFrame(watchCursor);
  }

  finePointer.addEventListener?.("change", (event) => {
    if (!event.matches) {
      document.documentElement.classList.remove("has-heritage-cursor");
      cursor.remove();
    }
  });
}

// "..." section menu closes on outside click, Escape and link click
const navMore = document.querySelector(".nav-more");
if (navMore) {
  const navSummary = navMore.querySelector("summary");
  document.addEventListener("click", (event) => {
    if (navMore.open && !navMore.contains(event.target)) navMore.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navMore.open) {
      navMore.open = false;
      navSummary?.focus();
    }
  });
  for (const link of navMore.querySelectorAll(".more-menu a")) {
    link.addEventListener("click", () => { navMore.open = false; });
  }
}
