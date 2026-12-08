(function () {
  const form = document.querySelector("#partner-intake-form");
  const source = document.querySelector("#partner-intake-source");
  const loading = document.querySelector("#partner-intake-loading");
  const errorBox = document.querySelector("#partner-intake-error");
  const message = document.querySelector("#partner-intake-message");
  const token = new URLSearchParams(location.search).get("token") || "";
  const config = window.BOOKING_CONFIG || {};
  window.IntakeFormTemplateUtils.preparePartnerBetrayalSource(source);

  async function call(action, extra) {
    const response = await fetch(`${config.supabaseUrl}/functions/v1/intake-form`, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: config.supabaseAnonKey, Authorization: `Bearer ${config.supabaseAnonKey}` },
      body: JSON.stringify({ action, token, ...(extra || {}) }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The intake form could not be opened.");
    return result;
  }
  function answers() {
    const output = {};
    for (const [key, value] of new FormData(form)) {
      if (["signerName", "confirmAccurate", "confirmNotEmergency", "confirmAssessment"].includes(key)) continue;
      output[key] = key in output ? (Array.isArray(output[key]) ? [...output[key], value] : [output[key], value]) : value;
    }
    return output;
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form); message.textContent = "Saving your form securely…";
    const button = form.querySelector("button[type=submit]"); button.disabled = true;
    try {
      await call("submit", { answers: answers(), signerName: data.get("signerName"), confirmAccurate: data.has("confirmAccurate"), confirmNotEmergency: data.has("confirmNotEmergency"), confirmAssessment: data.has("confirmAssessment") });
      form.innerHTML = '<section class="agreement-public-state"><h2>Thank you</h2><p>Your signed intake form has been received securely by Ayesha.</p><p>You may now close this page.</p></section>';
      scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) { message.textContent = error.message; button.disabled = false; }
  });
  (async () => {
    try {
      if (!token) throw new Error("This intake link is incomplete.");
      const intake = (await call("view")).intake;
      if (intake.form_type !== "Partner betrayal trauma") throw new Error("This link is for a different intake form.");
      loading.hidden = true;
      if (intake.status === "Completed") { errorBox.hidden = false; errorBox.innerHTML = "<h2>Already completed</h2><p>This signed form has already been received securely. Thank you.</p>"; return; }
      form.hidden = false;
    } catch (error) { loading.hidden = true; errorBox.hidden = false; errorBox.textContent = error.message; }
  })();
})();
