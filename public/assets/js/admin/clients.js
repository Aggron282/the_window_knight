// public/js/jobs_dashboard.js

let allJobs = [];
let pieChart = null;

const jobsListEl = document.getElementById("jobsList");
const monthlyListEl = document.getElementById("monthlyList");
const monthSelect = document.getElementById("monthSelect");
const yearSelectSummary = document.getElementById("yearSelectSummary");
const summaryTableBody = document.getElementById("summaryTableBody");
const grossTotalCell = document.getElementById("grossTotalCell");

// Modal elements
const jobModal = document.getElementById("jobModal");
const modalTitle = document.getElementById("modalTitle");
const jobForm = document.getElementById("jobForm");
const submitBtn = document.getElementById("submitBtn");
const deleteBtn = document.getElementById("deleteBtn");
const markPaidBtn = document.getElementById("markPaidBtn");
const addJobBtn = document.getElementById("addJobBtn");
const closeModal = document.getElementById("closeModal");

// ===== Utils =====
function openModal() {
  jobModal.classList.add("active");
}
function closeModalFn() {
  jobModal.classList.remove("active");
  jobForm.reset();
  document.getElementById("jobId").value = "";
  deleteBtn.style.display = "none";
  modalTitle.textContent = "Add Job";
}
function toISODate(d) {
  const x = new Date(d);
  x.setHours(0,0,0,0);
  return x.toISOString().slice(0,10);
}
function fmtMoney(n) {
  return "$" + (Number(n) || 0).toFixed(2);
}

// ===== Load jobs =====
async function fetchJobs() {
  const res = await fetch("/admin/jobs/data");
  allJobs = await res.json();
  console.log(allJobs)
  renderJobsList();
  initMonthYearSelects();
  renderMonthlySummary();
}

// ===== Render top-left: all jobs =====
function renderJobsList() {
  jobsListEl.innerHTML = "";

  allJobs.forEach(job => {
    const card = document.createElement("div");
    card.className = "job-card";
    card.dataset.id = job._id;

    const header = document.createElement("div");
    header.className = "job-header";
    header.innerHTML = `
      <span>${job.clientName}</span>
      <span>${fmtMoney(job.price || 0)}</span>
    `;

    const meta = document.createElement("div");
    meta.className = "job-meta";
    const rec = job.recurrence || "One-Time";
    const status = job.status || "pending";
    const paid = job.paid ? "Yes" : "No";
    meta.innerHTML = `
      <div class="summary-row">
        <span>Frequency</span>
        <span>${rec}</span>
      </div>
      <div class="summary-row">
        <span>Status</span>
        <span class="pill ${status}">${status}</span>
      </div>
      <div class="summary-row">
        <span>Paid</span>
        <span>${paid}</span>
      </div>
    `;

    const details = document.createElement("details");
    const dateStr = job.date ? new Date(job.date).toLocaleDateString() : "";
    details.innerHTML = `
      <summary>View details</summary>
      <div style="margin-top:0.3rem;font-size:0.8rem;">
        <div><strong>Date:</strong> ${dateStr} at ${job.time || ""}</div>
        <div><strong>Location:</strong> ${job.location || ""}</div>
        <div><strong>Email:</strong> ${job.email || ""}</div>
        <div><strong>Phone:</strong> ${job.phone_number || ""}</div>
        ${job.notes ? `<div><strong>Notes:</strong> ${job.notes}</div>` : ""}
      </div>
    `;

    const actions = document.createElement("div");
    actions.className = "job-actions";
    actions.innerHTML = `
      <button class="btn btn-edit">Edit</button>
      <button class="btn btn-delete">Delete</button>
    `;

    actions.querySelector(".btn-edit").onclick = () => openEditModal(job._id);
    actions.querySelector(".btn-delete").onclick = () => deleteJob(job._id);

    card.appendChild(header);
    card.appendChild(meta);
    card.appendChild(details);
    card.appendChild(actions);

    jobsListEl.appendChild(card);
  });
}

// ===== Modal: populate + open =====
async function openEditModal(jobId) {
  const job = allJobs.find(j => j._id === jobId);
  if (!job) return;

  document.getElementById("jobId").value = job._id;
  document.getElementById("clientName").value = job.clientName || "";
  document.getElementById("location").value = job.location || "";
  document.getElementById("date").value = job.date ? toISODate(job.date) : "";
  document.getElementById("time").value = job.time || "";
  document.getElementById("price").value = job.price || "";
  document.getElementById("recurrence").value = job.recurrence || "One-Time";
  document.getElementById("status").value = job.status || "pending";
  document.getElementById("paid").value = job.paid ? "true" : "false";
  document.getElementById("email").value = job.email || "";
  document.getElementById("phone_number").value = job.phone_number || "";
  document.getElementById("notes").value = job.notes || "";

  modalTitle.textContent = "Edit Job";
  deleteBtn.style.display = "inline-block";
  openModal();
}

// ===== CRUD =====
async function deleteJob(id) {
  if (!confirm("Delete this job?")) return;
  await fetch(`/admin/jobs/data/${id}`, { method: "DELETE" });
  allJobs = allJobs.filter(j => j._id !== id);
  renderJobsList();
  renderMonthlySummary();
}

