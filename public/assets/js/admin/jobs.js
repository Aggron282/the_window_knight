
  // ===== Utilities =====
  const fmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const fmtFull = new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });



  const startOfWeek = (d) => {
    const date = new Date(d);
    const day = (date.getDay() + 6) % 7; // Monday=0
    date.setDate(date.getDate() - day);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  const addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  };

  const toISODate = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x.toISOString().slice(0, 10);
  };

  const buildTimes = (startHour = 7, endHour = 19, stepMin = 60) => {
    const times = [];
    const d = new Date();
    d.setHours(startHour, 0, 0, 0);
    while (d.getHours() < endHour) {
      times.push(d.toTimeString().slice(0, 5));
      d.setMinutes(d.getMinutes() + stepMin);
    }
    return times;
  };

  // ===== State =====
  const calendarEl = document.getElementById("calendarTable");
  const theadRow = calendarEl.querySelector("thead tr");
  const tbody = calendarEl.querySelector("tbody");
  const weekTitle = document.getElementById("weekTitle");
  const yearSelect = document.getElementById("yearSelect");

  let currentWeekStart = startOfWeek(new Date());
  let times = buildTimes(7, 19, 60);
  let jobsCache = [];

  async function loadExistingJobs() {
  const res = await fetch("/admin/jobs/data");
  const jobs = await res.json();

  const sel = document.getElementById("existingJob");
  sel.innerHTML = `<option value="">Select a job</option>`;

  jobs.forEach(j => {
    sel.innerHTML += `<option value="${j._id}">${j.clientName} — ${j.location}</option>`;
  });
}

async function loadVisits(startDate, endDate) {
  const res = await fetch(`/admin/visits/range?start=${startDate}&end=${endDate}`);
  const visits = await res.json();
  return visits;
}


document.getElementById("jobMode").addEventListener("change", async (e) => {
  const mode = e.target.value;

  if (mode === "existing") {
    document.getElementById("existingJobSelector").style.display = "block";
    await loadVisits();
  } else {
    document.getElementById("existingJobSelector").style.display = "none";
  }
});


