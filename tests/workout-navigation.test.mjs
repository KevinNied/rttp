import assert from "node:assert/strict";
import test from "node:test";

import {
  applyWorkoutJump,
  nextWorkoutStepIndex,
  planWorkoutJump,
} from "../src/domain/workout/workout-navigation.ts";

const step = (id, round, sectionId = "main", sectionKind = "sequential") => ({
  id, stepId: `workout-${id}-${round}`, name: id.toUpperCase(),
  sectionId, sectionKind, sectionName: sectionId, sectionIndex: 0,
  round, rondas: 2, posicion: 0, ejerciciosEnRonda: 3,
  sets: 2, minReps: 8, maxReps: 12, weight: 20, restSeconds: 30,
});
const sequential = [step("a", 1), step("a", 2), step("b", 1), step("b", 2), step("c", 1), step("c", 2)];
const rounds = [step("a", 1), step("b", 1), step("c", 1), step("a", 2), step("b", 2), step("c", 2)]
  .map(item => ({ ...item, sectionKind: "rounds" }));
const target = (exerciseId, sectionId = "main") => ({ kind: "exercise", sectionId, exerciseId });
const record = (patch = {}) => ({ weight: 27.5, reps: 12, completed: false, skipped: false, ...patch });

test("forward exercise jumps include remaining current sets but never completed or omitted sets", () => {
  const records = {
    "workout-a-1": record({ completed: true }),
    "workout-b-1": record({ skipped: true }),
  };
  const plan = planWorkoutJump(sequential, records, 1, target("c"));
  assert.equal(plan.destination.stepId, "workout-c-1");
  assert.equal(plan.destinationIndex, 4);
  assert.deepEqual(plan.passedPendingSteps.map(item => item.stepId), ["workout-a-2", "workout-b-2"]);
});

test("destination is the first unresolved set, including deferred sets, rather than always set one", () => {
  const records = {
    "workout-b-1": record({ completed: true }),
    "workout-b-2": record({ deferred: true }),
  };
  const plan = planWorkoutJump(sequential, records, 0, target("b"));
  assert.equal(plan.destination.stepId, "workout-b-2");
});

test("backward and same-step jumps never classify intervening pending sets", () => {
  for (const activeIndex of [2, 4]) {
    const plan = planWorkoutJump(sequential, {}, activeIndex, target("b"));
    assert.equal(plan.destinationIndex, 2);
    assert.deepEqual(plan.passedPendingSteps, []);
  }
});

test("resolved destinations open for review without reopening completed or omitted records", () => {
  const records = Object.freeze({
    "workout-a-1": Object.freeze(record({ completed: true })),
    "workout-a-2": Object.freeze(record({ skipped: true })),
  });
  const plan = planWorkoutJump(sequential, records, 4, target("a"));
  assert.equal(plan.destinationIndex, 0);
  assert.deepEqual(plan.passedPendingSteps, []);
  assert.deepEqual(applyWorkoutJump(records, plan), records);
  assert.equal(planWorkoutJump(sequential, {}, 0, target("missing")), null);
});

test("postponing preserves edited values, flags, resolved records and other workout sessions", () => {
  const records = Object.freeze({
    "workout-a-1": Object.freeze(record({ completed: true })),
    "workout-a-2": Object.freeze(record({ weight: 0, reps: 0, weightEdited: true, repsEdited: true })),
    "workout-b-1": Object.freeze(record({ skipped: true })),
    "another-session-a-1": Object.freeze(record({ completed: true })),
  });
  const plan = planWorkoutJump(sequential, records, 1, target("c"));
  const updated = applyWorkoutJump(records, plan, "defer");
  assert.deepEqual(updated["workout-a-2"], { ...records["workout-a-2"], deferred: true });
  assert.deepEqual(updated["workout-b-2"], { weight: 20, reps: 8, completed: false, skipped: false, deferred: true });
  assert.equal(updated["workout-a-1"], records["workout-a-1"]);
  assert.equal(updated["workout-b-1"], records["workout-b-1"]);
  assert.equal(updated["another-session-a-1"], records["another-session-a-1"]);
  assert.equal(updated["workout-c-1"], undefined);
  assert.equal(records["workout-a-2"].deferred, undefined);
});

