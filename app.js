(function () {
  "use strict";

  const NOTIF_KEY = "transcheck_notifications_v1";
  const PREFS_KEY = "transcheck_notif_prefs_v1";

  const DEFAULT_PREFS = {
    checklist: true,
    updates: true,
    deadlines: true,
    email: true,
    popups: true,
    frequency: "instant"
  };

  const DEFAULT_NOTIFICATIONS = [
    {
      id: "n-1",
      type: "checklist",
      categoryLabel: "Checklist Reminder",
      pillClass: "pill-amber",
      title: "3 required documents are still incomplete",
      message: "Please complete passport spelling verification, Apostille check, and final upload confirmation before submitting.",
      time: "10 mins ago",
      read: false
    },
    {
      id: "n-2",
      type: "update",
      categoryLabel: "Preparation Update",
      pillClass: "pill-blue",
      title: "Scan quality tip: Use 300 DPI colour PDFs",
      message: "High-resolution colour scans make faded stamps and embossed seals easier for certified translators to verify.",
      time: "1 hour ago",
      read: false
    },
    {
      id: "n-3",
      type: "deadline",
      categoryLabel: "Deadline Alert",
      pillClass: "pill-danger",
      title: "Draft review approval due in 2 days",
      message: "Once you approve the translated draft, your Certificate of Translation Accuracy will be signed and issued.",
      time: "3 hours ago",
      read: false
    },
    {
      id: "n-4",
      type: "update",
      categoryLabel: "Preparation Update",
      pillClass: "pill-teal",
      title: "Remember to include reverse-side pages",
      message: "Birth certificates, degrees, and notarised copies often carry endorsements or grading scales on the back.",
      time: "Yesterday",
      read: true
    },
    {
      id: "n-5",
      type: "checklist",
      categoryLabel: "Checklist Reminder",
      pillClass: "pill-amber",
      title: "Destination authority rules confirmed",
      message: "Double-check whether your destination office asks for Certified, Notarised, or Sworn translation before final checkout.",
      time: "2 days ago",
      read: true
    }
  ];

  let state = {
    notifications: loadJson(NOTIF_KEY, () => DEFAULT_NOTIFICATIONS.map((n) => ({ ...n }))),
    prefs: { ...DEFAULT_PREFS, ...loadJson(PREFS_KEY, () => ({})) },
    filter: "all"
  };

  const els = {
    headerUnread: document.getElementById("headerUnread"),
    statUnread: document.getElementById("statUnread"),
    statChecklist: document.getElementById("statChecklist"),
    statUpdates: document.getElementById("statUpdates"),
    countAll: document.getElementById("countAll"),
    countUnread: document.getElementById("countUnread"),
    countChecklist: document.getElementById("countChecklist"),
    countUpdate: document.getElementById("countUpdate"),
    notifList: document.getElementById("notifList"),
    markAllBtn: document.getElementById("markAllBtn"),
    testAlertBtn: document.getElementById("testAlertBtn"),
    restoreBtn: document.getElementById("restoreBtn"),
    prefsForm: document.getElementById("prefsForm"),
    prefChecklist: document.getElementById("prefChecklist"),
    prefUpdates: document.getElementById("prefUpdates"),
    prefDeadlines: document.getElementById("prefDeadlines"),
    prefEmail: document.getElementById("prefEmail"),
    prefPopups: document.getElementById("prefPopups"),
    prefFrequency: document.getElementById("prefFrequency"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback();
    } catch {
      return fallback();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(state.notifications));
      localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs));
    } catch {
      // Ignore storage quota errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg, force) {
    if (!force && !state.prefs.popups) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3000);
  }

  function isTypeEnabled(type) {
    if (type === "checklist") return state.prefs.checklist;
    if (type === "update") return state.prefs.updates;
    if (type === "deadline") return state.prefs.deadlines;
    return true;
  }

  function getEnabledNotifications() {
    return state.notifications.filter((n) => isTypeEnabled(n.type));
  }

  function syncPrefsForm() {
    els.prefChecklist.checked = state.prefs.checklist;
    els.prefUpdates.checked = state.prefs.updates;
    els.prefDeadlines.checked = state.prefs.deadlines;
    els.prefEmail.checked = state.prefs.email;
    els.prefPopups.checked = state.prefs.popups;
    els.prefFrequency.value = state.prefs.frequency;
  }

  function renderStats() {
    const active = getEnabledNotifications();
    const unread = active.filter((n) => !n.read).length;
    const checklistCount = active.filter((n) => n.type === "checklist").length;
    const updateCount = active.filter((n) => n.type === "update").length;

    els.headerUnread.textContent = `${unread} unread`;
    els.statUnread.textContent = String(unread);
    els.statChecklist.textContent = String(checklistCount);
    els.statUpdates.textContent = String(updateCount);

    els.countAll.textContent = String(active.length);
    els.countUnread.textContent = String(unread);
    els.countChecklist.textContent = String(checklistCount);
    els.countUpdate.textContent = String(updateCount);

    els.markAllBtn.disabled = unread === 0;
  }

  function renderList() {
    const active = getEnabledNotifications();
    const visible = active.filter((n) => {
      if (state.filter === "unread") return !n.read;
      if (state.filter === "checklist") return n.type === "checklist";
      if (state.filter === "update") return n.type === "update";
      return true;
    });

    if (!visible.length) {
      els.notifList.innerHTML = `
        <div class="empty-state">
          No notifications match this filter. Check your preferences on the right or click <strong>Restore Sample Alerts</strong>.
        </div>`;
      return;
    }

    els.notifList.innerHTML = visible
      .map(
        (n) => `
      <article class="notif-card type-${escapeHtml(n.type)} ${n.read ? "read" : "unread"}">
        <div class="notif-top">
          <div class="notif-badges">
            <span class="pill ${escapeHtml(n.pillClass)}">${escapeHtml(n.categoryLabel)}</span>
            ${n.read ? `<span class="pill pill-emerald">Read</span>` : `<span class="pill pill-blue">New</span>`}
          </div>
          <span class="notif-time">${escapeHtml(n.time)}</span>
        </div>
        <h3>${escapeHtml(n.title)}</h3>
        <p>${escapeHtml(n.message)}</p>
        <div class="notif-actions">
          <button type="button" class="btn-link" data-toggle-read="${escapeHtml(n.id)}">
            ${n.read ? "Mark as Unread" : "Mark as Read"}
          </button>
          <button type="button" class="btn-link btn-dismiss" data-dismiss-id="${escapeHtml(n.id)}">
            Dismiss
          </button>
        </div>
      </article>`
      )
      .join("");
  }

  function renderAll() {
    document.querySelectorAll(".filter-tab").forEach((btn) => {
      const active = btn.dataset.filter === state.filter;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderStats();
    renderList();
  }

  function bindEvents() {
    document.querySelectorAll(".filter-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.dataset.filter;
        renderAll();
      });
    });

    els.notifList.addEventListener("click", (e) => {
      const toggleBtn = e.target.closest("[data-toggle-read]");
      if (toggleBtn) {
        const item = state.notifications.find((n) => n.id === toggleBtn.dataset.toggleRead);
        if (!item) return;
        item.read = !item.read;
        saveState();
        renderAll();
        return;
      }

      const dismissBtn = e.target.closest("[data-dismiss-id]");
      if (dismissBtn) {
        state.notifications = state.notifications.filter((n) => n.id !== dismissBtn.dataset.dismissId);
        saveState();
        renderAll();
        showToast("Notification dismissed.");
      }
    });

    els.markAllBtn.addEventListener("click", () => {
      state.notifications.forEach((n) => {
        if (isTypeEnabled(n.type)) n.read = true;
      });
      saveState();
      renderAll();
      showToast("All visible notifications marked as read.");
    });

    els.testAlertBtn.addEventListener("click", () => {
      const id = `n-test-${Date.now()}`;
      state.notifications.unshift({
        id,
        type: "checklist",
        categoryLabel: "Checklist Reminder",
        pillClass: "pill-amber",
        title: "Reminder: Finish remaining checklist items",
        message: "You still have pending document checks. Complete them to avoid delays during certified translation.",
        time: "Just now",
        read: false
      });
      if (!state.prefs.checklist) {
        state.prefs.checklist = true;
        syncPrefsForm();
      }
      state.filter = "all";
      saveState();
      renderAll();
      showToast("New checklist reminder added!", true);
    });

    els.restoreBtn.addEventListener("click", () => {
      state.notifications = DEFAULT_NOTIFICATIONS.map((n) => ({ ...n }));
      state.filter = "all";
      saveState();
      renderAll();
      showToast("Sample notifications restored.", true);
    });

    els.prefsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      state.prefs = {
        checklist: els.prefChecklist.checked,
        updates: els.prefUpdates.checked,
        deadlines: els.prefDeadlines.checked,
        email: els.prefEmail.checked,
        popups: els.prefPopups.checked,
        frequency: els.prefFrequency.value
      };
      saveState();
      renderAll();
      showToast("Notification preferences saved.", true);
    });

    [els.prefChecklist, els.prefUpdates, els.prefDeadlines].forEach((input) => {
      input.addEventListener("change", () => {
        state.prefs.checklist = els.prefChecklist.checked;
        state.prefs.updates = els.prefUpdates.checked;
        state.prefs.deadlines = els.prefDeadlines.checked;
        saveState();
        renderAll();
      });
    });
  }

  syncPrefsForm();
  renderAll();
  bindEvents();
})();
