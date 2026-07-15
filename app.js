const STORAGE_KEY = "oilBulkPricing_v2";
const TIER_LOW_MAX = 100;
const TIER_MID_MAX = 300;
const MARGIN_LOW = 0.23;
const MARGIN_MID = 0.19;
const MARGIN_HIGH = 0.17;

const GRADES = [
  { name: "VP synthetic blend 5w20", short: "SB 5w20" },
  { name: "VP synthetic blend 5w30", short: "SB 5w30" },
  { name: "VP synthetic blend 10w30", short: "SB 10w30" },
  { name: "VP Synthetic 5w20", short: "Syn 5w20" },
  { name: "VP Synthetic 5w30", short: "Syn 5w30" },
  { name: "VP Synthetic 0w20", short: "Syn 0w20" },
  { name: "VP 15w40 CK-4", short: "15w40 CK-4" },
  { name: "VP 10w30 CK-4", short: "10w30 CK-4" },
];

function createDefaultGrades() {
  return GRADES.map((g) => ({ id: crypto.randomUUID(), name: g.name, short: g.short, cost: "" }));
}

function syncGradeShortNames(grades) {
  return grades.map((grade) => {
    const def = GRADES.find((g) => g.name === grade.name);
    return { ...grade, short: grade.short || def?.short || grade.name };
  });
}

const SAMPLE_CUSTOMERS = [
  { id: "C001", name: "Acme Fleet Services", t12mGallons: 5400 },
  { id: "C002", name: "Bayview Heating", t12mGallons: 2400 },
  { id: "C003", name: "Corner Gas & Go", t12mGallons: 1800 },
  { id: "C004", name: "Downtown Auto Repair", t12mGallons: 960 },
  { id: "C005", name: "Eastside Farms Co-op", t12mGallons: 7200 },
  { id: "C006", name: "Harbor Marine Supply", t12mGallons: 3000 },
  { id: "C007", name: "Lakeside Convenience", t12mGallons: 420 },
  { id: "C008", name: "Mountain View Motel", t12mGallons: 180 },
  { id: "C009", name: "North County Transport", t12mGallons: 10800 },
  { id: "C010", name: "Riverside Restaurant Group", t12mGallons: 1440 },
  { id: "C011", name: "Rapid Lube - Barnhart", t12mGallons: 2100 },
  { id: "C012", name: "Rapid Lube - Festus", t12mGallons: 1800 },
  { id: "C013", name: "Rapid Lube - Imperial", t12mGallons: 1500 },
];

/** Merge every "Rapid Lube …" account into a single "Rapid Lube" location. */
function consolidateRapidLubeCustomers(customers) {
  const rapidLube = [];
  const others = [];

  for (const customer of customers) {
    if (/^rapid\s*lube\b/i.test(String(customer.name || "").trim())) {
      rapidLube.push(customer);
    } else {
      others.push(customer);
    }
  }

  if (rapidLube.length === 0) return customers;
  if (rapidLube.length === 1 && rapidLube[0].name.trim() === "Rapid Lube") {
    return customers;
  }

  const totalGallons = rapidLube.reduce((sum, c) => sum + Number(c.t12mGallons || 0), 0);
  return [
    ...others,
    {
      id: rapidLube[0].id || "RAPID-LUBE",
      name: "Rapid Lube",
      t12mGallons: totalGallons,
    },
  ];
}

let state = loadState();