test("omitting only passed pending sets clears their deferred state without touching future rounds", () => {
  const records = { "workout-a-1": record({ deferred: true, weightEdited: true }) };
  const plan = planWorkoutJump(rounds, records, 0, target("c"));
  assert.deepEqual(plan.passedPendingSteps.map(item => item.stepId), ["workout-a-1", "workout-b-1"]);
  const updated = applyWorkoutJump(records, plan, "skip");
  assert.deepEqual(updated["workout-a-1"], { ...records["workout-a-1"], skipped: true, deferred: false });
  assert.equal(updated["workout-b-1"].skipped, true);
  for (const id of ["workout-a-2", "workout-b-2", "workout-c-1", "workout-c-2"]) assert.equal(updated[id], undefined);
});

test("selecting a deferred exercise resumes all its pending sets but leaves others for the end", () => {
  const records = Object.fromEntries(sequential.map(item => [item.stepId, record({ deferred: true })]));
  records["workout-b-1"] = record({ completed: true, deferred: true });
  const plan = planWorkoutJump(sequential, records, 5, target("b"));
  const updated = applyWorkoutJump(records, plan);
  assert.equal(plan.destinationIndex, 3);
  assert.equal(updated["workout-b-2"].deferred, false);
  assert.equal(updated["workout-b-1"], records["workout-b-1"]);
  for (const id of ["a", "c"]) for (const iteration of [1, 2]) assert.equal(updated[`workout-${id}-${iteration}`].deferred, true);
});

test("section targets land on their first pending set and resume only that section", () => {
  const steps = [...sequential, step("d", 1, "circuit", "rounds"), step("e", 1, "circuit", "rounds")];
  const records = {
    "workout-d-1": record({ completed: true }),
    "workout-e-1": record({ deferred: true }),
    "workout-a-1": record({ deferred: true }),
  };
  const plan = planWorkoutJump(steps, records, 7, { kind: "section", sectionId: "circuit" });
  assert.equal(plan.destinationIndex, 7);
  const updated = applyWorkoutJump(records, plan);
  assert.equal(updated["workout-e-1"].deferred, false);
  assert.equal(updated["workout-d-1"], records["workout-d-1"]);
  assert.equal(updated["workout-a-1"].deferred, true);
  assert.equal(planWorkoutJump(steps, {}, 0, { kind: "section", sectionId: "empty" }), null);
});

test("next navigation finishes regular sets before deferred sets, including regular sets earlier than review position", () => {
  const records = {
    "workout-a-1": record({ deferred: true }),
    "workout-a-2": record({ completed: true }),
    "workout-b-1": record({ completed: true }),
    "workout-b-2": record(),
    "workout-c-1": record({ skipped: true }),
    "workout-c-2": record({ completed: true }),
  };
  assert.equal(nextWorkoutStepIndex(sequential, records, 6), 3);
  records["workout-b-2"] = record({ completed: true });
  assert.equal(nextWorkoutStepIndex(sequential, records, 6), 0);
  records["workout-a-1"] = record({ completed: true, deferred: false });
  assert.equal(nextWorkoutStepIndex(sequential, records, 6), -1);
});

test("completing or omitting the current step excludes it while still recovering earlier pending steps", () => {
  const records = {
    "workout-a-1": record({ deferred: true }),
    "workout-a-2": record({ skipped: true }),
    "workout-b-1": record({ completed: true }),
    "workout-b-2": record({ completed: true }),
    "workout-c-1": record({ completed: true }),
  };
  assert.equal(nextWorkoutStepIndex(sequential, records, 6, new Set(["workout-c-2"])), 0);
});
