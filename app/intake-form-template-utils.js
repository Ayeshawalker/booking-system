(function initializeIntakeFormTemplateUtils() {
  function configureGenericIntakeForm(form, formType) {
    const betrayal = formType === "Betrayal trauma";
    const relationshipRepair = formType === "Relationship repair after disclosure";
    const title = betrayal
      ? "Betrayal trauma therapy"
      : relationshipRepair
        ? "Relationship repair after full disclosure for the betrayed partner"
        : "Individual therapy";

    form.querySelectorAll(".betrayal-intake-only").forEach((section) => {
      section.hidden = !betrayal;
      section.querySelectorAll("input, select, textarea").forEach((control) => {
        control.disabled = !betrayal;
      });
    });
    form.querySelectorAll(".general-intake-only").forEach((section) => {
      section.hidden = betrayal || relationshipRepair;
      section.querySelectorAll("input, select, textarea").forEach((control) => {
        control.disabled = betrayal || relationshipRepair;
      });
    });
    form.querySelectorAll(".relationship-repair-intake-only").forEach((section) => {
      section.hidden = !relationshipRepair;
      section.querySelectorAll("input, select, textarea").forEach((control) => {
        control.disabled = !relationshipRepair;
      });
    });
    const numbers = betrayal || relationshipRepair ? ["8.", "9.", "10.", "11."] : ["3.", "4.", "5.", "6."];
    form.querySelectorAll(".intake-section-number").forEach((node, index) => {
      node.textContent = numbers[index];
    });
    return title;
  }

  function addReadOnlyChoiceGroups(container) {
    const document = container.ownerDocument;
    container.querySelectorAll("[data-answer-name][data-answer-options]").forEach((group) => {
      const choices = JSON.parse(group.dataset.answerOptions);
      choices.forEach((wording) => {
        const label = document.createElement("label");
        label.className = "agreement-choice";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = group.dataset.answerName;
        input.value = wording;
        label.append(input, document.createTextNode(wording));
        group.append(label);
      });
    });
  }

  function preparePartnerInitialOptions(container) {
    // Earlier Partner intake templates left these groups empty for JavaScript to populate.
    const groups = [
      {
        selector: "#current-feelings",
        answerName: "partner_initial_feelings",
        options: ["Guilt", "Shame", "Regret", "Remorse", "Anxiety", "Low mood", "Anger", "Fear of losing the relationship", "Grief", "Feeling overwhelmed", "Feeling numb or disconnected", "Sleep difficulties", "Appetite changes", "Difficulty concentrating", "Other"],
      },
      {
        selector: "#therapy-areas",
        answerName: "partner_initial_goals",
        options: ["Understanding what happened", "Managing guilt or shame", "Understanding patterns in myself", "Becoming more open and honest", "Managing difficult conversations and emotions", "Understanding the impact on my partner", "Rebuilding trust / repairing the relationship", "Understanding whether I want to remain in the relationship", "Changing sexual or pornography-related behaviours", "Preventing similar behaviour in the future", "Working on myself regardless of whether the relationship continues", "Other"],
      },
    ];
    groups.forEach(({ selector, answerName, options }) => {
      const group = container.querySelector(selector);
      if (!group || group.dataset.answerOptions || group.querySelector("input")) return;
      group.dataset.answerName = answerName;
      group.dataset.answerOptions = JSON.stringify(options);
    });
  }

  function populateReadOnlyIntakeForm(fullForm, intake) {
    const document = fullForm.ownerDocument;
    fullForm.hidden = false;
    fullForm.removeAttribute("id");
    fullForm.classList.add("intake-full-form-readonly");
    fullForm.querySelectorAll("button, input[type='submit'], input[type='button']").forEach((control) => {
      control.disabled = true;
    });
    if (fullForm.tagName === "FORM") {
      fullForm.addEventListener("submit", (event) => event.preventDefault());
    }
    addReadOnlyChoiceGroups(fullForm);
    const answers = intake.answers || {};
    const signedAt = intake.signed_at ? new Date(intake.signed_at) : null;
    const signedDate = signedAt && !Number.isNaN(signedAt.getTime())
      ? `${signedAt.getFullYear()}-${String(signedAt.getMonth() + 1).padStart(2, "0")}-${String(signedAt.getDate()).padStart(2, "0")}`
      : "";
    const matchedAnswerNames = new Set();
    let reflectionIndex = 0;

    fullForm.querySelectorAll("input, textarea, select").forEach((control) => {
      const answerName = control.dataset.answerName || control.name;
      let value = answers[answerName];
      if (control.dataset.answerName === "impact_reflections") {
        value = Array.isArray(answers.impact_reflections)
          ? answers.impact_reflections[reflectionIndex]
          : "";
        reflectionIndex += 1;
      }
      if (control.name === "signerName") value = intake.signer_name || "";
      if (control.name === "signedDate") value = signedDate;
      if (["confirmAccurate", "confirmAssessment", "confirmNotEmergency", "confirmReady"].includes(control.name)) {
        value = intake.status === "Completed";
      }
      if (answerName && !control.closest("[hidden]")) matchedAnswerNames.add(answerName);
      const selectedValues = new Set((Array.isArray(value) ? value : value == null ? [] : [value]).map(String));
      if (control.type === "checkbox" || control.type === "radio") {
        control.checked = control.type === "checkbox" &&
          ["confirmAccurate", "confirmAssessment", "confirmNotEmergency", "confirmReady"].includes(control.name)
          ? Boolean(value)
          : selectedValues.has(control.value);
        control.disabled = true;
      } else {
        control.value = Array.isArray(value) ? value.join(", ") : String(value ?? "");
        if (control.type === "date" || control.tagName === "SELECT") control.disabled = true;
        else control.readOnly = true;
      }
    });
    const unmatchedAnswers = Object.entries(answers).filter(([key]) => !matchedAnswerNames.has(key));
    if (unmatchedAnswers.length) {
      const section = document.createElement("section");
      section.className = "intake-unmatched-answers";
      const heading = document.createElement("h4");
      heading.textContent = "Saved answers not in this form version";
      const list = document.createElement("dl");
      unmatchedAnswers.forEach(([key, value]) => {
        const label = document.createElement("dt");
        label.textContent = key.replaceAll("_", " ");
        const answer = document.createElement("dd");
        if (Array.isArray(value)) answer.textContent = value.length ? value.join(", ") : "No saved answer";
        else if (value == null || value === "") answer.textContent = "No saved answer";
        else answer.textContent = typeof value === "object" ? JSON.stringify(value) : String(value);
        list.append(label, answer);
      });
      section.append(heading, list);
      fullForm.append(section);
    }
  }

  function preparePartnerBetrayalSource(source, options = {}) {
    let questionNumber = 0;
    const nextName = () => `partner_q_${String(++questionNumber).padStart(3, "0")}`;
    const text = (node) => String(node.textContent || "").trim();
    const isLine = (node) => /^_{20,}$/.test(text(node));
    const document = source.ownerDocument;

    [...source.querySelectorAll("p")].forEach((node) => {
      if (!/^\d+\.\s/.test(text(node))) return;
      const heading = document.createElement("h2");
      heading.innerHTML = node.innerHTML;
      node.replaceWith(heading);
    });
    [...source.querySelectorAll("p")].forEach((line) => {
      if (!isLine(line)) return;
      let question = line.previousElementSibling;
      while (question && isLine(question)) question = question.previousElementSibling;
      if (!question || question.querySelector("textarea,input,select")) {
        line.remove();
        return;
      }
      const label = document.createElement("label");
      question.replaceWith(label);
      label.append(...question.childNodes);
      const isSignature = text(label).startsWith("Full name (electronic signature)");
      const input = document.createElement(isSignature ? "input" : "textarea");
      input.name = isSignature ? "signerName" : nextName();
      if (input.tagName === "TEXTAREA") input.rows = 4;
      else {
        input.required = true;
        input.autocomplete = "name";
      }
      label.append(input);
      line.remove();
    });
    [...source.querySelectorAll("p")].filter(isLine).forEach((line) => line.remove());

    [...source.querySelectorAll("table")].forEach((table) => {
      const groupName = nextName();
      const choices = document.createElement("div");
      choices.className = "form-grid";
      [...table.querySelectorAll("p")].forEach((item) => {
        const wording = text(item).replace(/^☐\s*/, "");
        if (!wording) return;
        const label = document.createElement("label");
        label.className = "agreement-choice";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = groupName;
        input.value = wording;
        if (wording.startsWith("I have shared what I feel able")) input.name = "confirmAccurate";
        if (wording.startsWith("I understand that submitting this form")) input.name = "confirmNotEmergency";
        if (wording.startsWith("I understand that this form supports assessment")) input.name = "confirmAssessment";
        if (
          ["confirmAccurate", "confirmNotEmergency", "confirmAssessment"].includes(input.name) ||
          wording.startsWith("I understand that exploring factors")
        ) input.required = true;
        label.append(input, document.createTextNode(` ${wording}`));
        choices.append(label);
      });
      table.replaceWith(choices);
    });

    if (options.convertConfirmationGlyphs !== false) {
      [...source.querySelectorAll("p")].forEach((item) => {
        const wording = text(item).replace(/^☐\s*/, "");
        if (wording === text(item)) return;
        const label = document.createElement("label");
        label.className = "agreement-choice partner-intake-confirmation";
        const input = document.createElement("input");
        input.type = "checkbox";
        if (wording.startsWith("I have shared what I feel able")) input.name = "confirmAccurate";
        else if (wording.startsWith("I understand that submitting this form")) input.name = "confirmNotEmergency";
        else if (wording.startsWith("I understand that this form supports assessment")) input.name = "confirmAssessment";
        else input.name = nextName();
        input.value = wording;
        input.required = true;
        label.append(input, document.createTextNode(wording));
        item.replaceWith(label);
      });
    }

    if (options.removeBlankParagraphs !== false) {
      [...source.querySelectorAll("p")].forEach((item) => {
        if (!text(item)) item.remove();
      });
    }
  }

  function populateImpactOptions(form) {
    form.querySelectorAll(".impact-options").forEach((box) => {
      const name = box.dataset.name;
      const choices = box.textContent.split("|");
      box.replaceChildren(...choices.map((value) => {
        const label = box.ownerDocument.createElement("label");
        label.className = "impact-option";
        const input = box.ownerDocument.createElement("input");
        input.className = "impact-option-checkbox";
        input.type = "checkbox";
        input.name = name;
        input.value = value;
        const text = box.ownerDocument.createElement("span");
        text.className = "impact-option-text";
        text.textContent = value;
        label.append(input, text);
        return label;
      }));
    });
  }

  function createImpactReflection(document, value = "") {
    const article = document.createElement("article");
    article.className = "impact-reflection";
    const heading = document.createElement("div");
    const label = document.createElement("label");
    label.append("Reflection ", document.createElement("span"));
    label.lastElementChild.className = "reflection-number";
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "impact-remove";
    removeButton.setAttribute("aria-label", "Remove this reflection");
    removeButton.textContent = "Remove";
    heading.append(label, removeButton);
    const field = document.createElement("textarea");
    field.rows = 7;
    field.maxLength = 6000;
    field.placeholder = "Write in your own words…";
    field.value = value;
    field.dataset.answerName = "impact_reflections";
    article.append(heading, field);
    return { article, field, removeButton };
  }

  function renderImpactReflections(form, values) {
    const list = form.querySelector("#impact-reflections");
    if (!list) return;
    list.replaceChildren();
    const reflections = Array.isArray(values) && values.length ? values : [""];
    reflections.forEach((value, index) => {
      const { article, field, removeButton } = createImpactReflection(form.ownerDocument, String(value ?? ""));
      field.readOnly = true;
      removeButton.disabled = true;
      article.querySelector(".reflection-number").textContent = String(index + 1);
      list.append(article);
    });
  }

  window.IntakeFormTemplateUtils = Object.freeze({
    configureGenericIntakeForm,
    populateReadOnlyIntakeForm,
    preparePartnerInitialOptions,
    preparePartnerBetrayalSource,
    populateImpactOptions,
    createImpactReflection,
    renderImpactReflections,
  });
})();
