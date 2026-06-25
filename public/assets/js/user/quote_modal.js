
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

      statusText.textContent = "Request sent! We’ll reach out soon.";
      statusText.style.color = "green";
      form.reset();

      setTimeout(closeQuoteModal, 1400);
    } catch (error) {
      statusText.textContent = error.message;
      statusText.style.color = "crimson";
    }
  });
