
  const modal = document.getElementById("wkQuoteModal");
  const form = document.getElementById("wkQuoteForm");
  const statusText = document.getElementById("wkQuoteStatus");
  console.log("Golduck");  document.querySelectorAll(".free-quote-pop").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const modal = document.getElementById("wkQuoteModal");
      console.log(modal)
      modal.classList.add("active");
      document.body.style.overflow = "hidden";
    });
  });

  function closeQuoteModal() {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  }

  document.querySelector(".wk-quote-close").addEventListener("click", closeQuoteModal);
  document.querySelector(".wk-quote-overlay").addEventListener("click", closeQuoteModal);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    statusText.textContent = "Sending...";
    statusText.style.color = "#007fa3";

    const formData = Object.fromEntries(new FormData(form));

    try {
      const response = await fetch("/get_my_quote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      const userEmail = formData.email;

      form.innerHTML = `
        <div class="wk-success-screen">
          <div class="wk-success-icon">✓</div>

          <h2>Request Sent!</h2>

          <div class="wk-next-box">
            <h3>What Happens Next</h3>

            <p>✉️ Confirmation sent to ${userEmail}</p>
            <p>📞 Our team calls or texts you within a few hours to confirm details.</p>
            <p>✓ We'll give you a transparent quote — no pressure, no surprise fees.</p>
          </div>

          <p class="wk-success-call">
            Need to reach us right now? <strong>(480) 822-0511</strong>
          </p>

          <button type="button" class="wk-success-close">Close</button>
        </div>
      `;

      document.querySelector(".wk-success-close").addEventListener("click", closeQuoteModal);

      setTimeout(closeQuoteModal, 1400);
    } catch (error) {
      statusText.textContent = error.message;
      statusText.style.color = "crimson";
    }
  });
