const WORD_BANKS = {
  observe: ["Notice", "Map", "Listen", "Name", "Trace"],
  act: ["Try", "Shape", "Practice", "Make", "Move"],
  adapt: ["Review", "Cool", "Tune", "Keep", "Evolve"],
};

const STOP_WORDS = new Set([
  "about", "after", "again", "being", "could", "from", "have", "into",
  "more", "that", "their", "there", "these", "they", "this", "through",
  "want", "what", "when", "where", "which", "while", "with", "would",
  "your", "better", "improve", "improving", "begin", "create", "make",
]);

export function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "untitled-method";
}

export function extractTheme(text) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));

  return words[0] || "change";
}

export function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function withoutTerminalPunctuation(value) {
  return value.trim().replace(/[.!?]+$/, "");
}

export function makeMethod(input, now = new Date()) {
  const theme = extractTheme(`${input.shift} ${input.friction}`);
  const seed = [...theme].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const pick = (bank, offset) => WORD_BANKS[bank][(seed + offset) % WORD_BANKS[bank].length];
  const name = input.name?.trim() || `${titleCase(theme)} Method`;
  const friction = withoutTerminalPunctuation(input.friction);
  const shift = withoutTerminalPunctuation(input.shift);
  const context = withoutTerminalPunctuation(input.context);
  const cadence = input.cadence || "one week";
  const constraint = input.constraints?.trim() || "Keep the experiment small enough to repeat.";
  const signal = input.signal?.trim() || "I can point to a concrete change in what I did, felt, or made.";

  return {
    id: input.id || `${slugify(name)}-${now.getTime()}`,
    name,
    promise: input.shift.trim(),
    context: input.context.trim(),
    friction: input.friction.trim(),
    constraints: constraint,
    cadence,
    signal,
    createdAt: input.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
    status: input.status || "experiment",
    steps: [
      {
        name: pick("observe", 0),
        instruction: `For ${cadence}, notice when “${friction}” appears. Record the moment without fixing it yet.`,
        question: "What is actually happening, before my explanation of it?",
      },
      {
        name: pick("act", 1),
        instruction: `Choose one reversible action that moves toward this shift: “${shift}”. Use this context: ${context}.`,
        question: "What is the smallest honest experiment I can run now?",
      },
      {
        name: pick("adapt", 2),
        instruction: `Review the evidence. Keep what helped, alter what resisted reality, and remove what became ritual without value.`,
        question: `Did this work? Look for: ${signal}`,
      },
    ],
  };
}

const CONNECTION_FIELDS = ["source", "target", "mechanism", "limit", "action", "stopRule"];
const hasText = (value) => typeof value === "string" && value.trim().length > 0;

export function validateConnection(connection) {
  return Boolean(connection && !Array.isArray(connection)
    && CONNECTION_FIELDS.every((field) => hasText(connection[field])));
}

export function makeConnectionMethod(input, now = new Date()) {
  if (!validateConnection(input.connection)
    || !["friction", "shift", "context", "signal"].every((field) => hasText(input[field]))) {
    throw new TypeError("A connection needs a mechanism, a limit, an action, a stop condition, and evidence to observe.");
  }
  const connection = Object.fromEntries(CONNECTION_FIELDS.map((field) => [field, input.connection[field].trim()]));
  const method = makeMethod({ ...input, name: input.name?.trim() || `The ${titleCase(connection.source)} Method` }, now);
  return {
    ...method,
    connection,
    steps: [
      {
        name: "Notice",
        instruction: `Before changing anything, record one ordinary attempt when “${withoutTerminalPunctuation(method.friction)}” appears. Use this setting: ${method.context}. Record the same signal you will use during the experiment: ${method.signal}`,
        question: "What is my starting point, and what important differences could make the comparison unfair?",
      },
      {
        name: "Try",
        instruction: `For ${method.cadence}, try this action: ${connection.action} Use this setting: ${method.context}. Respect this boundary: ${method.constraints}`,
        question: `Does this action actually borrow the mechanism? ${connection.mechanism}`,
      },
      {
        name: "Adapt",
        instruction: `Compare what happened with the ordinary attempt. Look for: ${method.signal} Stop or revise when: ${connection.stopRule} Keep, change, or retire the method; a personal observation is not proof of causation.`,
        question: `Where might this analogy mislead me? ${connection.limit}`,
      },
    ],
  };
}

export function methodToMarkdown(method, index) {
  const number = index ? `${index}. ` : "";
  const steps = method.steps
    .map((step, stepIndex) => [
      `### ${stepIndex + 1}. ${step.name}`,
      "",
      step.instruction,
      "",
      `**Reflection:** ${step.question}`,
    ].join("\n"))
    .join("\n\n");

  return [
    `## ${number}${method.name}`,
    "",
    method.promise,
    "",
    `**Use it when:** ${method.context}`,
    "",
    `**It works on:** ${method.friction}`,
    "",
    `**Boundary:** ${method.constraints}`,
    "",
    `**Rhythm:** ${method.cadence}`,
    "",
    ...(method.connection ? [
      "### Unexpected connection",
      "",
      `**Analogy:** ${method.connection.source} ↔ ${method.connection.target}`,
      "",
      `**Shared mechanism:** ${method.connection.mechanism}`,
      "",
      `**Where it breaks:** ${method.connection.limit}`,
      "",
      `**Action to test:** ${method.connection.action}`,
      "",
      `**Stop or revise when:** ${method.connection.stopRule}`,
      "",
      "*An analogy is a prompt to test, not evidence of a correlation or a proven method.*",
      "",
    ] : []),
    steps,
    "",
    `**Evidence to look for:** ${method.signal}`,
  ].join("\n");
}

export function compileBook({ title, subtitle, methods, generatedAt = new Date() }) {
  const contents = methods
    .map((method, index) => `${index + 1}. [${method.name}](#${slugify(`${index + 1}-${method.name}`)})`)
    .join("\n");
  const chapters = methods.map((method, index) => methodToMarkdown(method, index + 1)).join("\n\n---\n\n");

  return [
    `# ${title.trim() || "A Book of Methods"}`,
    "",
    subtitle.trim() || "Small, testable ways to change how we live.",
    "",
    `*Compiled ${generatedAt.toLocaleDateString("en-GB", { dateStyle: "long" })}*`,
    "",
    "> A method is a temporary structure for paying better attention. Use it, test it, change it.",
    "",
    "## Contents",
    "",
    contents,
    "",
    "---",
    "",
    chapters,
    "",
    "---",
    "",
    "## Revision note",
    "",
    "No method is an identity. Keep the evidence, revise the method, and remain free to become someone new.",
    "",
  ].join("\n");
}

export function validateMethod(method) {
  return Boolean(
    method && !Array.isArray(method) &&
    ["id", "name", "promise", "context", "friction", "constraints", "cadence", "signal", "status"]
      .every((field) => hasText(method[field])) &&
    Array.isArray(method.steps) &&
    method.steps.length >= 1 &&
    method.steps.every((step) => step && ["name", "instruction", "question"].every((field) => hasText(step[field]))) &&
    (method.connection === undefined || validateConnection(method.connection))
  );
}

export function parseLibrary(data) {
  const entries = Array.isArray(data) ? data : data?.methods;
  if ((!Array.isArray(data) && data?.version !== undefined && data.version !== 1)
    || !Array.isArray(entries) || !entries.every(validateMethod)) {
    throw new TypeError("Use a v1 library with complete methods; nothing was imported.");
  }
  return entries;
}