const gradeCostsEl = document.getElementById("gradeCosts");
const csvFileInput = document.getElementById("csvFileInput");
const downloadTemplateBtn = document.getElementById("downloadTemplateBtn");
const loadSampleBtn = document.getElementById("loadSampleBtn");
const clearCustomersBtn = document.getElementById("clearCustomersBtn");
const importStatusEl = document.getElementById("importStatus");
const pricingTableHead = document.getElementById("pricingTableHead");
const pricingTableBody = document.getElementById("pricingTableBody");
const customerSummaryEl = document.getElementById("customerSummary");
const searchInput = document.getElementById("searchInput");
const exportPricingBtn = document.getElementById("exportPricingBtn");

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      parsed.grades = syncGradeShortNames(parsed.grades || createDefaultGrades());
      const rawCustomers = parsed.customers || [];
      parsed.customers = consolidateRapidLubeCustomers(rawCustomers);
      // Persist consolidation when Rapid Lube rows were merged or renamed.
      if (JSON.stringify(rawCustomers) !== JSON.stringify(parsed.customers)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    grades: createDefaultGrades(),
    customers: [],
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

function formatNumber(value, decimals = 0) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

function getMonthlyAverage(t12mGallons) {
  return t12mGallons / 12;
}

function getTierInfo(monthlyAverage) {
  if (monthlyAverage < TIER_LOW_MAX) {
    return { margin: MARGIN_LOW, label: "Standard (23%)", short: "23%", tierClass: "low" };
  }
  if (monthlyAverage <= TIER_MID_MAX) {
    return { margin: MARGIN_MID, label: "Mid Volume (19%)", short: "19%", tierClass: "mid" };
  }
  return { margin: MARGIN_HIGH, label: "High Volume (17%)", short: "17%", tierClass: "high" };
}

function getMargin(monthlyAverage) {
  return getTierInfo(monthlyAverage).margin;
}

function getTierLabel(monthlyAverage) {
  return getTierInfo(monthlyAverage).label;
}

function calculatePrice(cost, margin) {
  return cost * (1 + margin);
}

function normalizeHeader(header) {
  return header.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseCsv(text) {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((line) => line.trim());
  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one customer row.");
  }

  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  const nameIdx = headers.findIndex((h) => h === "customername" || h === "name");
  const gallonsIdx = headers.findIndex(
    (h) => h === "t12mgallons" || h === "trailing12monthgallons" || h === "gallons" || h === "t12m"
  );
  const idIdx = headers.findIndex((h) => h === "customerid" || h === "id" || h === "account");

  if (nameIdx === -1 || gallonsIdx === -1) {
    throw new Error('CSV must include "Customer Name" and "T12M Gallons" columns.');
  }

  const customers = [];
  const errors = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i]);
    if (values.every((v) => !v.trim())) continue;

    const name = (values[nameIdx] || "").trim();
    const gallonsRaw = (values[gallonsIdx] || "").trim().replace(/,/g, "");
    const gallons = Number(gallonsRaw);

    if (!name) {
      errors.push(`Row ${i + 1}: missing customer name.`);
      continue;
    }
    if (!Number.isFinite(gallons) || gallons < 0) {
      errors.push(`Row ${i + 1}: invalid gallons value "${values[gallonsIdx]}".`);
      continue;
    }

    customers.push({
      id: idIdx >= 0 ? (values[idIdx] || "").trim() || `ROW-${i}` : `ROW-${i}`,
      name,
      t12mGallons: gallons,
    });
  }

  if (customers.length === 0) {
    throw new Error(errors[0] || "No valid customer rows found in CSV.");
  }

  return { customers: consolidateRapidLubeCustomers(customers), errors };
}

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function showImportStatus(message, type) {
  importStatusEl.hidden = false;
  importStatusEl.textContent = message;
  importStatusEl.className = `import-status ${type}`;
}

function renderGradeCosts() {
  gradeCostsEl.innerHTML = state.grades
    .map(
      (grade) => `
      <div class="grade-row" data-grade-id="${grade.id}">
        <span class="grade-name">${escapeHtml(grade.name)}</span>
        <input
          type="number"
          class="grade-cost-input"
          value="${grade.cost === "" ? "" : grade.cost}"
          min="0"
          step="0.001"
          placeholder="Cost / gal"
          aria-label="${escapeHtml(grade.name)} cost per gallon"
        />
      </div>
    `
    )
    .join("");

  gradeCostsEl.querySelectorAll(".grade-cost-input").forEach((input) => {
    input.addEventListener("input", (e) => {
      const row = e.target.closest(".grade-row");
      const grade = state.grades.find((g) => g.id === row.dataset.gradeId);
      if (grade) {
        grade.cost = e.target.value === "" ? "" : Number(e.target.value);
        saveState();
        renderPricingTable();
      }
    });
  });

}

function getValidGrades() {
  return state.grades.filter((g) => g.name.trim() && g.cost !== "" && Number.isFinite(Number(g.cost)) && Number(g.cost) >= 0);
}

function getFilteredCustomers() {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return state.customers;
  return state.customers.filter(
    (c) => c.name.toLowerCase().includes(query) || String(c.id).toLowerCase().includes(query)
  );
}

