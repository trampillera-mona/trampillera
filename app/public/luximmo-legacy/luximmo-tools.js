(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const number = (id) => {
    const el = byId(id);
    const value = el ? Number(el.value) : NaN;
    return Number.isFinite(value) ? value : 0;
  };
  const money = (value) => new Intl.NumberFormat(undefined, {
    style: "currency", currency: "EUR", maximumFractionDigits: 0
  }).format(Number.isFinite(value) ? value : 0);

  function calculateMortgage() {
    const price = Math.max(0, number("lux-price"));
    const depositPct = Math.min(100, Math.max(0, number("lux-deposit")));
    const annualRate = Math.max(0, number("lux-rate")) / 100;
    const years = Math.min(40, Math.max(1, number("lux-years")));
    const extra = Math.max(0, number("lux-extra"));
    const principal = price * (1 - depositPct / 100);
    const months = Math.round(years * 12);
    const monthlyRate = annualRate / 12;
    const payment = monthlyRate === 0
      ? principal / months
      : principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
    const output = byId("lux-payment");
    if (output) output.textContent = "Estimated monthly total: " + money(payment + extra) +
      " · loan payment " + money(payment);
  }

  function calculateComparison() {
    const aPrice = Math.max(0, number("lux-a-price"));
    const aArea = Math.max(0, number("lux-a-area"));
    const bPrice = Math.max(0, number("lux-b-price"));
    const bArea = Math.max(0, number("lux-b-area"));
    const output = byId("lux-comparison");
    if (!output) return;
    if (!aArea || !bArea || !aPrice || !bPrice) {
      output.textContent = "Enter positive prices and areas for both properties.";
      return;
    }
    const a = aPrice / aArea;
    const b = bPrice / bArea;
    const lower = a < b ? "A" : b < a ? "B" : "equal";
    output.textContent = "A: " + money(a) + "/m² · B: " + money(b) +
      "/m² · lower asking price per m²: " + lower;
  }

  ["lux-price","lux-deposit","lux-rate","lux-years","lux-extra"].forEach(id => {
    const el = byId(id);
    if (el) el.addEventListener("input", calculateMortgage);
  });
  ["lux-a-price","lux-a-area","lux-b-price","lux-b-area"].forEach(id => {
    const el = byId(id);
    if (el) el.addEventListener("input", calculateComparison);
  });
  calculateMortgage();
  calculateComparison();

  const save = byId("saveSearch");
  if (save) save.addEventListener("click", () => {
    const record = {
      destination: (byId("destination")?.value || "").trim(),
      purpose: byId("purpose")?.value || "Buy",
      propertyType: byId("type")?.value || "Residential",
      budget: byId("budget")?.value || "",
      savedAt: new Date().toISOString()
    };
    const status = byId("savedSearchStatus");
    if (!record.destination) {
      if (status) status.textContent = "Enter a destination in the search form first.";
      return;
    }
    try {
      const key = "luximmo.savedSearches.v1";
      const current = JSON.parse(localStorage.getItem(key) || "[]");
      const next = [record, ...current.filter(item =>
        !(item.destination === record.destination && item.purpose === record.purpose &&
          item.propertyType === record.propertyType && item.budget === record.budget)
      )].slice(0, 10);
      localStorage.setItem(key, JSON.stringify(next));
      if (status) status.textContent = "Saved on this device. Sign-in, cloud sync and listing alerts are not connected.";
    } catch {
      if (status) status.textContent = "Local browser storage is unavailable; this search was not saved.";
    }
  });
})();