document.getElementById("existingJob").addEventListener("change", async (e) => {
  const id = e.target.value;
  if (!id) return;

  const res = await fetch(`/admin/jobs/data/${id}`);
  const { job } = await res.json();

  document.getElementById("clientName").value = job.clientName;
  document.getElementById("location").value = job.location;
  document.getElementById("price").value = job.price;
  document.getElementById("email").value = job.email;
  document.getElementById("phone_number").value = job.phone_number;
  document.getElementById("recurrence").value = job.recurrence || "One-Time";

  // user still selects new date/time
});


  // ===== Year Select =====
  (() => {
    const nowY = new Date().getFullYear();
    for (let y = nowY - 1; y <= nowY + 1; y++) {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      if (y === nowY) opt.selected = true;
      yearSelect.appendChild(opt);
    }
    yearSelect.addEventListener("change", () => {
      const y = parseInt(yearSelect.value, 10);
      currentWeekStart = startOfWeek(new Date(y, currentWeekStart.getMonth(), currentWeekStart.getDate()));
      renderWeek();
      fetchAndRender();
    });
  })();

  // ===== Navigation =====
  document.getElementById("prevWeek").addEventListener("click", () => {
    currentWeekStart = addDays(currentWeekStart, -7);
    renderWeek();
    fetchAndRender();
  });
  document.getElementById("nextWeek").addEventListener("click", () => {
    currentWeekStart = addDays(currentWeekStart, 7);
    renderWeek();
    fetchAndRender();
  });


  async function openJobModal(jobId) {
  try {
    const res = await fetch(`/admin/jobs/data/${jobId}`);
    var data = await res.json();

    if (!data.job) throw new Error("Failed to load job details");
    const job = data.job;

    // Fill modal form fields
    document.getElementById("jobId").value = job._id || "";
    document.getElementById("clientName").value = job.clientName || "";
    document.getElementById("phone_number").value = job.phone_number || "";
    document.getElementById("email").value = job.email || "";
    document.getElementById("location").value = job.location || "";
    document.getElementById("price").value = job.price || "";
    document.getElementById("recurrence").value = job.recurrence || "One-Time";
    document.getElementById("date").value = toISODate(job.date);
    document.getElementById("time").value = job.time || "";
    document.getElementById("phone_number").value = job.phone_number || "";
    document.getElementById("email").value = job.email || "";
    // Adjust modal UI
    modalTitle.textContent = "Edit Job";
    submitBtn.textContent = "Save";
    deleteBtn.style.visibility = "visible";
    openModal();

    // Handle delete
    deleteBtn.onclick = async () => {
      if (confirm("Delete this job?")) {
        await fetch(`/admin/jobs/data/${job._id}`, { method: "DELETE" });
        closeModalFn();
        fetchAndRender();
      }
    };
  } catch (err) {
    console.error("Error opening job modal:", err);
    alert("Could not load job details.");
  }
}


  // ===== Calendar Rendering =====
  function renderWeek() {
    // Header days
    theadRow.innerHTML = "<th>Time</th>";
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
    const rangeTitle = `${fmtFull.format(weekDays[0])} — ${fmtFull.format(weekDays[6])}`;
    weekTitle.textContent = rangeTitle;

    weekDays.forEach((d) => {
      const th = document.createElement("th");
      th.dataset.date = toISODate(d);
      th.textContent = `${d.toLocaleDateString(undefined, { weekday: "short" })} · ${fmt.format(d)}`;
      theadRow.appendChild(th);
    });

    // Time rows
    tbody.innerHTML = "";
    times.forEach((t) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.textContent = t;
      tr.appendChild(th);
      for (let i = 0; i < 7; i++) {
        const td = document.createElement("td");
        td.className = "cell";
        td.dataset.date = toISODate(addDays(currentWeekStart, i));
        td.dataset.time = t;
        td.innerHTML = `<div class="cell-inner"></div>`;
        td.addEventListener("click", onCellClick);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
  }

  // ===== Fetch Jobs and Paint =====
  async function fetchAndRender() {
    const start = new Date(yearSelect.value, 0, 1).toISOString();
    const end = new Date(yearSelect.value, 11, 31, 23, 59, 59).toISOString();

    // Load visits
    const visits = await loadVisits(start, end);

    // Build cache the painter uses
    jobsCache = visits.map(v => ({
      visitId: v._id,
      jobId: v.jobId?._id,
      clientName: v.jobId?.clientName,
      location: v.jobId?.location,
      price: v.jobId?.price,
      recurrence: v.jobId?.recurrence,
      phone_number: v.jobId?.phone_number,
      email: v.jobId?.email,
      notes: v.notes,
      status: v.status,
      paid: v.paid,
      date: v.date,
      time: v.time
    }));

    paintCells();
  }


  function paintCells() {

    // Clear old badges
    document.querySelectorAll(".badge").forEach(b => b.remove());

    if (!jobsCache.length) return;

    const weekDates = new Set(
      Array.from({ length: 7 }, (_, i) => toISODate(addDays(currentWeekStart, i)))
    );

    jobsCache.forEach(visit => {
      const dateISO = toISODate(new Date(visit.date));
      if (!weekDates.has(dateISO)) return;

      const selector = `.cell[data-date="${dateISO}"][data-time="${visit.time}"] .cell-inner`;
      const slot = document.querySelector(selector);
      if (!slot) return;

      const badge = document.createElement("div");
      badge.className = "badge";
      badge.dataset.visitId = visit.visitId;
      badge.dataset.jobId = visit.jobId;
      badge.innerHTML = `<strong>${visit.clientName}</strong>`;

      // Status color logic
      if (visit.status === "completed") {
        badge.style.background = "#3cb371"; // green
      } else if (visit.status === "failed") {
        badge.style.background = "#e63946"; // red
      } else {
        badge.style.background = "#1e90ff"; // blue
      }
      badge.style.color = "white";

      slot.appendChild(badge);
      slot.classList.add("cell--active");

      badge.addEventListener("click", async (e) => {
        e.stopPropagation();
        openVisitModal(visit.visitId);
      });
    });
  }


  // ===== Modal Logic =====
  const modal = document.getElementById("jobModal");
  const modalTitle = document.getElementById("modalTitle");
  const jobForm = document.getElementById("jobForm");
  const submitBtn = document.getElementById("submitBtn");
  const deleteBtn = document.getElementById("deleteBtn");
  const addBtn = document.getElementById("addJobBtn");
  const closeModal = document.getElementById("closeModal");

  const openModal = () => modal.classList.add("active");
  const closeModalFn = () => {
    modal.classList.remove("active");
    jobForm.reset();
    document.getElementById("jobId").value = "";
    if(deleteBtn)
    deleteBtn.style.visibility = "hidden";
      if(deleteBtn)
    submitBtn.textContent = "Add";
    modalTitle.textContent = "Add Job";
  };

  closeModal.addEventListener("click", closeModalFn);
  addBtn.addEventListener("click", () => {
    closeModalFn();
    openModal();
  });

  async function onCellClick(e) {
    const td = e.currentTarget;
    const dateISO = td.dataset.date;
    const time = td.dataset.time;
    const badge = td.querySelector(".badge");

    if (badge) {
      const id = badge.dataset.jobId;
      populateAndOpen(id, dateISO, time);
    } else {
      closeModalFn();
      document.getElementById("date").value = dateISO;
      document.getElementById("time").value = time;
      openModal();
    }
  }

  async function populateAndOpen(id, dateISO, time) {
    const res = await fetch(`/admin/jobs/data/${id}`);
    const j = await res.json();

    document.getElementById("jobId").value = j._id;
    document.getElementById("clientName").value = j.clientName || "";
    document.getElementById("location").value = j.location || "";
    document.getElementById("price").value = j.price || "";
    document.getElementById("recurrence").value = j.recurrence || "One-Time";
    document.getElementById("notes").value = j.notes || "";
    document.getElementById("date").value = dateISO || toISODate(j.date);
    document.getElementById("time").value = time || j.time;
    document.getElementById("phone_number").value = j.phone_number || "";
    document.getElementById("email").value = j.email || "";

    deleteBtn.style.visibility = "visible";
    submitBtn.textContent = "Save";
    modalTitle.textContent = "Edit Job";
    openModal();

    deleteBtn.onclick = async () => {
      if (confirm("Delete this job?")) {
        await fetch(`/admin/jobs/data/${j._id}`, { method: "DELETE" });
        closeModalFn();
        fetchAndRender();
      }
    };
  }

  jobForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(jobForm);
    const payload = Object.fromEntries(formData.entries());
    payload.price = Number(payload.price);

    const isEdit = !!payload.id;
    const url = isEdit ? `/admin/jobs/data/${payload.id}` : "/admin/jobs/data";
    const method = isEdit ? "PUT" : "POST";
    if (isEdit) delete payload.id;

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      alert("Save failed");
      return;
    }

    closeModalFn();
    fetchAndRender();
  });

  // ===== Init =====
  renderWeek();
  fetchAndRender();



  document.getElementById("completeBtn").onclick = async () => {
  const id = document.getElementById("jobId").value;
  if (!id) return alert("Save job first.");
  await fetch(`/admin/jobs/status/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "completed" })
  });
  closeModalFn();
  fetchAndRender();
};

document.getElementById("failedBtn").onclick = async () => {
  const id = document.getElementById("jobId").value;
  if (!id) return alert("Save job first.");
  await fetch(`/admin/jobs/status/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "failed" })
  });
  closeModalFn();
  fetchAndRender();
};
