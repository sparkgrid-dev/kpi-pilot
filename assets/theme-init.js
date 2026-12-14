// Applies the saved light/dark choice before the page paints (no flash).
try {
  if (localStorage.getItem("kpi-theme") === "dark") document.documentElement.dataset.theme = "dark";
} catch (e) { /* storage blocked: stay light */ }