// form submit
jobForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = new FormData(jobForm);
  const payload = Object.fromEntries(formData.entries());

  const isEdit = !!payload.id;
  const url = isEdit ? `/admin/jobs/data/${payload.id}` : "/admin/jobs/data";
  const method = isEdit ? "PUT" : "POST";

  if (isEdit) delete payload.id;
  payload.price = Number(payload.price);
  payload.paid = payload.paid === "true";

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    alert("Save failed");
    return;
  }

  const saved = await res.json();

  if (isEdit) {
    const idx = allJobs.findIndex(j => j._id === saved._id);
    if (idx >= 0) allJobs[idx] = saved;
  } else {
    allJobs.push(saved);
  }

  closeModalFn();
  renderJobsList();
  renderMonthlySummary();
});

// Toggle paid from modal
markPaidBtn.addEventListener("click", async () => {
  const id = document.getElementById("jobId").value;
  if (!id) return;
  const job = allJobs.find(j => j._id === id);
  const newPaid = !job.paid;

  const res = await fetch(`/admin/jobs/data/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paid: newPaid })
  });
  const updated = await res.json();
  const idx = allJobs.findIndex(j => j._id === id);
  if (idx >= 0) allJobs[idx] = updated;

  document.getElementById("paid").value = updated.paid ? "true" : "false";
  renderJobsList();
  renderMonthlySummary();
});

// Modal wiring
addJobBtn.addEventListener("click", () => {
  closeModalFn();
  openModal();
});
closeModal.addEventListener("click", closeModalFn);
jobModal.addEventListener("click", (e) => {
  if (e.target === jobModal) closeModalFn();
});

// ===== Month/year selectors =====
function initMonthYearSelects() {
  if (monthSelect.options.length === 0) {
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    months.forEach((m,i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = months[i];
      monthSelect.appendChild(opt);
    });
  }

  if (yearSelectSummary.options.length === 0) {
    const now = new Date().getFullYear();
    for (let y = now - 1; y <= now + 1; y++) {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      if (y === now) opt.selected = true;
      yearSelectSummary.appendChild(opt);
    }
  }

  const now = new Date();
  monthSelect.value = now.getMonth();

  monthSelect.onchange = renderMonthlySummary;
  yearSelectSummary.onchange = renderMonthlySummary;
}

// ===== Monthly summary + pie chart =====
function renderMonthlySummary() {
  const m = parseInt(monthSelect.value, 10);
  const y = parseInt(yearSelectSummary.value, 10);

  const monthJobs = allJobs.filter(j => {
    if (!j.date) return false;
    const d = new Date(j.date);
    return d.getMonth() === m && d.getFullYear() === y;
  });

  // counts
  let paidCount = 0;
  let completedUnpaidCount = 0;
  let notCompletedCount = 0;
  let grossTotal = 0;

  monthJobs.forEach(j => {
    const price = Number(j.price) || 0;
    grossTotal += price;

    if (j.paid) {
      paidCount++;
    } else if (j.status === "completed" && !j.paid) {
      completedUnpaidCount++;
    } else {
      notCompletedCount++;
    }
  });

  // Pie chart
  const ctx = document.getElementById("statusPieChart").getContext("2d");
  const data = {
    labels: ["Paid", "Done / Unpaid", "Not Completed"],
    datasets: [{
      data: [paidCount, completedUnpaidCount, notCompletedCount],
      backgroundColor: ["#48bb78", "#ecc94b", "#e53e3e"],
    }]
  };

  if (pieChart) {
    pieChart.data = data;
    pieChart.update();
  } else {
    pieChart = new Chart(ctx, {
      type: "pie",
      data,
      options: {
        plugins: {
          legend: { position: "bottom" }
        }
      }
    });
  }

  // Table + gross total
  summaryTableBody.innerHTML = "";
  monthJobs.forEach(j => {
    const tr = document.createElement("tr");
    const status = j.status || "pending";
    tr.innerHTML = `
      <td>${j.clientName}</td>
      <td>${status}</td>
      <td>${j.paid ? "Yes" : "No"}</td>
      <td>${fmtMoney(j.price)}</td>
    `;
    summaryTableBody.appendChild(tr);
  });
  grossTotalCell.textContent = fmtMoney(grossTotal);

  // Monthly list (bottom-left section)
  monthlyListEl.innerHTML = "";
  if (monthJobs.length === 0) {
    monthlyListEl.textContent = "No jobs for this month.";
    return;
  }

  monthJobs.forEach(j => {
    const div = document.createElement("div");
    div.style.padding = "0.4rem 0";
    div.style.borderBottom = "1px solid #e2e8f0";
    const dateStr = j.date ? new Date(j.date).toLocaleDateString() : "";
    div.innerHTML = `
      <div style="font-weight:600;">${j.clientName} — ${fmtMoney(j.price)}</div>
      <div style="font-size:0.8rem;color:#4a5568;">
        ${dateStr} · ${j.location || ""} · ${j.status || "pending"} · Paid: ${j.paid ? "Yes" : "No"}
      </div>
    `;
    monthlyListEl.appendChild(div);
  });
}

// ===== Init =====
fetchJobs().catch(err => {
  console.error("Error loading jobs:", err);
});
