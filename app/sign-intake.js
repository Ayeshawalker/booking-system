(function setupIntakeSigning() {
  const loading = document.querySelector("#intake-loading");
  const errorBox = document.querySelector("#intake-error");
  const form = document.querySelector("#intake-form");
  const message = document.querySelector("#intake-form-message");
  const query = new URLSearchParams(location.search);
  const token = query.get("token") || "";
  const previewType = query.get("preview") || "";
  const config = window.BOOKING_CONFIG || {};
  let intake;

  function configureFormType(formType) {
    const betrayal = formType === "Betrayal trauma";
    const relationshipRepair = formType === "Relationship repair after disclosure";
    const title = betrayal
      ? "Betrayal trauma therapy"
      : relationshipRepair
        ? "Relationship repair after full disclosure for the betrayed partner"
        : "Individual therapy";
    document.querySelector("#intake-public-title").textContent = title;
    document.title = `${title} | Ayesha Jane`;
    document.querySelectorAll(".betrayal-intake-only").forEach((section) => {
      section.hidden = !betrayal;
      section.querySelectorAll("input, select, textarea").forEach((control) => { control.disabled = !betrayal; });
    });
    document.querySelectorAll(".general-intake-only").forEach((section) => {
      section.hidden = betrayal || relationshipRepair;
      section.querySelectorAll("input, select, textarea").forEach((control) => { control.disabled = betrayal || relationshipRepair; });
    });
    document.querySelectorAll(".relationship-repair-intake-only").forEach((section) => {
      section.hidden = !relationshipRepair;
      section.querySelectorAll("input, select, textarea").forEach((control) => { control.disabled = !relationshipRepair; });
    });
    const numbers = betrayal || relationshipRepair ? ["8.", "9.", "10.", "11."] : ["3.", "4.", "5.", "6."];
    document.querySelectorAll(".intake-section-number").forEach((node, index) => { node.textContent = numbers[index]; });
  }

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
    const data = new FormData(form);
    const answers = {};
    for (const [key, value] of data.entries()) {
      if (["signerName", "confirmAccurate", "confirmNotEmergency", "confirmAssessment"].includes(key)) continue;
      if (Object.prototype.hasOwnProperty.call(answers, key)) {
        answers[key] = Array.isArray(answers[key]) ? [...answers[key], value] : [answers[key], value];
      } else answers[key] = value;
    }
    return answers;
  }
  function clearCoreAnswerErrors() {
    ["#what-happened-field", "#general-what-happened-field", "#relationship-what-happened-field", "#therapy-hopes-field"].forEach((selector) => {
      form.querySelector(selector)?.classList.remove("intake-field-invalid");
    });
    ["#intake-core-answer-help", "#general-intake-core-answer-help", "#relationship-intake-core-answer-help", "#intake-goal-answer-help"].forEach((selector) => {
      const help = form.querySelector(selector);
      if (help) help.hidden = true;
    });
  }
  function validateCoreAnswer() {
    clearCoreAnswerErrors();
    const first = [...form.querySelectorAll('[name="what_happened"]')].find((control) => !control.disabled);
    const second = form.elements.therapy_hopes;
    if (String(first.value || "").trim() || String(second.value || "").trim()) return true;
    const firstFieldSelector = intake.form_type === "Betrayal trauma"
      ? "#what-happened-field"
      : intake.form_type === "Relationship repair after disclosure"
        ? "#relationship-what-happened-field"
        : "#general-what-happened-field";
    const firstHelpSelector = intake.form_type === "Betrayal trauma"
      ? "#intake-core-answer-help"
      : intake.form_type === "Relationship repair after disclosure"
        ? "#relationship-intake-core-answer-help"
        : "#general-intake-core-answer-help";
    [firstFieldSelector, "#therapy-hopes-field"].forEach((selector) => {
      form.querySelector(selector)?.classList.add("intake-field-invalid");
    });
    [firstHelpSelector, "#intake-goal-answer-help"].forEach((selector) => {
      const help = form.querySelector(selector);
      if (help) help.hidden = false;
    });
    message.textContent = "Please answer one of the two highlighted questions before submitting.";
    first.focus({ preventScroll: true });
    form.querySelector(firstFieldSelector)?.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }
  [...form.querySelectorAll('[name="what_happened"]')].forEach((control) => control.addEventListener("input", clearCoreAnswerErrors));
  form.elements.therapy_hopes.addEventListener("input", clearCoreAnswerErrors);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateCoreAnswer()) return;
    const data = new FormData(form);
    message.textContent = "Saving your form securely…";
    form.querySelector("button[type='submit']").disabled = true;
    try {
      await call("submit", {
        answers: answersFromForm(), signerName: data.get("signerName"),
        confirmAccurate: data.get("confirmAccurate") === "on",
        confirmNotEmergency: data.get("confirmNotEmergency") === "on",
        confirmAssessment: data.get("confirmAssessment") === "on",
      });
      form.innerHTML = `<section class="agreement-public-state"><h2>Thank you</h2><p>Your signed intake form has been received securely by Ayesha.</p><p>You may now close this page.</p></section>`;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      message.textContent = error.message;
      if (/what brings you to therapy|what you hope for/i.test(error.message)) validateCoreAnswer();
      form.querySelector("button[type='submit']").disabled = false;
    }
  });
  (async () => {
    try {
      if (previewType) {
        const normalizedPreviewType = previewType.toLowerCase();
        intake = {
          form_type: normalizedPreviewType === "betrayal"
            ? "Betrayal trauma"
            : normalizedPreviewType === "relationship-repair"
              ? "Relationship repair after disclosure"
              : "Individual",
        };
        configureFormType(intake.form_type);
        loading.hidden = true;
        form.hidden = false;
        const submit = form.querySelector("button[type='submit']");
        submit.disabled = true;
        submit.textContent = "Preview only — nothing will be submitted";
        message.textContent = "This is a blank preview. It is not linked to a client and nothing entered here will be saved or sent.";
        return;
      }
      if (!token) throw new Error("This intake link is incomplete.");
      intake = (await call("view")).intake;
      configureFormType(intake.form_type);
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
      loading.hidden = true; errorBox.hidden = false; errorBox.textContent = error.message;
    }
  })();
})();
