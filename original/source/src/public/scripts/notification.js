function getApiBase() {
  return window.location.hostname === "localhost"
    ? "http://localhost:3000"
    : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";
}

async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(`${getApiBase()}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${data.error || "Request failed"}: ${data.message || ""}`.trim());
  return data;
}

function toast(message, type = "success") {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.className = `toast ${type === "error" ? "error" : ""}`.trim();
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}

function ensureCenterUI() {
  // badge
  const bell = document.getElementById("notifBell");
  if (bell && !document.getElementById("notifBadge")) {
    const badge = document.createElement("span");
    badge.id = "notifBadge";
    badge.className = "notif-badge";
    badge.style.cssText =
      "position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;display:none;align-items:center;justify-content:center;";
    bell.style.position = "relative";
    bell.appendChild(badge);
  }

  // center modal (injected if missing)
  if (!document.getElementById("notifCenterModal")) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <div id="notifCenterModal" class="modal notif-center">
        <div class="modal-content">
          <div class="notif-center-head">
            <h2 class="notif-center-title">🔔 Notifications</h2>
            <button id="notifCenterClose" class="modal-x" aria-label="Close">×</button>
          </div>

          <div class="notif-center-actions">
            <button id="notifOpenSettings" class="btn ghost">⚙️ Settings</button>
            <button id="notifMarkAllRead" class="btn primary">✅ Mark all as read</button>
            <button id="notifClearAll" class="btn danger-outline">🧹 Clear all</button>
          </div>

          <div id="notifList" class="notif-list"></div>

          <div style="margin-top:14px; display:flex; justify-content:flex-end; gap:10px;">
            <button id="notifCenterCloseBottom" class="btn ghost">Close</button>
          </div>
        </div>
      </div>
      `
    );
  }

  // PATCH: if modal exists but button missing (covers pages with custom markup)
  const actions = document.querySelector("#notifCenterModal .notif-center-actions");
  if (actions && !document.getElementById("notifClearAll")) {
    const btn = document.createElement("button");
    btn.id = "notifClearAll";
    btn.className = "btn danger-outline";
    btn.type = "button";
    btn.textContent = "🧹 Clear all";
    actions.appendChild(btn);
  }
}

async function refreshUnreadBadge() {
  ensureCenterUI();
  const badge = document.getElementById("notifBadge");
  if (!badge) return;

  try {
    const { count } = await apiFetch("/notification/unread-count");
    if (count > 0) {
      badge.textContent = String(count);
      badge.style.display = "flex";
    } else {
      badge.style.display = "none";
    }
  } catch {
    // ignore
  }
}

function openCenter() {
  document.getElementById("notifCenterModal")?.classList.add("show");
}

function closeCenter() {
  document.getElementById("notifCenterModal")?.classList.remove("show");
}

async function renderCenterList() {
  const list = document.getElementById("notifList");
  if (!list) return;

  list.innerHTML = `<div style="opacity:.7;">Loading...</div>`;

  const notifs = await apiFetch("/notification?take=50");

  if (!notifs.length) {
    list.innerHTML = `<div style="opacity:.7;">No notifications yet.</div>`;
    return;
  }

  list.innerHTML = "";
  notifs.forEach((n) => {
    const isUnread = !n.readAt;

    const card = document.createElement("div");
    card.className = `notif-item ${isUnread ? "unread" : ""}`;

    const time = new Date(n.createdAt).toLocaleString([], {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    card.innerHTML = `
      <div class="notif-top">
        <div class="notif-title">${n.title || "Notification"}</div>
        <div class="notif-time">${time}</div>
      </div>

      <div class="notif-body">${n.body || ""}</div>

      <div class="notif-bottom">
        <div class="notif-meta">
          <span class="notif-pill">${n.channel || "IN_APP"}</span>
          ${
            isUnread
              ? `<span style="font-size:12px;opacity:.75;font-weight:800;">Unread</span>`
              : `<span style="font-size:12px;opacity:.6;">Read</span>`
          }
        </div>

        <div class="notif-actions">
          ${isUnread ? `<button class="btn ghost sm" data-read="${n.id}">Mark read</button>` : ""}
          <button class="btn danger-outline sm" data-del="${n.id}">Delete</button>
        </div>
      </div>
    `;

    list.appendChild(card);
  });

  list.querySelectorAll("[data-read]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-read");
      await apiFetch(`/notification/${id}/read`, { method: "PUT" });
      await refreshUnreadBadge();
      await renderCenterList();
    });
  });

  list.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-del");
      await apiFetch(`/notification/${id}`, { method: "DELETE" });
      await refreshUnreadBadge();
      await renderCenterList();
    });
  });
}

async function loadSettingsIntoModal() {
  // Email is OPTIONAL now (because some pages removed it)
  const emailEl = document.getElementById("notifEmail"); // may be null
  const browserEl = document.getElementById("notifBrowser");
  const enableBudgetEl = document.getElementById("notifEnableBudget");
  const thresholdEl = document.getElementById("notifThreshold");
  const thresholdValEl = document.getElementById("notifThresholdVal");
  const chipsWrap = document.getElementById("notifChipsWrap");

  // Only require the elements that exist on your budget modal
  if (!browserEl || !enableBudgetEl || !thresholdEl || !thresholdValEl) {
    console.warn("[notification.js] Settings modal missing required elements.");
    return;
  }

  let settings = {};
  try {
    settings = await apiFetch("/api/notification-settings/settings");
  } catch (e) {
    toast("Failed to load notification settings", "error");
    return;
  }

  // set values (guard email)
  if (emailEl) emailEl.checked = !!settings.emailEnabled;

  browserEl.checked = !!settings.browserEnabled;
  enableBudgetEl.checked = !!settings.enabled;

  const pct = Number(settings.thresholdPct ?? 80);
  thresholdEl.value = String(pct);
  thresholdValEl.textContent = String(pct);

  // radio mode
  const modeFromServer =
    String(settings.filterMode || "ALL").toUpperCase() === "SELECTED" ? "selected" : "all";

  const radios = [...document.querySelectorAll('input[name="notifFilterMode"]')];
  if (radios.length) {
    radios.forEach((r) => (r.checked = r.value === modeFromServer));
  }

  // categories for chips
  let categories = [];
  try {
    categories = await apiFetch("/category/");
  } catch {
    categories = [];
  }

  const selectedIds = Array.isArray(settings.selectedCategoryIds)
    ? settings.selectedCategoryIds.map(Number)
    : [];

  function renderChips() {
    if (!chipsWrap) return;
    chipsWrap.innerHTML = "";

    categories.forEach((c) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (selectedIds.includes(Number(c.id)) ? " selected" : "");
      chip.textContent = c.name;

      chip.onclick = () => {
        const id = Number(c.id);
        const idx = selectedIds.indexOf(id);
        if (idx >= 0) selectedIds.splice(idx, 1);
        else selectedIds.push(id);
        chip.classList.toggle("selected");
      };

      chipsWrap.appendChild(chip);
    });
  }

  function syncChipsVisibility() {
    if (!chipsWrap) return;
    const mode = document.querySelector('input[name="notifFilterMode"]:checked')?.value || "all";
    chipsWrap.style.display = mode === "selected" ? "grid" : "none";
  }

  renderChips();
  syncChipsVisibility();

  // bind radio change ONCE
  if (radios.length && !document.body.dataset.notifRadioBound) {
    document.body.dataset.notifRadioBound = "1";
    radios.forEach((r) => r.addEventListener("change", syncChipsVisibility));
  }

  // bind slider update ONCE (this was your "percentage not changing" bug)
  if (!thresholdEl.dataset.bound) {
    thresholdEl.dataset.bound = "1";
    thresholdEl.addEventListener("input", () => {
      thresholdValEl.textContent = thresholdEl.value; // you already have % outside in HTML
    });
  }

  // save handler (already guarded)
  const saveBtn = document.getElementById("notifSave");
  if (saveBtn && !saveBtn.dataset.bound) {
    saveBtn.dataset.bound = "1";

    saveBtn.addEventListener("click", async () => {
      const mode = document.querySelector('input[name="notifFilterMode"]:checked')?.value || "all";

      const payload = {
        emailEnabled: emailEl ? !!emailEl.checked : false,
        browserEnabled: !!browserEl.checked,
        enabled: !!enableBudgetEl.checked,
        thresholdPct: Number(thresholdEl.value),
        filterMode: mode === "selected" ? "SELECTED" : "ALL",
        selectedCategoryIds: mode === "selected" ? selectedIds : [],
      };

      try {
        await apiFetch("/api/notification-settings/settings", {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        // Ask permission if turning on browser notifs
        if (payload.browserEnabled && "Notification" in window && Notification.permission === "default") {
          await Notification.requestPermission();
        }

        document.getElementById("notifModal")?.classList.remove("show");
        toast("Notification settings saved ✅");
        await refreshUnreadBadge();
      } catch (e) {
        console.error("Save settings failed:", e);
        toast(e.message || "Failed to save settings", "error");
      }
    });
  }
}

async function evaluateBudgetNotifications() {
  const result = await apiFetch("/notification/evaluate", { method: "POST" });

  // check if browser delivery is enabled
  let settings = null;
  try {
    settings = await apiFetch("/api/notification-settings/settings");
  } catch {}

  const canBrowser =
    settings?.browserEnabled &&
    "Notification" in window &&
    Notification.permission === "granted";

  if (canBrowser) {
    (result.created || []).forEach((n) => {
      new Notification(n.title || "Budget Alert", { body: n.body || "" });
    });
  }

  await refreshUnreadBadge();
}

async function clearAllNotifications() {
  // Keep deleting in batches until empty (works even without a dedicated backend delete-all endpoint)
  while (true) {
    const notifs = await apiFetch("/notification?take=50");
    if (!Array.isArray(notifs) || notifs.length === 0) break;

    for (const n of notifs) {
      try {
        await apiFetch(`/notification/${n.id}`, { method: "DELETE" });
      } catch {
        // ignore individual delete failures
      }
    }
  }
}

window.initNotificationsUI = async function initNotificationsUI() {
  ensureCenterUI();

  // bell opens center
  const bell = document.getElementById("notifBell");
  if (bell && !bell.dataset.bound) {
    bell.dataset.bound = "1";
    bell.addEventListener("click", async () => {
      openCenter();
      await renderCenterList();
      await refreshUnreadBadge();
    });
  }

  // center modal controls
  const modal = document.getElementById("notifCenterModal");
  const closeBtn = document.getElementById("notifCenterClose");
  const closeBottom = document.getElementById("notifCenterCloseBottom");

  if (closeBtn && !closeBtn.dataset.bound) {
    closeBtn.dataset.bound = "1";
    closeBtn.addEventListener("click", closeCenter);
  }
  if (closeBottom && !closeBottom.dataset.bound) {
    closeBottom.dataset.bound = "1";
    closeBottom.addEventListener("click", closeCenter);
  }

  if (modal && !modal.dataset.bound) {
    modal.dataset.bound = "1";
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeCenter();
    });
  }

  if (!document.body.dataset.notifEscBound) {
    document.body.dataset.notifEscBound = "1";
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal?.classList.contains("show")) closeCenter();
    });
  }

  // mark all read
  const markAllBtn = document.getElementById("notifMarkAllRead");
  if (markAllBtn && !markAllBtn.dataset.bound) {
    markAllBtn.dataset.bound = "1";
    markAllBtn.addEventListener("click", async () => {
      await apiFetch("/notification/read-all", { method: "PUT" });
      await refreshUnreadBadge();
      await renderCenterList();
    });
  }

  // ✅ CLEAR ALL (delete all)
  const clearAllBtn = document.getElementById("notifClearAll");
  if (clearAllBtn && !clearAllBtn.dataset.bound) {
    clearAllBtn.dataset.bound = "1";
    clearAllBtn.addEventListener("click", async () => {
      clearAllBtn.disabled = true;
      try {
        await clearAllNotifications();
        toast("Cleared all notifications 🧹");
        await refreshUnreadBadge();
        await renderCenterList();
      } catch (e) {
        toast(e.message || "Failed to clear notifications", "error");
      } finally {
        clearAllBtn.disabled = false;
      }
    });
  }

  // open settings
  const openSettingsBtn = document.getElementById("notifOpenSettings");
  if (openSettingsBtn && !openSettingsBtn.dataset.bound) {
    openSettingsBtn.dataset.bound = "1";
    openSettingsBtn.addEventListener("click", async () => {
      closeCenter();
      document.getElementById("notifModal")?.classList.add("show");
      await loadSettingsIntoModal();
    });
  }

  // settings modal close buttons
  const closeSettingsBtn = document.getElementById("notifClose");
  if (closeSettingsBtn && !closeSettingsBtn.dataset.bound) {
    closeSettingsBtn.dataset.bound = "1";
    closeSettingsBtn.addEventListener("click", () => {
      document.getElementById("notifModal")?.classList.remove("show");
    });
  }

  const cancelSettingsBtn = document.getElementById("notifCancel");
  if (cancelSettingsBtn && !cancelSettingsBtn.dataset.bound) {
    cancelSettingsBtn.dataset.bound = "1";
    cancelSettingsBtn.addEventListener("click", () => {
      document.getElementById("notifModal")?.classList.remove("show");
    });
  }

  await refreshUnreadBadge();
};

window.runBudgetNotifications = async function runBudgetNotificationsWrapper() {
  try {
    await evaluateBudgetNotifications();
  } catch (e) {
    console.warn("runBudgetNotifications failed:", e.message);
  }
};

// Auto-init on page load
document.addEventListener("DOMContentLoaded", async () => {
  if (localStorage.getItem("token")) {
    try {
      await window.initNotificationsUI();
    } catch {}
  }
});