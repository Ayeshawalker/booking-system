(function setupPartnerAfterDisclosureIntake() {
  const loading = document.querySelector("#partner-after-disclosure-loading");
  const errorBox = document.querySelector("#partner-after-disclosure-error");
  const form = document.querySelector("#partner-after-disclosure-form");
  const message = document.querySelector("#partner-after-disclosure-message");
  const query = new URLSearchParams(location.search);
  const token = query.get("token") || "";
  const preview = query.get("preview") === "1";
  const config = window.BOOKING_CONFIG || {};

  async function call(action, extra = {}) {
    const response = await fetch(`${config.supabaseUrl}/functions/v1/intake-form`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${config.supabaseAnonKey}`,
      },
      body: JSON.stringify({ action, token, ...extra }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The intake form could not be opened.");
    return result;
  }

  function answersFromForm() {
    const answers = {};
    for (const [key, value] of new FormData(form).entries()) {
      if (["signerName", "confirmAccurate", "confirmNotEmergency", "confirmAssessment"].includes(key)) continue;
      if (Object.prototype.hasOwnProperty.call(answers, key)) {
        answers[key] = Array.isArray(answers[key]) ? [...answers[key], value] : [answers[key], value];
      } else {
        answers[key] = value;
      }
    }
    return answers;
  }

  function clearCoreAnswerErrors() {
    form.querySelector("#partner-after-disclosure-core-field")?.classList.remove("intake-field-invalid");
    form.querySelector("#partner-after-disclosure-hopes-field")?.classList.remove("intake-field-invalid");
    const help = form.querySelector("#partner-after-disclosure-core-help");
    if (help) help.hidden = true;
  }

  function validateCoreAnswer() {
    clearCoreAnswerErrors();
    const first = form.elements.partner_after_disclosure_what_brought;
    const second = form.elements.therapy_hopes;
    if (String(first.value || "").trim() || String(second.value || "").trim()) return true;
    form.querySelector("#partner-after-disclosure-core-field")?.classList.add("intake-field-invalid");
    form.querySelector("#partner-after-disclosure-hopes-field")?.classList.add("intake-field-invalid");
    const help = form.querySelector("#partner-after-disclosure-core-help");
    if (help) help.hidden = false;
    message.textContent = "Please answer at least one of the highlighted prompts: the question in section 2 or the therapy-hopes question in section 14. You do not need to answer both.";
    first.focus({ preventScroll: true });
    form.querySelector("#partner-after-disclosure-core-field")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  form.elements.partner_after_disclosure_what_brought.addEventListener("input", clearCoreAnswerErrors);
  form.elements.therapy_hopes.addEventListener("input", clearCoreAnswerErrors);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateCoreAnswer()) return;
    const data = new FormData(form);
    const button = form.querySelector("button[type='submit']");
    button.disabled = true;
    message.textContent = "Saving your form securely…";
    try {
      await call("submit", {
        answers: answersFromForm(),
        signerName: data.get("signerName"),
        confirmAccurate: data.get("confirmAccurate") === "on",
        confirmNotEmergency: data.get("confirmNotEmergency") === "on",
        confirmAssessment: data.get("confirmAssessment") === "on",
      });
      form.innerHTML = `<section class="agreement-public-state"><h2>Thank you</h2><p>Your signed intake form has been received securely by Ayesha.</p><p>You may now close this page.</p></section>`;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
    }
  });

  (async () => {
    try {
      if (preview) {
        loading.hidden = true;
        form.hidden = false;
        const submit = form.querySelector("button[type='submit']");
        submit.disabled = true;
        submit.textContent = "Preview only — nothing will be submitted";
        message.textContent = "This is a blank preview. It is not linked to a client and nothing entered here will be saved or sent.";
        return;
      }
      if (!token) throw new Error("This intake link is incomplete.");
      const intake = (await call("view")).intake;
      if (intake.form_type !== "Partner relationship after disclosure") {
        throw new Error("This link is for a different intake form.");
      }
      loading.hidden = true;
      if (intake.status === "Completed") {
        errorBox.hidden = false;
        errorBox.classList.remove("agreement-public-error");
        errorBox.innerHTML = "<h2>Already completed</h2><p>This signed form has already been received securely. Thank you.</p>";
        return;
      }
      form.hidden = false;
      form.elements.preferred_name.value = String(intake.client_name || "").split(" ")[0] || "";
    } catch (error) {
      loading.hidden = true;
      errorBox.hidden = false;
      errorBox.textContent = error.message;
    }
  })();
})();
