(async function setupClientDirectory() {
  const admin = await window.ADMIN_READY;
  const supabaseClient = admin.client;
  const controls = {
    addButton: document.querySelector("#add-client"),
    formerClientsButton: document.querySelector("#former-clients"),
    search: document.querySelector("#client-search"),
    statusFilter: document.querySelector("#client-status-filter"),
    typeFilter: document.querySelector("#client-type-filter"),
    supportFilter: document.querySelector("#client-support-filter"),
    frequencyFilter: document.querySelector("#client-frequency-filter"),
    loading: document.querySelector("#clients-loading"),
    empty: document.querySelector("#clients-empty"),
    tableWrap: document.querySelector("#clients-table-wrap"),
    tableBody: document.querySelector("#clients-table-body"),
    message: document.querySelector("#clients-message"),
    dialog: document.querySelector("#client-dialog"),
    dialogTitle: document.querySelector("#client-dialog-title"),
    form: document.querySelector("#client-form"),
    formMessage: document.querySelector("#client-form-message"),
    saveButton: document.querySelector("#save-client"),
    deleteButton: document.querySelector("#delete-client"),
    firstPersonLegend: document.querySelector("#first-person-legend"),
    linkedPartnerFields: document.querySelector("#linked-partner-fields"),
    secondPersonFields: document.querySelector("#second-person-fields"),
    agreedFeeLabel: document.querySelector("#agreed-fee-label"),
    coupleIndividualFees: document.querySelector("#couple-individual-fees"),
    contractDateField: document.querySelector("#contract-date-field"),
    intakeDateField: document.querySelector("#intake-date-field"),
    specialityOtherToggle: document.querySelector("#speciality-other-toggle"),
    specialityOtherField: document.querySelector("#speciality-other-field"),
    contractDialog: document.querySelector("#contract-dialog"),
    contractDialogTitle: document.querySelector("#contract-dialog-title"),
    contractExplanation: document.querySelector("#contract-explanation"),
    contractStatus: document.querySelector("#contract-current-status"),
    contractFeePreview: document.querySelector("#contract-fee-preview"),
    contractLinkPanel: document.querySelector("#contract-link-panel"),
    contractSigningLink: document.querySelector("#contract-signing-link"),
    contractMessage: document.querySelector("#contract-dialog-message"),
    createContractButton: document.querySelector("#create-contract-link"),
    cancelContractButton: document.querySelector("#cancel-current-contract"),
    contractType: document.querySelector("#contract-type"),
    contractTypeField: document.querySelector("#contract-type-field"),
    intakeDialog: document.querySelector("#intake-dialog"),
    intakeDialogTitle: document.querySelector("#intake-dialog-title"),
    intakeStatus: document.querySelector("#intake-current-status"),
    intakeOtherCompletedForms: document.querySelector("#intake-other-completed-forms"),
    intakeOtherCompletedFormsNote: document.querySelector("#intake-other-completed-forms-note"),
    intakeOtherCompletedFormsSelect: document.querySelector("#intake-other-completed-forms-select"),
    openSavedIntakeButton: document.querySelector("#open-saved-intake"),
    intakeLinkPanel: document.querySelector("#intake-link-panel"),
    intakeSigningLink: document.querySelector("#intake-signing-link"),
    intakeMessage: document.querySelector("#intake-dialog-message"),
    createIntakeButton: document.querySelector("#create-intake-link"),
    cancelIntakeButton: document.querySelector("#cancel-current-intake"),
    intakeResponsePanel: document.querySelector("#intake-response-panel"),
    intakeAnswers: document.querySelector("#intake-answers"),
    intakeSignedBy: document.querySelector("#intake-signed-by"),
    intakeFullFormButton: document.querySelector("#intake-full-form-button"),
    intakeAnswerSummary: document.querySelector("#intake-answer-summary"),
    intakeFullFormView: document.querySelector("#intake-full-form-view"),
    intakeFullFormContent: document.querySelector("#intake-full-form-content"),
    intakeFullFormBackButton: document.querySelector("#intake-full-form-back"),
    intakeFormType: document.querySelector("#intake-form-type"),
    intakeFormTypeField: document.querySelector("#intake-form-type-field"),
  };
  const counts = {
    all: document.querySelector("#client-count-all"),
    active: document.querySelector("#client-count-active"),
    paused: document.querySelector("#client-count-paused"),
    individuals: document.querySelector("#client-count-individuals"),
    couples: document.querySelector("#client-count-couples"),
    weekly: document.querySelector("#client-count-weekly"),
    fortnightly: document.querySelector("#client-count-fortnightly"),
    otherFrequency: document.querySelector("#client-count-other-frequency"),
  };
  const selectedColumns = [
    "id",
    "record_type",
    "partner_one_client_id",
    "partner_two_client_id",
    "status",
    "first_name",
    "surname",
    "email",
    "phone",
    "bank_payment_name",
    "second_first_name",
    "second_surname",
    "second_email",
    "second_phone",
    "contract_status",
    "contract_signed_date",
    "intake_status",
    "intake_completed_date",
    "specialities",
    "speciality_other",
    "session_frequency",
    "frequency_notes",
    "preferred_format",
    "client_time_zone",
    "agreed_session_fee_gbp",
    "agreed_online_fee_gbp",
    "agreed_in_person_fee_gbp",
    "couple_individual_online_fee_gbp",
    "couple_individual_in_person_fee_gbp",
    "fee_arrangement",
    "fee_notes",
    "created_at",
    "updated_at",
  ].join(",");
  let clients = [];
  let editingClientId = null;
  let contractClient = null;
  let currentAgreement = null;
  let intakeClient = null;
  let currentIntake = null;
  let intakeManagerType = null;
  let existingIntakeReferences = [];

  function clientNames(client) {
    const first = [client.first_name, client.surname].filter(Boolean).join(" ");
    const second = [client.second_first_name, client.second_surname]
      .filter(Boolean)
      .join(" ");
    return [first, second].filter(Boolean).join(" and ");
  }

  function sortClientsAlphabetically() {
    clients.sort((first, second) => {
      const options = { sensitivity: "base" };
      return (
        String(first.first_name || "").localeCompare(
          String(second.first_name || ""),
          "en-GB",
          options,
        ) ||
        String(first.surname || "").localeCompare(
          String(second.surname || ""),
          "en-GB",
          options,
        ) ||
        clientNames(first).localeCompare(clientNames(second), "en-GB", options)
      );
    });
  }

  function normalisedSearchText(client) {
    return [
      clientNames(client),
      client.email,
      client.second_email,
      ...(client.specialities || []),
      client.speciality_other,
      client.fee_arrangement,
      client.fee_notes,
      client.bank_payment_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }

  function appendText(parent, tagName, text, className = "") {
    const element = document.createElement(tagName);
    element.textContent = text;
    if (className) element.className = className;
    parent.append(element);
    return element;
  }

  function paperworkText(label, status, date) {
    if (!date || !["Signed", "Completed"].includes(status)) {
      return `${label}: ${status}`;
    }

    const formattedDate = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(`${date}T12:00:00`));
    return `${label}: ${status} ${formattedDate}`;
  }

  function statusClass(status) {
    return `client-status client-status-${status.toLowerCase()}`;
  }

  function formatFee(value) {
    if (value === null || value === undefined || value === "") {
      return "Not recorded";
    }

    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
      minimumFractionDigits: Number(value) % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(Number(value));
  }

  function renderClientRow(client) {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const typeCell = document.createElement("td");
    const paperworkCell = document.createElement("td");
    const supportCell = document.createElement("td");
    const sessionsCell = document.createElement("td");
    const feeCell = document.createElement("td");
    const statusCell = document.createElement("td");
    const actionCell = document.createElement("td");

    appendText(nameCell, "strong", clientNames(client));
    if (client.bank_payment_name) {
      appendText(
        nameCell,
        "small",
        `Bank payment: ${client.bank_payment_name}`,
        "bank-payment-name",
      );
    }
    appendText(
      nameCell,
      "small",
      [client.email, client.second_email].filter(Boolean).join(" / ") ||
        "No email recorded",
    );
    appendText(typeCell, "span", client.record_type);
    if (client.record_type === "Couple" && (client.partner_one_client_id || client.partner_two_client_id)) {
      appendText(typeCell, "small", "Linked to individual records");
    }

    appendText(
      paperworkCell,
      "small",
      paperworkText(
        "Contract",
        client.contract_status,
        client.contract_signed_date,
      ),
    );
    appendText(
      paperworkCell,
      "small",
      paperworkText(
        "Intake",
        client.intake_status,
        client.intake_completed_date,
      ),
    );

    const supportItems = [
      ...(client.specialities || []).filter((item) => item !== "Other"),
      client.speciality_other,
    ].filter(Boolean);
    if (supportItems.length === 0) {
      appendText(supportCell, "small", "Not recorded");
    } else {
      const tags = document.createElement("div");
      tags.className = "client-tags";
      supportItems.forEach((item) => appendText(tags, "span", item));
      supportCell.append(tags);
    }

    appendText(sessionsCell, "span", client.session_frequency);
    appendText(sessionsCell, "small", client.preferred_format);
    if (client.frequency_notes) {
      appendText(sessionsCell, "small", client.frequency_notes);
    }

    if (client.fee_arrangement === "Complimentary") {
      appendText(feeCell, "strong", "Complimentary");
    } else {
      appendText(
        feeCell,
        "strong",
        `Online ${formatFee(client.agreed_online_fee_gbp ?? client.agreed_session_fee_gbp)}`,
      );
      appendText(
        feeCell,
        "small",
        `In person ${formatFee(client.agreed_in_person_fee_gbp ?? client.agreed_session_fee_gbp)}`,
      );
    }
    if (client.fee_arrangement !== "Complimentary") {
      appendText(feeCell, "small", client.fee_arrangement);
    }
    if (client.fee_notes) {
      appendText(feeCell, "small", client.fee_notes);
    }

    appendText(statusCell, "span", client.status, statusClass(client.status));

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "table-action-button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => openClientEditor(client));

    const bookLink = document.createElement("a");
    bookLink.className = "table-action-button table-book-link";
    bookLink.href = `ayesha.html?client=${encodeURIComponent(client.id)}`;
    bookLink.textContent = "Book";

    const contractButton = document.createElement("button");
    contractButton.type = "button";
    contractButton.className = "table-action-button";
    contractButton.textContent = client.contract_status === "Signed" ? "Contract ✓" : "Contract";
    contractButton.addEventListener("click", () => openContractManager(client));

    const formsMenu = document.createElement("select");
    formsMenu.className = "table-action-button table-forms-menu";
    formsMenu.setAttribute("aria-label", `Choose a form for ${clientNames(client)}`);
    [
      ["", "Forms ▾"],
      ["Individual", "General intake"],
      ["Betrayal trauma", "Betrayal trauma intake"],
      ["Relationship repair after disclosure", "Relationship repair after full disclosure for the betrayed partner"],
      ["Partner relationship after disclosure", "Relationship repair after full disclosure"],
      ["Partner initial intake", "Healing Betrayal Trauma - Partner Intake Form"],
      ["Partner betrayal trauma", "Relationship Betrayal – Partner Assessment & Reflection Form"],
      ["Impact statement", "Impact Statement"],
    ].forEach(([value, label]) => {
      const option = document.createElement("option"); option.value = value; option.textContent = label; formsMenu.append(option);
    });
    formsMenu.addEventListener("change", () => {
      const formType = formsMenu.value;
      formsMenu.value = "";
      if (formType) openIntakeManager(client, formType);
    });

    const actionGroup = document.createElement("div");
    actionGroup.className = "table-action-group";
    actionGroup.append(bookLink, contractButton, formsMenu, editButton);
    actionCell.append(actionGroup);

    row.append(
      nameCell,
      typeCell,
      paperworkCell,
      supportCell,
      sessionsCell,
      feeCell,
      statusCell,
      actionCell,
    );
    return row;
  }

  function agreementSigningUrl(token) {
    const baseUrl = window.BOOKING_CONFIG?.publicClientBaseUrl || window.location.href;
    const url = new URL("sign-agreement.html", baseUrl);
    url.searchParams.set("token", token);
    return url.href;
  }

  function agreedFeesForContract(client, type) {
    const onlineValue = client.agreed_online_fee_gbp ?? client.agreed_session_fee_gbp;
    const inPersonValue = client.agreed_in_person_fee_gbp;
    const hasOnlineFee = onlineValue !== null && onlineValue !== undefined && onlineValue !== "";
    const hasInPersonFee = inPersonValue !== null && inPersonValue !== undefined && inPersonValue !== "";
    if (!hasOnlineFee && !hasInPersonFee) {
      throw new Error("Please add this client's agreed fee before creating the agreement.");
    }
    const sessionLength = type === "Couple" ? "80-minute couples session" : "50-minute individual session";
    const feeLines = [];
    if (hasOnlineFee) {
      feeLines.push(`- Online ${sessionLength}: **${formatFee(onlineValue)}**`);
    }
    if (hasInPersonFee) {
      feeLines.push(`- In-person ${sessionLength}: **${formatFee(inPersonValue)}**`);
    }
    return [
      ...feeLines,
    ].join("\n");
  }

  function contractFeeSummary(client) {
    const onlineValue = client.agreed_online_fee_gbp ?? client.agreed_session_fee_gbp;
    const inPersonValue = client.agreed_in_person_fee_gbp;
    const fees = [];
    if (onlineValue !== null && onlineValue !== undefined && onlineValue !== "") {
      fees.push(`Online ${formatFee(onlineValue)}`);
    }
    if (inPersonValue !== null && inPersonValue !== undefined && inPersonValue !== "") {
      fees.push(`In person ${formatFee(inPersonValue)}`);
    }
    return fees.length ? fees.join(" · ") : "No fee is currently recorded";
  }

  function showContractFee(client) {
    controls.contractFeePreview.textContent = `Fee that will appear: ${contractFeeSummary(client)}`;
  }

  function showAgreement(agreement) {
    currentAgreement = agreement || null;
    const hasAgreement = Boolean(agreement);
    controls.contractFeePreview.hidden = hasAgreement;
    controls.contractLinkPanel.hidden = !hasAgreement;
    controls.cancelContractButton.hidden = !hasAgreement || agreement.status === "Signed";
    controls.createContractButton.hidden = hasAgreement;
    controls.contractTypeField.hidden = hasAgreement;
    if (!hasAgreement) {
      controls.contractStatus.textContent = "No active signing link has been created yet.";
      return;
    }
    const url = agreementSigningUrl(agreement.access_token);
    controls.contractSigningLink.value = url;
    document.querySelector("#preview-contract-link").href = url;
    const message = `Hello, here is your private ${agreement.agreement_type.toLowerCase()} therapy agreement to read and sign: ${url}`;
    document.querySelector("#whatsapp-contract-link").href = `https://wa.me/?text=${encodeURIComponent(message)}`;
    const signed = agreement.status === "Signed" ? "Complete" : agreement.status;
    controls.contractStatus.textContent = `${agreement.agreement_type} agreement · ${signed}`;
  }

  async function openContractManager(client) {
    contractClient = client;
    showContractFee(client);
    controls.contractMessage.textContent = "";
    controls.contractDialogTitle.textContent = clientNames(client);
    controls.contractExplanation.textContent = client.record_type === "Couple"
      ? "This couples agreement requires a separate electronic signature from each person. Both can use the same private link."
      : "This individual agreement records the client's electronic signature and communication preference.";
    const isCouple = client.record_type === "Couple";
    [...controls.contractType.options].forEach((option) => {
      option.hidden = isCouple ? option.value !== "Couple" : option.value === "Couple";
    });
    controls.contractType.value = isCouple
      ? "Couple"
      : (client.specialities || []).includes("Betrayal trauma")
        ? "Betrayal trauma"
        : "Standard individual";
    showAgreement(null);
    controls.contractDialog.showModal();
    const { data, error } = await supabaseClient.from("client_agreements")
      .select("id,agreement_type,agreement_version,access_token,status,signer_one_signed_at,signer_two_signed_at,created_at")
      .eq("client_id", client.id).neq("status", "Cancelled")
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) {
      controls.contractMessage.textContent = error.message.includes("client_agreements")
        ? "Agreement setup has not been run in Supabase yet."
        : "The agreement status could not be loaded.";
      return;
    }
    showAgreement(data);
  }

  async function createContractLink() {
    if (!contractClient) return;
    controls.createContractButton.disabled = true;
    controls.contractMessage.textContent = "Checking the latest saved fee…";
    try {
      const type = controls.contractType.value;
      const { data: latestClient, error: clientError } = await supabaseClient
        .from("clients")
        .select(selectedColumns)
        .eq("id", contractClient.id)
        .single();
      if (clientError) throw new Error("The latest saved client fee could not be checked.");
      contractClient = latestClient;
      clients = clients.map((client) => client.id === latestClient.id ? latestClient : client);
      showContractFee(latestClient);
      agreedFeesForContract(latestClient, type);
      const confirmed = window.confirm(
        `The agreement will show:\n\n${contractFeeSummary(latestClient)}\n\nCreate this signing link?`,
      );
      if (!confirmed) {
        controls.contractMessage.textContent = "No signing link was created.";
        return;
      }
      controls.contractMessage.textContent = "Creating the private signing link…";
      const files = {
        "Standard individual": "contracts/individual-therapy-agreement-draft.md",
        "Betrayal trauma": "contracts/betrayal-trauma-agreement-draft.md",
        Couple: "contracts/couples-therapy-agreement-draft.md",
      };
      const file = files[type];
      const response = await fetch(file, { cache: "no-store" });
      if (!response.ok) throw new Error("The agreement draft could not be loaded.");
      const agreementTemplate = await response.text();
      const agreementText = agreementTemplate.replace(
        "{{AGREED_FEES}}",
        agreedFeesForContract(contractClient, type),
      );
      const firstName = [contractClient.first_name, contractClient.surname].filter(Boolean).join(" ");
      const secondName = [contractClient.second_first_name, contractClient.second_surname].filter(Boolean).join(" ");
      const { data, error } = await supabaseClient.from("client_agreements").insert({
        client_id: contractClient.id, agreement_type: type,
        agreement_version: "2026-08-25", agreement_text: agreementText,
        signer_one_expected_name: firstName,
        signer_two_expected_name: type === "Couple" ? secondName : null,
        created_by: admin.user.id,
      }).select("id,agreement_type,agreement_version,access_token,status,created_at").single();
      if (error) throw error;
      await supabaseClient.from("clients").update({ contract_status: "Sent", contract_signed_date: null }).eq("id", contractClient.id);
      contractClient.contract_status = "Sent";
      contractClient.contract_signed_date = null;
      showAgreement(data);
      controls.contractMessage.textContent = "The signing link is ready to send.";
      renderClients();
    } catch (error) {
      controls.contractMessage.textContent = error.message || "The signing link could not be created.";
    } finally { controls.createContractButton.disabled = false; }
  }

  async function cancelContractLink() {
    if (!currentAgreement || !window.confirm("Cancel this signing link? It will stop working immediately.")) return;
    const { error } = await supabaseClient.from("client_agreements").update({ status: "Cancelled", updated_at: new Date().toISOString() }).eq("id", currentAgreement.id);
    if (error) { controls.contractMessage.textContent = "The link could not be cancelled."; return; }
    await supabaseClient.from("clients").update({ contract_status: "Not sent", contract_signed_date: null }).eq("id", contractClient.id);
    contractClient.contract_status = "Not sent";
    showAgreement(null); renderClients();
    controls.contractMessage.textContent = "The old link has been cancelled. You can create a new one.";
  }

  function intakeSigningUrl(token, formType) {
    const baseUrl = window.BOOKING_CONFIG?.publicClientBaseUrl || window.location.href;
    const page = formType === "Impact statement"
      ? "impact-statement.html"
      : formType === "Partner betrayal trauma"
        ? "partner-intake.html"
        : formType === "Partner initial intake"
          ? "relationship-betrayal-partner-intake.html"
          : formType === "Partner relationship after disclosure"
            ? "partner-after-disclosure-intake.html"
            : "sign-intake.html";
    const url = new URL(page, baseUrl);
    url.searchParams.set("token", token);
    return url.href;
  }

  function intakeFormDisplayName(formType) {
    const labels = {
      "Partner initial intake": "Healing Betrayal Trauma - Partner Intake Form",
      "Partner betrayal trauma": "Relationship Betrayal – Partner Assessment & Reflection Form",
      "Partner relationship after disclosure": "Relationship repair after full disclosure",
      "Relationship repair after disclosure": "Relationship repair after full disclosure for the betrayed partner",
      "Impact statement": "Impact Statement",
      "Betrayal trauma": "Betrayal trauma intake",
      Individual: "General individual intake",
    };
    return labels[formType] || `${formType} intake`;
  }

  const intakeLabels = {
    preferred_name: "What name would you prefer me to use?", pronouns: "What pronouns do you use?",
    date_of_birth: "What is your date of birth?", address: "What is your address?",
    email: "What is your email address?", phone: "What is your telephone number?",
    safe_contact: "Is it okay to contact you via WhatsApp?",
    emergency_contact: "Who is your emergency contact, what is their relationship to you, and what is their telephone number?",
    relationship_context: "What is the present relationship situation?",
    what_happened: "Please tell me, in your own words, what has brought you to therapy.",
    discovery_timing: "How long ago did you become aware of the betrayal, or how long have these difficulties been affecting you?",
    betrayal_nature: "Which betrayal experiences are relevant to you?",
    betrayal_nature_other: "If you selected ‘Other’, how would you describe the betrayal experience?",
    discovery_pattern: "Was there one main discovery or disclosure, or have there been several?",
    discovery_method: "Was the betrayal disclosed by your partner, discovered by you, or did you become aware in another way?",
    betrayal_impact_summary: "How would you describe the impact of the betrayal on you?",
    current_contact: "Are you currently in contact with the other person?",
    children: "Are there children or dependants affected by the situation?",
    legal_processes: "Are there legal, separation or divorce processes underway?",
    living_arrangements: "What are your current living arrangements?",
    daily_impact: "How is this affecting your day-to-day life and relationships?",
    emotional_impact: "How is this affecting you emotionally?",
    physical_impact: "How is this affecting you physically, including your sleep or appetite?",
    work_impact: "How is this affecting your work, study or caring responsibilities?",
    sexual_wellbeing_impact: "Has the betrayal affected your sexual wellbeing, sexual relationship, sense of sexual safety, desire, confidence or how you experience your sexuality?",
    safety_concerns: "Is there anything about your current relationship or home situation that leaves you feeling unsafe, frightened, pressured or unable to make your own choices?",
    contact_safety: "Is there anything that would help me contact or support you safely?",
    coping_responses: "What have you found yourself doing to cope or get through this?",
    support_network: "Who, if anyone, currently supports you?",
    partner_support: "If you know, is your partner currently receiving any support connected with the betrayal or related behaviours?",
    partner_support_details: "Is there anything relevant you would like me to know about your partner’s support, recovery work or willingness to seek help?",
    attachment_distance_worry: "When someone important feels distant, do you worry about rejection or losing the relationship?",
    attachment_reassurance: "Do you look for reassurance that the relationship is secure?",
    attachment_uncertainty: "How difficult does uncertainty in a relationship feel to tolerate?",
    attachment_self_reliance: "When you feel hurt or overwhelmed, do you tend to pull back or manage things on your own?",
    attachment_vulnerability: "Does depending on others or being emotionally vulnerable feel uncomfortable?",
    attachment_push_pull: "Do you sometimes want closeness and, at other times, feel a strong need for distance?",
    attachment_pattern_notes: "When relationships feel uncertain, what do you notice in your thoughts, feelings or actions?",
    attachment_security_needs: "What helps you feel safe, connected and able to trust?",
    childhood_environment: "How would you describe your childhood environment?",
    family_origin_experiences: "Which of these experiences were present in your family while you were growing up?",
    family_origin_context: "Is there anything about your early relationships or caregiving that feels relevant to your support now?",
    previous_therapy: "What previous counselling, therapy or other support have you had?",
    health_information: "Is there any physical or mental-health information that may be helpful for me to know?",
    medication: "Are you taking any current medication that may be relevant?",
    risk_thoughts: "Have you recently had thoughts of harming yourself, ending your life, or harming someone else?",
    risk_details: "What would be helpful for me to understand about those thoughts or concerns?",
    protective_factors: "What helps you stay safe, and who could you contact if things became more difficult?",
    therapy_hopes: "What are you hoping for from therapy?",
    therapy_success_difference: "If therapy were helpful or successful, what differences would you notice in yourself, your relationships or your life?",
    therapy_early_sign: "What might be the first small sign that things were beginning to improve?",
    important_context: "Is there anything else that feels important for me to know before we begin?",
    access_needs: "Are there any accessibility, communication or cultural needs you would like me to know about?",
    no_secrets_policy: "No-secrets policy agreement",
    partner_initial_duration: "Approximately how long did the affair or behaviour continue?",
    partner_initial_over: "Is the affair, relationship or behaviour now over?",
    partner_initial_contact_details: "If there is continuing contact, what are the circumstances?",
    partner_initial_main_facts: "Does your partner know the main facts?",
    partner_initial_feelings: "What are you experiencing at present?",
    partner_initial_current_support: "Are you receiving other counselling, couples therapy or specialist support?",
    partner_initial_goals: "Which areas would you like help with?",
    relationship_betrayal_nature: "Which betrayal experiences are relevant to you?",
    relationship_betrayal_nature_other: "If you selected ‘Other’, how would you describe the betrayal experience?",
    relationship_discovery_timing: "Approximately when did you become aware of what happened?",
    relationship_discovery_pattern: "Was there one main disclosure or discovery, or have there been several?",
    relationship_discovery_method: "How did you become aware of what happened?",
    relationship_disclosure_clarity: "Do you feel you have a clear enough picture of what happened for now? Is anything still unclear or unresolved?",
    relationship_impact_summary: "How would you describe the impact of what happened on you?",
    relationship_current_context: "What is the present situation in your relationship?",
    relationship_behavior_over: "Is the affair or behaviour now over?",
    relationship_contact: "Are you or your partner currently in contact with the other person?",
    relationship_contact_details: "If there is continuing contact, what are the circumstances?",
    relationship_children: "Are there children or dependants affected by the situation?",
    relationship_legal_processes: "Are there legal, separation or divorce processes underway?",
    relationship_living_arrangements: "What are your current living arrangements?",
    relationship_boundaries: "Have any boundaries or agreements been made since the disclosure? What has been helpful or difficult about them?",
    relationship_emotional_impact: "How has this affected you emotionally?",
    relationship_physical_impact: "How has this affected you physically, including sleep or appetite?",
    relationship_daily_impact: "How is this affecting day-to-day life and relationships?",
    relationship_work_impact: "How is this affecting work, study or caring responsibilities?",
    relationship_sexual_impact: "Has this affected your sexual wellbeing, sexual relationship, sense of sexual safety, desire, confidence or how you experience your sexuality?",
    relationship_safety_concerns: "Is there anything about your current relationship or home situation that leaves you feeling unsafe, frightened, pressured or unable to make your own choices?",
    relationship_contact_safety: "Is there anything that would help me contact or support you safely?",
    relationship_goal: "What would you like the relationship work to help you with at this point?",
    relationship_repair_meaning: "What would working on the relationship mean to you?",
    relationship_trust_needs: "What would you need to see or experience for trust or a sense of safety to begin to grow?",
    relationship_repair_boundaries: "Are there boundaries or changes that feel important to you right now?",
    relationship_repair_concerns: "What concerns, if any, do you have about working on the relationship together?",
    partner_after_disclosure_behaviours: "Which behaviours did you engage in that are relevant to the relationship?",
    partner_after_disclosure_behaviour_additional_context: "Additional context about the behaviours",
    partner_after_disclosure_what_brought: "In a few sentences, what has led you to seek support at this time?",
    partner_after_disclosure_behaviour_status: "For each selected behaviour, has it ended, is it still occurring, or are you unsure?",
    partner_after_disclosure_disclosure_method: "How did your partner first become aware of what happened?",
    partner_after_disclosure_disclosure_timing: "About when did your partner first learn about it? Was information shared at one time, in stages, or through later discoveries?",
    partner_after_disclosure_partner_knowledge: "What do you understand your partner knows now? Is any relevant information still unclear or has it not yet been shared?",
    partner_after_disclosure_individual_session: "Would an individual session to plan or support sharing information with your partner be helpful?",
    partner_after_disclosure_session_help: "What might help you feel prepared for an individual session or disclosure?",
    partner_after_disclosure_relationship_begin: "How did the relationship or behaviour begin?",
    partner_after_disclosure_boundary_awareness: "When did you recognise that you were crossing a boundary in your primary relationship?",
    partner_after_disclosure_self_talk: "What were you thinking or telling yourself that allowed it to continue?",
    partner_after_disclosure_behaviour_function: "What did the behaviour provide for you at the time?",
    partner_after_disclosure_current_understanding: "Looking back, what do you understand differently about the choices you made?",
    partner_after_disclosure_contact: "Are you currently in contact with the other person?",
    partner_after_disclosure_contact_context: "If there is contact, what are the circumstances?",
    partner_after_disclosure_relationship_context: "What is the present situation between you and your partner?",
    partner_after_disclosure_living_arrangements: "What are your current living arrangements?",
    partner_after_disclosure_children: "Are children or dependants affected by the situation?",
    partner_after_disclosure_legal_processes: "Are there legal, separation or divorce processes underway?",
    partner_after_disclosure_boundaries: "What boundaries or agreements have you made since disclosure?",
    partner_after_disclosure_partner_changes: "What changes have you noticed in your partner since they learned what happened?",
    partner_after_disclosure_partner_impact: "How do you think this has affected your partner emotionally, physically and in their day-to-day life?",
    partner_after_disclosure_partner_trust_safety: "How do you think it has affected your partner’s sense of safety, trust or confidence in the relationship?",
    partner_after_disclosure_partner_intimacy: "Has it affected closeness, affection or your sexual relationship?",
    partner_after_disclosure_emotions: "Which feelings have you experienced since disclosure?",
    partner_after_disclosure_own_impact: "How has the situation affected you emotionally, physically, at work or in other relationships?",
    partner_after_disclosure_partner_questions_response: "When your partner is distressed or asks questions about what happened, what do you notice in yourself, and how do you tend to respond?",
    partner_after_disclosure_responsibility: "What responsibility do you believe you have for what happened and its impact?",
    partner_after_disclosure_responsibility_difficulty: "Are there parts you find difficult to understand or take responsibility for?",
    partner_after_disclosure_wish_changed: "What do you wish you had done differently?",
    partner_after_disclosure_repair_actions: "What actions are you taking to rebuild trust or support repair? What is difficult to sustain?",
    partner_after_disclosure_accountability: "What might taking responsibility look like without defining yourself entirely by what you have done?",
    partner_after_disclosure_patterns: "Which patterns feel relevant?",
    partner_after_disclosure_coping: "When stress or difficult feelings arise now, what responses help you avoid returning to old patterns?",
    partner_after_disclosure_control: "Have there been times when sexual, pornography-related or online behaviour was more frequent than intended, difficult to stop, hidden, or continued despite concerns about its impact?",
    partner_after_disclosure_triggers: "What situations or feelings have tended to come before these patterns? How do you tend to feel afterwards?",
    partner_after_disclosure_prevention: "What situations might make you vulnerable to repeating harmful choices? What support or changes could help prevent that?",
    partner_after_disclosure_previous_patterns: "Have there been previous episodes of infidelity, secret relationships, pornography-related secrecy or significant deception?",
    partner_after_disclosure_previous_similarities: "Do you notice similarities with what has happened now, or occasions when you intended to stop a behaviour but later repeated it?",
    partner_after_disclosure_closeness_rejection: "When someone important feels distant, I worry about rejection or losing the relationship.",
    partner_after_disclosure_closeness_reassurance: "I look for reassurance that the relationship is secure.",
    partner_after_disclosure_closeness_withdrawal: "When I feel hurt or overwhelmed, I tend to pull back or manage things on my own.",
    partner_after_disclosure_closeness_vulnerability: "Depending on others or being emotionally vulnerable can feel uncomfortable.",
    partner_after_disclosure_closeness_hiding: "I sometimes hide what I am thinking or feeling because I fear another person’s reaction.",
    partner_after_disclosure_closeness_push_pull: "I sometimes want closeness and, at other times, feel a strong need for distance.",
    partner_after_disclosure_relationship_uncertainty: "When relationships feel difficult or uncertain, what do you notice in your thoughts, feelings or actions?",
    partner_after_disclosure_honesty_support: "What helps you be open, emotionally present and honest?",
    partner_after_disclosure_childhood_environment: "How would you describe your childhood environment?",
    partner_after_disclosure_family_experiences: "Were any of these experiences present in your family while you were growing up?",
    partner_after_disclosure_family_context: "Are any early experiences relevant to how you manage closeness, conflict, honesty or vulnerability now?",
    partner_after_disclosure_current_support: "Are you currently receiving support connected with the affair or related behaviours?",
    partner_after_disclosure_goals: "What would you most like help with?",
    partner_after_disclosure_date: "Date",
  };

  const partnerInitialIntakeLabels = {
    preferred_name: "Preferred name",
    date_of_birth: "Date of birth",
    email: "Email",
    phone: "Telephone",
    safe_contact: "Is it okay to contact you by WhatsApp, telephone or email?",
    emergency_contact: "Emergency contact: name, relationship and telephone (optional)",
    what_happened: "Please tell me briefly, in your own words, what has brought you to therapy at this time.",
    betrayal_nature: "Which experiences or behaviours are relevant to the current situation? Select any that apply.",
    betrayal_nature_other: "If you selected “Other”, please briefly describe it.",
    discovery_timing: "Approximately how long ago did your partner become aware of it?",
    partner_initial_duration: "Approximately how long did the affair or behaviour continue?",
    partner_initial_over: "Is the affair, relationship or behaviour now over?",
    current_contact: "Are you currently in contact with the other person, if there was one?",
    partner_initial_contact_details: "If there is continuing contact, please briefly explain the circumstances.",
    partner_initial_main_facts: "Does your partner know the main facts about what has happened?",
    living_arrangements: "What is the present situation between you and your partner? For example: together, living separately, separated, or unsure.",
    children: "Are there children or dependants affected by the current situation? If so, please give brief details.",
    partner_initial_feelings: "Which of the following are you experiencing at present? Select any that apply.",
    emotional_impact: "Is there anything about how you are coping emotionally or physically that you would particularly like me to know before we meet?",
    previous_therapy: "Have you previously had counselling, therapy or other psychological support? If yes, please give brief details.",
    partner_initial_current_support: "Are you currently receiving any other counselling, couples therapy or specialist support?",
    health_information: "Is there any physical or mental-health information, medication, neurodivergence, accessibility or communication need that would be helpful for me to know?",
    risk_thoughts: "Have you recently had thoughts of harming yourself, ending your life or harming someone else?",
    risk_details: "If yes or unsure, please share anything I need to know to respond safely.",
    therapy_hopes: "What would you most like help with in therapy at this stage?",
    partner_initial_goals: "You may also select any areas that feel relevant at present.",
  };

  function renderIntakeAnswers(answers, formType) {
    controls.intakeAnswers.replaceChildren();
    const labels = formType === "Partner initial intake"
      ? { ...intakeLabels, ...partnerInitialIntakeLabels }
      : intakeLabels;
    Object.entries(answers || {}).forEach(([key, value]) => {
      if (value === "" || (Array.isArray(value) && !value.length)) return;
      const item = document.createElement("div");
      item.className = "intake-answer-item";
      const heading = document.createElement("h4");
      heading.textContent = labels[key] || key.replaceAll("_", " ");
      const copy = document.createElement("p");
      copy.textContent = Array.isArray(value) ? value.join(", ") : String(value);
      item.append(heading, copy); controls.intakeAnswers.append(item);
    });
  }

  function getFullFormTemplateDefinition(intake) {
    if (!intake || intake.status !== "Completed") return null;
    // Some historical form versions were not bumped when their wording changed.
    const createdAt = Date.parse(intake.created_at || "");
    const hasCreatedAt = Number.isFinite(createdAt);
    const wasCreatedBefore = (cutoff) => hasCreatedAt && createdAt < Date.parse(cutoff);
    const genericTypes = new Set([
      "Individual",
      "Couple",
      "Betrayal trauma",
      "Relationship repair after disclosure",
    ]);

    if (genericTypes.has(intake.form_type)) {
      let fileName;
      if (intake.form_version === "2026-08-17") {
        if (!hasCreatedAt) return null;
        fileName = wasCreatedBefore("2026-08-19T16:57:01Z")
          ? "intake-response-templates/sign-intake-2026-08-17.html"
          : "intake-response-templates/sign-intake-2026-08-19.html";
      } else if (intake.form_version === "2026-08-27") {
        fileName = "intake-response-templates/sign-intake-2026-08-27.html";
      } else if (intake.form_version === "2026-09-16") {
        if (!hasCreatedAt) return null;
        fileName = wasCreatedBefore("2026-09-22T14:39:08Z")
          ? "intake-response-templates/sign-intake-2026-09-16.html"
          : "sign-intake.html";
      } else if (intake.form_version === "2026-12-06") {
        fileName = "sign-intake.html";
      } else {
        return null;
      }
      return { kind: "generic", fileName, selector: "#intake-form" };
    }

    if (intake.form_type === "Partner betrayal trauma" && intake.form_version === "2026-08-27") {
      if (!hasCreatedAt) return null;
      const originalSource = wasCreatedBefore("2026-09-16T13:40:45Z");
      return {
        kind: "partner-betrayal",
        fileName: "intake-response-templates/partner-intake-2026-09-13.html",
        selector: "#partner-intake-source",
        transformOptions: {
          convertConfirmationGlyphs: !originalSource,
          removeBlankParagraphs: !originalSource,
        },
        titleText: wasCreatedBefore("2026-09-16T14:53:55Z")
          ? "Betrayal trauma therapy initial information form"
          : "Relationship Betrayal – Partner Assessment & Reflection Form",
      };
    }

    if (intake.form_type === "Partner initial intake" && intake.form_version === "2026-09-16") {
      if (!hasCreatedAt) return null;
      const beforeTitleChange = wasCreatedBefore("2026-11-10T11:58:38Z");
      const beforeResponseUpdate = wasCreatedBefore("2026-12-07T18:01:19Z");
      return {
        kind: "partner-initial",
        fileName: beforeTitleChange
          ? "intake-response-templates/partner-initial-2026-09-16.html"
          : beforeResponseUpdate
            ? "intake-response-templates/partner-initial-2026-11-10.html"
            : "relationship-betrayal-partner-intake.html",
        selector: "#partner-intake-source",
        titleText: beforeTitleChange
          ? "Relationship Betrayal – Partner Intake Form"
          : "Healing Betrayal Trauma - Partner Intake Form",
      };
    }

    if (intake.form_type === "Partner relationship after disclosure" && intake.form_version === "2026-12-07") {
      return {
        kind: "partner-after-disclosure",
        fileName: "partner-after-disclosure-intake.html",
        selector: "#partner-after-disclosure-form",
        titleText: "Relationship repair after full disclosure",
      };
    }

    if (intake.form_type === "Impact statement") {
      let fileName;
      if (intake.form_version === "2026-08-27") {
        if (!hasCreatedAt) return null;
        fileName = wasCreatedBefore("2026-08-28T07:33:43Z")
          ? "intake-response-templates/impact-statement-2026-08-27.html"
          : "intake-response-templates/impact-statement-2026-08-28.html";
      } else if (intake.form_version === "2026-09-16") {
        fileName = "intake-response-templates/impact-statement-2026-08-28.html";
      } else {
        return null;
      }
      return { kind: "impact", fileName, selector: "main.impact-shell", titleText: "Impact Statement" };
    }

    return null;
  }

  async function loadReadOnlyIntakeSource(definition) {
    const publicBaseUrl = window.BOOKING_CONFIG?.publicClientBaseUrl || location.href;
    const response = await fetch(new URL(definition.fileName, publicBaseUrl), { cache: "no-cache" });
    if (!response.ok) throw new Error("The original intake form template could not be loaded.");
    const sourceDocument = new DOMParser().parseFromString(await response.text(), "text/html");
    const source = sourceDocument.querySelector(definition.selector);
    if (!source) throw new Error("The original intake form template is missing its questions.");
    return source;
  }

  function showReadOnlyIntakeForm(titleText, fullForm) {
    const title = document.createElement("h4");
    title.textContent = titleText;
    controls.intakeFullFormContent.replaceChildren(title, fullForm);
  }

  async function renderGenericFullForm(intake, definition) {
    const fullForm = (await loadReadOnlyIntakeSource(definition)).cloneNode(true);
    const title = window.IntakeFormTemplateUtils.configureGenericIntakeForm(fullForm, intake.form_type);
    window.IntakeFormTemplateUtils.populateReadOnlyIntakeForm(fullForm, intake);
    showReadOnlyIntakeForm(title, fullForm);
  }

  async function renderPartnerBetrayalFullForm(intake, definition) {
    const fullForm = (await loadReadOnlyIntakeSource(definition)).cloneNode(true);
    window.IntakeFormTemplateUtils.preparePartnerBetrayalSource(fullForm, definition.transformOptions);
    window.IntakeFormTemplateUtils.populateReadOnlyIntakeForm(fullForm, intake);
    showReadOnlyIntakeForm(definition.titleText, fullForm);
  }

  async function renderPartnerInitialFullForm(intake, definition) {
    const fullForm = (await loadReadOnlyIntakeSource(definition)).cloneNode(true);
    window.IntakeFormTemplateUtils.preparePartnerInitialOptions(fullForm);
    window.IntakeFormTemplateUtils.populateReadOnlyIntakeForm(fullForm, intake);
    showReadOnlyIntakeForm(definition.titleText, fullForm);
  }

  async function renderPartnerAfterDisclosureFullForm(intake, definition) {
    const fullForm = (await loadReadOnlyIntakeSource(definition)).cloneNode(true);
    window.IntakeFormTemplateUtils.populateReadOnlyIntakeForm(fullForm, intake);
    showReadOnlyIntakeForm(definition.titleText, fullForm);
  }

  async function renderImpactFullForm(intake, definition) {
    const shell = (await loadReadOnlyIntakeSource(definition)).cloneNode(true);
    shell.querySelector("#impact-loading")?.remove();
    shell.querySelector("#impact-error")?.remove();
    const fullForm = shell.querySelector("#impact-form");
    if (!fullForm) throw new Error("The original Impact Statement template is missing its questions.");
    window.IntakeFormTemplateUtils.populateImpactOptions(fullForm);
    window.IntakeFormTemplateUtils.renderImpactReflections(fullForm, intake.answers?.impact_reflections);
    fullForm.classList.add("impact-form-view");
    fullForm.querySelector(".impact-progress")?.remove();
    fullForm.querySelector("#impact-progress-copy")?.remove();
    fullForm.querySelector("#impact-message")?.remove();
    window.IntakeFormTemplateUtils.populateReadOnlyIntakeForm(fullForm, intake);
    showReadOnlyIntakeForm(definition.titleText, shell);
  }

  function resetFullIntakeView(intake) {
    controls.intakeAnswerSummary.hidden = false;
    controls.intakeFullFormView.hidden = true;
    controls.intakeFullFormContent.replaceChildren();
    controls.intakeFullFormButton.hidden = !getFullFormTemplateDefinition(intake);
  }

  async function openFullFormView(intake) {
    if (!intake || intake.status !== "Completed") return;
    const definition = getFullFormTemplateDefinition(intake);
    if (!definition) {
      controls.intakeMessage.textContent = `The complete form view is not available for saved version ${intake.form_version || "unknown"}.`;
      return;
    }
    controls.intakeFullFormButton.disabled = true;
    controls.intakeMessage.textContent = "";
    try {
      if (definition.kind === "generic") {
        await renderGenericFullForm(intake, definition);
      } else if (definition.kind === "partner-betrayal") {
        await renderPartnerBetrayalFullForm(intake, definition);
      } else if (definition.kind === "partner-initial") {
        await renderPartnerInitialFullForm(intake, definition);
      } else if (definition.kind === "partner-after-disclosure") {
        await renderPartnerAfterDisclosureFullForm(intake, definition);
      } else if (definition.kind === "impact") {
        await renderImpactFullForm(intake, definition);
      }
      controls.intakeAnswerSummary.hidden = true;
      controls.intakeFullFormView.hidden = false;
      controls.intakeFullFormButton.hidden = true;
    } catch (error) {
      controls.intakeMessage.textContent = `The complete form view could not be loaded. ${error.message}`;
    } finally {
      controls.intakeFullFormButton.disabled = false;
    }
  }

  function showIntake(intake) {
    currentIntake = intake || null;
    resetFullIntakeView(currentIntake);
    const exists = Boolean(intake);
    controls.intakeLinkPanel.hidden = !exists;
    controls.createIntakeButton.hidden = exists;
    controls.intakeFormTypeField.hidden = exists;
    controls.cancelIntakeButton.hidden = !exists || intake.status === "Completed";
    controls.intakeResponsePanel.hidden = !exists || intake.status !== "Completed";
    if (!exists) { controls.intakeStatus.textContent = "No active intake link of this form type has been created yet."; return; }
    const url = intakeSigningUrl(intake.access_token, intake.form_type);
    controls.intakeSigningLink.value = url;
    document.querySelector("#open-intake-link").href = url;
    const firstName = intakeClient.first_name || "there";
    const formLabel = intake.form_type === "Impact statement" ? "Impact Statement" : intake.form_type === "Partner initial intake" ? "Healing Betrayal Trauma - Partner Intake Form" : intake.form_type === "Partner betrayal trauma" ? "Relationship Betrayal – Partner Assessment & Reflection Form" : intake.form_type === "Partner relationship after disclosure" ? "Relationship repair after full disclosure" : intake.form_type === "Relationship repair after disclosure" ? "Relationship repair after full disclosure for the betrayed partner" : intake.form_type === "Betrayal trauma" ? "betrayal trauma therapy intake form" : "therapy intake form";
    const text = `Hi ${firstName}, here is your private ${formLabel} to complete: ${url}`;
    document.querySelector("#whatsapp-intake-link").href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    const statusLabel = intake.form_type === "Partner initial intake"
      ? "Healing Betrayal Trauma - Partner Intake Form"
      : intake.form_type === "Partner betrayal trauma"
        ? "Relationship Betrayal – Partner Assessment & Reflection Form"
        : intake.form_type === "Relationship repair after disclosure"
          ? "Relationship repair after full disclosure for the betrayed partner"
          : intake.form_type === "Partner relationship after disclosure"
            ? "Relationship repair after full disclosure"
              : `${intake.form_type}${intake.form_type === "Impact statement" ? "" : " intake"}`;
    controls.intakeStatus.textContent = `${statusLabel} · ${intake.status}`;
    if (intake.status === "Completed") {
      const signedDate = intake.signed_at ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(new Date(intake.signed_at)) : "date unavailable";
      controls.intakeSignedBy.textContent = `Electronically signed by ${intake.signer_name || "client"} on ${signedDate}.`;
      renderIntakeAnswers(intake.answers, intake.form_type);
    }
  }

  async function openIntakeManager(client, requestedType = null) {
    intakeClient = client; controls.intakeMessage.textContent = "";
    existingIntakeReferences = [];
    controls.intakeOtherCompletedForms.hidden = true;
    controls.intakeOtherCompletedFormsSelect.replaceChildren(new Option("Choose a saved form", ""));
    controls.openSavedIntakeButton.disabled = true;
    intakeManagerType = requestedType;
    const specialities = Array.isArray(client.specialities) ? client.specialities : [];
    controls.intakeFormType.value = requestedType || (specialities.includes("Betrayal trauma") ? "Betrayal trauma" : "Individual");
    const documentLabel = requestedType === "Impact statement" ? "Impact Statement" : requestedType === "Partner initial intake" ? "Healing Betrayal Trauma - Partner Intake Form" : requestedType === "Partner betrayal trauma" ? "Relationship Betrayal – Partner Assessment & Reflection Form" : requestedType === "Partner relationship after disclosure" ? "Relationship repair after full disclosure" : requestedType === "Relationship repair after disclosure" ? "Relationship repair after full disclosure for the betrayed partner" : requestedType === "Betrayal trauma" ? "Betrayal trauma intake" : requestedType === "Individual" ? "General intake" : "Intake form";
    controls.intakeDialogTitle.textContent = `${documentLabel} · ${clientNames(client)}`; showIntake(null);
    controls.intakeFormTypeField.hidden = requestedType === "Impact statement";
    controls.intakeDialog.showModal();
    let query = supabaseClient.from("client_intake_forms")
      .select("id,form_type,form_version,access_token,status,answers,signer_name,signed_at,created_at")
      .eq("client_id", client.id).neq("status", "Cancelled")
      .order("created_at", { ascending: false }).limit(1);
    query = requestedType ? query.eq("form_type", requestedType) : query.neq("form_type", "Impact statement");
    const { data: rows, error } = await query;
    const data = rows?.[0] || null;
    if (error) {
      controls.intakeMessage.textContent = error.message.includes("client_intake_forms")
        ? "The one-time intake setup has not been run in Supabase yet."
        : "The intake status could not be loaded.";
      return;
    }
    showIntake(data);
    if (requestedType && data?.status !== "Completed") {
      const { data: savedRows, error: savedError } = await supabaseClient
        .from("client_intake_forms")
        .select("id,form_type,form_version,status,signed_at,created_at")
        .eq("client_id", client.id)
        .eq("status", "Completed")
        .neq("form_type", requestedType)
        .order("created_at", { ascending: false })
        .limit(25);
      if (savedError) {
        controls.intakeMessage.textContent = "Other completed forms could not be listed.";
        return;
      }
      existingIntakeReferences = savedRows || [];
      if (existingIntakeReferences.length) {
        controls.intakeOtherCompletedFormsNote.textContent =
          `No completed form of the selected type was found. There ${existingIntakeReferences.length === 1 ? "is" : "are"} other completed form${existingIntakeReferences.length === 1 ? "" : "s"} saved for ${clientNames(client)}.`;
        for (const savedIntake of existingIntakeReferences) {
          const option = document.createElement("option");
          option.value = savedIntake.id;
          const date = savedIntake.signed_at || savedIntake.created_at;
          const dateLabel = date
            ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(date))
            : "date unavailable";
          option.textContent = `${intakeFormDisplayName(savedIntake.form_type)} · completed ${dateLabel}`;
          controls.intakeOtherCompletedFormsSelect.append(option);
        }
        controls.intakeOtherCompletedForms.hidden = false;
      } else {
        controls.intakeStatus.textContent = "No active link or completed intake was found on this client record. If you saw answers previously, they may be saved under a different client record.";
      }
    }
    if (data?.status === "Completed") await openFullFormView(data);
  }

  async function createIntakeLink() {
    if (!intakeClient) return;
    controls.createIntakeButton.disabled = true; controls.intakeMessage.textContent = "Creating the private form link…";
    const formType = intakeManagerType || controls.intakeFormType.value;
    const { data, error } = await supabaseClient.from("client_intake_forms").insert({
      client_id: intakeClient.id, form_type: formType,
      form_version: formType === "Partner relationship after disclosure" ? "2026-12-07" : formType === "Relationship repair after disclosure" ? "2026-12-06" : "2026-09-16",
      created_by: admin.user.id,
    }).select("id,form_type,form_version,access_token,status,answers,signer_name,signed_at,created_at").single();
    if (error) controls.intakeMessage.textContent = "The link could not be created. " + error.message;
    else {
      if ((intakeManagerType || controls.intakeFormType.value) !== "Impact statement") {
        await supabaseClient.from("clients").update({ intake_status: "Sent", intake_completed_date: null }).eq("id", intakeClient.id);
        intakeClient.intake_status = "Sent"; intakeClient.intake_completed_date = null;
      }
      showIntake(data); controls.intakeMessage.textContent = "The private intake link is ready to test or send."; renderClients();
    }
    controls.createIntakeButton.disabled = false;
  }

  async function cancelIntakeLink() {
    if (!currentIntake || !window.confirm("Cancel this intake link? It will stop working immediately.")) return;
    const { error } = await supabaseClient.from("client_intake_forms").update({ status: "Cancelled", updated_at: new Date().toISOString() }).eq("id", currentIntake.id);
    if (error) { controls.intakeMessage.textContent = "The link could not be cancelled."; return; }
    if (currentIntake.form_type !== "Impact statement") {
      await supabaseClient.from("clients").update({ intake_status: "Not sent", intake_completed_date: null }).eq("id", intakeClient.id);
      intakeClient.intake_status = "Not sent";
    }
    showIntake(null); renderClients();
    controls.intakeMessage.textContent = "The old link has been cancelled. You can create a new one.";
  }

  function updateCounts() {
    const formerCount = clients.filter((client) => client.status === "Former").length;
    const personKeys = (client) => client.record_type === "Individual"
      ? [client.id]
      : [
          client.partner_one_client_id || `couple:${client.id}:one`,
          client.partner_two_client_id || `couple:${client.id}:two`,
        ];
    const countPeople = (rows) => new Set(rows.flatMap(personKeys)).size;
    counts.all.textContent = String(countPeople(clients));
    counts.active.textContent = String(
      countPeople(clients.filter((client) => client.status === "Active")),
    );
    counts.paused.textContent = String(
      countPeople(clients.filter((client) => client.status === "Paused")),
    );
    counts.individuals.textContent = String(
      clients.filter((client) => client.record_type === "Individual").length,
    );
    counts.couples.textContent = String(
      clients.filter((client) => client.record_type === "Couple").length,
    );
    counts.weekly.textContent = String(
      clients.filter((client) => client.session_frequency === "Weekly").length,
    );
    counts.fortnightly.textContent = String(
      clients.filter((client) => client.session_frequency === "Fortnightly")
        .length,
    );
    counts.otherFrequency.textContent = String(
      clients.filter(
        (client) =>
          !["Weekly", "Fortnightly"].includes(client.session_frequency),
      ).length,
    );
    controls.formerClientsButton.textContent = `Former clients (${formerCount})`;
  }

  function renderClients() {
    const query = controls.search.value.trim().toLowerCase();
    const status = controls.statusFilter.value;
    const type = controls.typeFilter.value;
    const support = controls.supportFilter.value;
    const frequency = controls.frequencyFilter.value;
    const filteredClients = clients.filter((client) => {
      const frequencyMatches =
        !frequency ||
        client.session_frequency === frequency ||
        (frequency === "Other" &&
          !["Weekly", "Fortnightly"].includes(client.session_frequency));
      return (
        (!query || normalisedSearchText(client).includes(query)) &&
        (status ? client.status === status : client.status !== "Former") &&
        (!type || client.record_type === type) &&
        (!support || (client.specialities || []).includes(support)) &&
        frequencyMatches
      );
    });

    controls.tableBody.replaceChildren(
      ...filteredClients.map(renderClientRow),
    );
    controls.loading.hidden = true;
    controls.empty.hidden = filteredClients.length > 0;
    controls.tableWrap.hidden = filteredClients.length === 0;
    controls.empty.textContent =
      clients.length === 0
        ? "No client records yet. Use Add client to create the first one."
        : "No clients match these filters.";
    const showingFormer = status === "Former";
    controls.formerClientsButton.setAttribute("aria-pressed", String(showingFormer));
    controls.formerClientsButton.classList.toggle("is-active", showingFormer);
    updateCounts();
  }

  async function loadClients() {
    controls.loading.hidden = false;
    controls.empty.hidden = true;
    controls.tableWrap.hidden = true;
    controls.message.textContent = "";

    const { data, error } = await supabaseClient
      .from("clients")
      .select(selectedColumns)
      .order("first_name", { ascending: true })
      .order("surname", { ascending: true });

    if (error) {
      controls.loading.hidden = true;
      controls.message.textContent =
        "Client records could not be loaded. Please sign out and try again.";
      console.error(error);
      return;
    }

    clients = data || [];
    // Share only the chooser fields with other authenticated admin pages in
    // this browser tab. The browser clears sessionStorage when the tab closes.
    window.sessionStorage.setItem("admin-client-chooser", JSON.stringify(
      clients.map(({ id, first_name, surname, second_first_name, second_surname, status }) => ({
        id, first_name, surname, second_first_name, second_surname, status,
      })),
    ));
    sortClientsAlphabetically();
    renderClients();
  }

  function updateConditionalFields() {
    const isCouple = controls.form.elements.recordType.value === "Couple";
    controls.secondPersonFields.hidden = !isCouple;
    controls.linkedPartnerFields.hidden = !isCouple;
    controls.coupleIndividualFees.hidden = !isCouple;
    controls.firstPersonLegend.textContent = isCouple
      ? "First person in couple"
      : "Individual";
    controls.agreedFeeLabel.textContent = isCouple
      ? "Online fee for the couple (£)"
      : "Online fee per session (£)";
    controls.form.elements.secondFirstName.required = isCouple;
    controls.form.elements.secondSurname.required = isCouple;

    const contractSigned =
      controls.form.elements.contractStatus.value === "Signed";
    controls.contractDateField.hidden = !contractSigned;
    controls.form.elements.contractSignedDate.required = contractSigned;
    if (!contractSigned) controls.form.elements.contractSignedDate.value = "";

    const intakeCompleted =
      controls.form.elements.intakeStatus.value === "Completed";
    controls.intakeDateField.hidden = !intakeCompleted;
    controls.form.elements.intakeCompletedDate.required = intakeCompleted;
    if (!intakeCompleted) controls.form.elements.intakeCompletedDate.value = "";

    controls.specialityOtherField.hidden =
      !controls.specialityOtherToggle.checked;
    controls.form.elements.specialityOther.required =
      controls.specialityOtherToggle.checked;
    if (!controls.specialityOtherToggle.checked) {
      controls.form.elements.specialityOther.value = "";
    }
  }

  function setFormValue(name, value) {
    const field = controls.form.elements[name];
    if (field) field.value = value || "";
  }

  function populateLinkedPartnerChoices(client = null) {
    const individualClients = clients.filter((item) =>
      item.record_type === "Individual" && item.id !== client?.id,
    );
    ["partnerOneClientId", "partnerTwoClientId"].forEach((name) => {
      const select = controls.form.elements[name];
      select.replaceChildren(new Option("Not linked", ""));
      individualClients.forEach((item) => {
        select.add(new Option(`${clientNames(item)} (${item.status})`, item.id));
      });
    });
  }

  function copyLinkedPerson(clientId, position) {
    const source = clients.find((client) => client.id === clientId);
    if (!source) return;
    const first = position === "first";
    setFormValue(first ? "firstName" : "secondFirstName", source.first_name);
    setFormValue(first ? "surname" : "secondSurname", source.surname);
    setFormValue(first ? "email" : "secondEmail", source.email);
    setFormValue(first ? "phone" : "secondPhone", source.phone);
    if (first) {
      setFormValue("clientTimeZone", source.client_time_zone || "Europe/London");
      setFormValue("bankPaymentName", source.bank_payment_name);
    }
  }

  function openClientEditor(client = null) {
    controls.form.reset();
    controls.formMessage.textContent = "";
    editingClientId = client?.id || null;
    controls.dialogTitle.textContent = client ? "Edit client" : "Add client";
    controls.deleteButton.hidden = !client;
    populateLinkedPartnerChoices(client);

    if (client) {
      const typeInput = controls.form.querySelector(
        `[name='recordType'][value='${client.record_type}']`,
      );
      if (typeInput) typeInput.checked = true;
      setFormValue("firstName", client.first_name);
      setFormValue("surname", client.surname);
      setFormValue("email", client.email);
      setFormValue("phone", client.phone);
      setFormValue("bankPaymentName", client.bank_payment_name);
      setFormValue("secondFirstName", client.second_first_name);
      setFormValue("secondSurname", client.second_surname);
      setFormValue("secondEmail", client.second_email);
      setFormValue("secondPhone", client.second_phone);
      setFormValue("partnerOneClientId", client.partner_one_client_id);
      setFormValue("partnerTwoClientId", client.partner_two_client_id);
      setFormValue("contractStatus", client.contract_status);
      setFormValue("contractSignedDate", client.contract_signed_date);
      setFormValue("intakeStatus", client.intake_status);
      setFormValue("intakeCompletedDate", client.intake_completed_date);
      setFormValue("specialityOther", client.speciality_other);
      setFormValue("sessionFrequency", client.session_frequency);
      setFormValue("preferredFormat", client.preferred_format);
      setFormValue("clientTimeZone", client.client_time_zone || "Europe/London");
      setFormValue("frequencyNotes", client.frequency_notes);
      setFormValue(
        "agreedOnlineFee",
        client.agreed_online_fee_gbp ?? client.agreed_session_fee_gbp,
      );
      setFormValue(
        "agreedInPersonFee",
        client.agreed_in_person_fee_gbp ?? client.agreed_session_fee_gbp,
      );
      setFormValue("coupleIndividualOnlineFee", client.couple_individual_online_fee_gbp);
      setFormValue("coupleIndividualInPersonFee", client.couple_individual_in_person_fee_gbp);
      setFormValue("feeArrangement", client.fee_arrangement);
      setFormValue("feeNotes", client.fee_notes);
      setFormValue("status", client.status);
      controls.form
        .querySelectorAll("[name='specialities']")
        .forEach((checkbox) => {
          checkbox.checked = (client.specialities || []).includes(checkbox.value);
        });
    }

    updateConditionalFields();
    controls.dialog.showModal();
    window.setTimeout(() => controls.form.elements.firstName.focus(), 0);
  }

  function clientPayload() {
    const formData = new FormData(controls.form);
    const specialities = formData.getAll("specialities");
    const isCouple = formData.get("recordType") === "Couple";
    const feeArrangement = formData.get("feeArrangement");
    const onlineFeeInput = String(formData.get("agreedOnlineFee") || "").trim();
    const inPersonFeeInput =
      String(formData.get("agreedInPersonFee") || "").trim();
    const individualOnlineFeeInput =
      String(formData.get("coupleIndividualOnlineFee") || "").trim();
    const individualInPersonFeeInput =
      String(formData.get("coupleIndividualInPersonFee") || "").trim();

    return {
      record_type: formData.get("recordType"),
      partner_one_client_id: isCouple
        ? formData.get("partnerOneClientId") || null
        : null,
      partner_two_client_id: isCouple
        ? formData.get("partnerTwoClientId") || null
        : null,
      status: formData.get("status"),
      first_name: String(formData.get("firstName") || "").trim(),
      surname: String(formData.get("surname") || "").trim(),
      email: String(formData.get("email") || "").trim() || null,
      phone: String(formData.get("phone") || "").trim() || null,
      bank_payment_name:
        String(formData.get("bankPaymentName") || "").trim() || null,
      second_first_name: isCouple
        ? String(formData.get("secondFirstName") || "").trim()
        : null,
      second_surname: isCouple
        ? String(formData.get("secondSurname") || "").trim()
        : null,
      second_email: isCouple
        ? String(formData.get("secondEmail") || "").trim() || null
        : null,
      second_phone: isCouple
        ? String(formData.get("secondPhone") || "").trim() || null
        : null,
      contract_status: formData.get("contractStatus"),
      contract_signed_date: formData.get("contractSignedDate") || null,
      intake_status: formData.get("intakeStatus"),
      intake_completed_date: formData.get("intakeCompletedDate") || null,
      specialities,
      speciality_other:
        String(formData.get("specialityOther") || "").trim() || null,
      session_frequency: formData.get("sessionFrequency"),
      frequency_notes:
        String(formData.get("frequencyNotes") || "").trim() || null,
      preferred_format: formData.get("preferredFormat"),
      client_time_zone: formData.get("clientTimeZone") || "Europe/London",
      agreed_online_fee_gbp:
        feeArrangement === "Complimentary"
          ? 0
          : onlineFeeInput
            ? Number(onlineFeeInput)
            : null,
      agreed_in_person_fee_gbp:
        feeArrangement === "Complimentary"
          ? 0
          : inPersonFeeInput
            ? Number(inPersonFeeInput)
            : null,
      couple_individual_online_fee_gbp:
        isCouple && feeArrangement !== "Complimentary" && individualOnlineFeeInput
          ? Number(individualOnlineFeeInput)
          : isCouple && feeArrangement === "Complimentary" ? 0 : null,
      couple_individual_in_person_fee_gbp:
        isCouple && feeArrangement !== "Complimentary" && individualInPersonFeeInput
          ? Number(individualInPersonFeeInput)
          : isCouple && feeArrangement === "Complimentary" ? 0 : null,
      fee_arrangement: feeArrangement,
      fee_notes: String(formData.get("feeNotes") || "").trim() || null,
    };
  }

  controls.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!controls.form.reportValidity()) return;

    if (
      controls.form.elements.partnerOneClientId.value &&
      controls.form.elements.partnerOneClientId.value === controls.form.elements.partnerTwoClientId.value
    ) {
      controls.formMessage.textContent = "Please choose two different individual records.";
      return;
    }

    controls.saveButton.disabled = true;
    controls.saveButton.textContent = "Saving...";
    controls.formMessage.textContent = "";

    try {
      const payload = clientPayload();
      const query = editingClientId
        ? supabaseClient
            .from("clients")
            .update(payload)
            .eq("id", editingClientId)
        : supabaseClient.from("clients").insert(payload);
      const { data, error } = await query
        .select(selectedColumns)
        .single();

      if (error) throw error;

      if (editingClientId) {
        clients = clients.map((client) =>
          client.id === editingClientId ? data : client,
        );
      } else {
        clients.push(data);
      }

      sortClientsAlphabetically();
      controls.dialog.close();
      controls.message.textContent = editingClientId
        ? "Client record updated."
        : "Client record added.";
      renderClients();
    } catch (error) {
      controls.formMessage.textContent =
        "The client record could not be saved. Please check the fields and try again.";
      console.error(error);
    } finally {
      controls.saveButton.disabled = false;
      controls.saveButton.textContent = "Save client";
    }
  });

  controls.deleteButton.addEventListener("click", async () => {
    const client = clients.find((item) => item.id === editingClientId);
    if (!client) {
      window.alert("This client record could not be found. Please close the box, refresh the page and try again.");
      return;
    }
    const name = clientNames(client);
    const confirmed = window.confirm(
      `Permanently delete ${name}?\n\nOnly continue if this is the duplicate record. This cannot be undone.`,
    );
    if (!confirmed) return;
    controls.deleteButton.disabled = true;
    controls.deleteButton.textContent = "Deleting...";
    controls.formMessage.textContent = "";
    try {
      const { error } = await supabaseClient
        .from("clients")
        .delete()
        .eq("id", client.id);
      if (error) throw error;
      clients = clients.filter((item) => item.id !== client.id);
      controls.dialog.close();
      controls.message.textContent = `${name} was deleted.`;
      renderClients();
    } catch (error) {
      controls.deleteButton.disabled = false;
      controls.deleteButton.textContent = "Delete client";
      controls.formMessage.textContent =
        "This client could not be deleted, usually because sessions, notes or payments are attached to this record.";
      console.error("Client deletion failed.", error);
      window.alert(
        `${name} could not be deleted because this record appears to have sessions, notes or payments attached. No information has been removed.`,
      );
    }
  });

  controls.addButton.addEventListener("click", () => openClientEditor());
  controls.formerClientsButton.addEventListener("click", () => {
    const showingFormer = controls.statusFilter.value === "Former";
    controls.statusFilter.value = showingFormer ? "" : "Former";
    renderClients();
  });
  document.querySelector("#close-client-dialog").addEventListener(
    "click",
    () => controls.dialog.close(),
  );
  document.querySelector("#cancel-client").addEventListener(
    "click",
    () => controls.dialog.close(),
  );
  controls.dialog.addEventListener("click", (event) => {
    if (event.target === controls.dialog) controls.dialog.close();
  });
  document.querySelector("#close-contract-dialog").addEventListener("click", () => controls.contractDialog.close());
  controls.contractDialog.addEventListener("click", (event) => {
    if (event.target === controls.contractDialog) controls.contractDialog.close();
  });
  controls.createContractButton.addEventListener("click", createContractLink);
  controls.cancelContractButton.addEventListener("click", cancelContractLink);
  document.querySelector("#copy-contract-link").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(controls.contractSigningLink.value);
      controls.contractMessage.textContent = "Signing link copied. You can now paste it into WhatsApp or an email.";
    } catch (_) {
      controls.contractSigningLink.select();
      controls.contractMessage.textContent = "The link is selected. Press Command and C to copy it.";
    }
  });
  document.querySelector("#close-intake-dialog").addEventListener("click", () => controls.intakeDialog.close());
  controls.intakeDialog.addEventListener("click", (event) => { if (event.target === controls.intakeDialog) controls.intakeDialog.close(); });
  controls.intakeOtherCompletedFormsSelect.addEventListener("change", () => {
    controls.openSavedIntakeButton.disabled = !controls.intakeOtherCompletedFormsSelect.value;
  });
  controls.openSavedIntakeButton.addEventListener("click", async () => {
    const savedId = controls.intakeOtherCompletedFormsSelect.value;
    if (!savedId || !intakeClient) return;
    controls.openSavedIntakeButton.disabled = true;
    controls.intakeMessage.textContent = "Loading the saved form…";
    try {
      const { data, error } = await supabaseClient
        .from("client_intake_forms")
        .select("id,form_type,form_version,access_token,status,answers,signer_name,signed_at,created_at")
        .eq("id", savedId)
        .eq("client_id", intakeClient.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        controls.intakeMessage.textContent = "That saved form could not be found on this client record.";
        return;
      }
      intakeManagerType = data.form_type;
      controls.intakeFormType.value = data.form_type;
      controls.intakeOtherCompletedForms.hidden = true;
      showIntake(data);
      await openFullFormView(data);
    } catch (error) {
      controls.intakeMessage.textContent = `The saved form could not be loaded. ${error.message}`;
    } finally {
      controls.openSavedIntakeButton.disabled = false;
    }
  });
  controls.intakeFullFormButton.addEventListener("click", async () => {
    await openFullFormView(currentIntake);
  });
  controls.intakeFullFormBackButton.addEventListener("click", () => {
    controls.intakeAnswerSummary.hidden = false;
    controls.intakeFullFormView.hidden = true;
    controls.intakeFullFormButton.hidden = false;
    controls.intakeMessage.textContent = "";
  });
  controls.createIntakeButton.addEventListener("click", createIntakeLink);
  controls.cancelIntakeButton.addEventListener("click", cancelIntakeLink);
  document.querySelector("#copy-intake-link").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(controls.intakeSigningLink.value);
      controls.intakeMessage.textContent = `${currentIntake?.form_type === "Impact statement" ? "Impact Statement" : "Intake"} link copied. You can now paste it into WhatsApp or an email.`;
    } catch (_) {
      controls.intakeSigningLink.select();
      controls.intakeMessage.textContent = "The link is selected. Press Command and C to copy it.";
    }
  });
  controls.form
    .querySelectorAll(
      "[name='recordType'], [name='contractStatus'], [name='intakeStatus'], #speciality-other-toggle",
    )
    .forEach((field) => {
      field.addEventListener("change", updateConditionalFields);
    });
  controls.form.elements.partnerOneClientId.addEventListener("change", (event) => {
    copyLinkedPerson(event.target.value, "first");
  });
  controls.form.elements.partnerTwoClientId.addEventListener("change", (event) => {
    copyLinkedPerson(event.target.value, "second");
  });
  [
    controls.search,
    controls.statusFilter,
    controls.typeFilter,
    controls.supportFilter,
    controls.frequencyFilter,
  ].forEach(
    (field) => {
      field.addEventListener("input", renderClients);
      field.addEventListener("change", renderClients);
    },
  );

  loadClients();
})();
