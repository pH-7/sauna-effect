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
    method &&
    typeof method.id === "string" &&
    typeof method.name === "string" &&
    method.name.trim() &&
    Array.isArray(method.steps) &&
    method.steps.length >= 1
  );
}