function renderPricingTable() {
  const customers = getFilteredCustomers();
  const grades = getValidGrades();
  const hasCustomers = state.customers.length > 0;
  const hasGrades = grades.length > 0;

  exportPricingBtn.disabled = !hasCustomers || !hasGrades;

  const lowCount = state.customers.filter((c) => getMonthlyAverage(c.t12mGallons) < TIER_LOW_MAX).length;
  const midCount = state.customers.filter((c) => {
    const avg = getMonthlyAverage(c.t12mGallons);
    return avg >= TIER_LOW_MAX && avg <= TIER_MID_MAX;
  }).length;
  const highCount = state.customers.filter((c) => getMonthlyAverage(c.t12mGallons) > TIER_MID_MAX).length;

  if (!hasCustomers) {
    customerSummaryEl.textContent = "Import customers and set grade costs to calculate prices.";
  } else if (!hasGrades) {
    customerSummaryEl.textContent = `${state.customers.length} customers loaded. Enter grade costs to calculate pricing.`;
  } else {
    customerSummaryEl.textContent = `${state.customers.length} customers · ${lowCount} at 23% · ${midCount} at 19% · ${highCount} at 17%`;
  }

  const gradeHeaders = grades
    .map(
      (g, i) =>
        `<th class="grade-col${i % 2 === 0 ? " grade-col-alt" : ""}" title="${escapeHtml(g.name)}">${escapeHtml(g.short)}</th>`
    )
    .join("");

  pricingTableHead.innerHTML = `
    <tr>
      <th class="col-name">Customer</th>
      <th class="col-t12m">T12M</th>
      <th class="col-avg">Avg/Mo</th>
      <th class="col-tier">Tier</th>
      ${gradeHeaders}
    </tr>
  `;

  if (!hasCustomers) {
    pricingTableBody.innerHTML = `<tr><td colspan="${4 + grades.length}" class="empty-state">No customers loaded yet.</td></tr>`;
    return;
  }

  if (customers.length === 0) {
    pricingTableBody.innerHTML = `<tr><td colspan="${4 + grades.length}" class="empty-state">No customers match your search.</td></tr>`;
    return;
  }

  pricingTableBody.innerHTML = customers
    .map((customer) => {
      const monthlyAvg = getMonthlyAverage(customer.t12mGallons);
      const tier = getTierInfo(monthlyAvg);
      const margin = tier.margin;

      const priceCells = grades
        .map((grade, i) => {
          const price = calculatePrice(Number(grade.cost), margin);
          const altClass = i % 2 === 0 ? " price-cell-alt" : "";
          return `<td class="price-cell${altClass}" title="${escapeHtml(grade.name)}">${formatCurrency(price)}</td>`;
        })
        .join("");

      return `
        <tr>
          <td class="col-name">${escapeHtml(customer.name)}</td>
          <td class="col-t12m">${formatNumber(customer.t12mGallons)}</td>
          <td class="col-avg">${formatNumber(monthlyAvg, 0)}</td>
          <td class="col-tier"><span class="tier-pill ${tier.tierClass}">${tier.short}</span></td>
          ${priceCells}
        </tr>
      `;
    })
    .join("");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportPricing() {
  const grades = getValidGrades();
  if (!state.customers.length || !grades.length) return;

  const headers = [
    "Customer ID",
    "Customer Name",
    "T12M Gallons",
    "Avg Monthly Gallons",
    "Pricing Tier",
    "Margin %",
    ...grades.map((g) => `${g.name} Cost`),
    ...grades.map((g) => `${g.name} Price`),
  ];

  const rows = state.customers.map((customer) => {
    const monthlyAvg = getMonthlyAverage(customer.t12mGallons);
    const margin = getMargin(monthlyAvg);
    const tierLabel = getTierLabel(monthlyAvg);

    return [
      customer.id,
      `"${customer.name.replace(/"/g, '""')}"`,
      customer.t12mGallons,
      monthlyAvg.toFixed(1),
      tierLabel,
      (margin * 100).toFixed(0),
      ...grades.map((g) => Number(g.cost).toFixed(3)),
      ...grades.map((g) => calculatePrice(Number(g.cost), margin).toFixed(3)),
    ].join(",");
  });

  downloadCsv("customer-pricing.csv", [headers.join(","), ...rows].join("\n"));
}

csvFileInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const { customers, errors } = parseCsv(text);
    state.customers = customers;
    saveState();
    renderPricingTable();

    const message =
      errors.length > 0
        ? `Imported ${customers.length} customers with ${errors.length} skipped row(s).`
        : `Successfully imported ${customers.length} customers.`;
    showImportStatus(message, errors.length > 0 ? "error" : "success");
  } catch (err) {
    showImportStatus(err.message, "error");
  }

  csvFileInput.value = "";
});

downloadTemplateBtn.addEventListener("click", () => {
  downloadCsv(
    "customer-import-template.csv",
    "Customer ID,Customer Name,T12M Gallons\nC001,Example Customer,3600\nC002,Another Customer,2400"
  );
});

loadSampleBtn.addEventListener("click", () => {
  state.customers = consolidateRapidLubeCustomers(SAMPLE_CUSTOMERS.map((c) => ({ ...c })));
  saveState();
  renderPricingTable();
  showImportStatus(`Loaded ${state.customers.length} sample customers.`, "success");
});

clearCustomersBtn.addEventListener("click", () => {
  if (!state.customers.length) return;
  if (!confirm("Remove all imported customers?")) return;
  state.customers = [];
  saveState();
  renderPricingTable();
  importStatusEl.hidden = true;
});

searchInput.addEventListener("input", renderPricingTable);
exportPricingBtn.addEventListener("click", exportPricing);

document.querySelectorAll(".dropdown").forEach((dropdown) => {
  dropdown.addEventListener("toggle", () => {
    if (dropdown.open) {
      document.querySelectorAll(".dropdown").forEach((other) => {
        if (other !== dropdown) other.open = false;
      });
    }
  });
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".dropdown")) {
    document.querySelectorAll(".dropdown").forEach((d) => {
      d.open = false;
    });
  }
});

renderGradeCosts();
renderPricingTable();
