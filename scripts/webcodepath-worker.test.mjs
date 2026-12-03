import test from "node:test";
import assert from "node:assert/strict";
import { parseLearningOutput } from "../app/webcodepath-worker.js";

test("worker accepts complete JSON learning packages", () => {
  const value = parseLearningOutput(JSON.stringify({
    title: "Intro to JavaScript",
    summary: "A source-grounded overview.",
    objectives: ["Explain variables"],
    concepts: [{ name: "Variable", explanation: "A named value." }],
    lesson: "## Variables",
    practice: [{ task: "Declare a variable", expectedOutcome: "A value is stored", hints: [] }],
    quiz: [{ question: "What stores a value?", options: ["Variable", "Loop"], answerIndex: 0, explanation: "A variable." }],
    uncertainties: []
  }));
  assert.equal(value.title, "Intro to JavaScript");
});

test("worker rejects incomplete or malformed model output", () => {
  assert.throws(() => parseLearningOutput("not json"), /model_output_not_json/);
  assert.throws(() => parseLearningOutput(JSON.stringify({ title: "Incomplete" })), /model_output_missing_objectives/);
});
