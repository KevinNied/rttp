import type { RoutineStep } from "@/domain/routine/routine-steps";
import type { TrainingSetRecords } from "@/domain/workout/workout-session";

export type WorkoutMapTarget =
  | { kind: "exercise"; sectionId: string; exerciseId: string }
  | { kind: "section"; sectionId: string };

export type PassedSetsAction = "defer" | "skip";

export type WorkoutJumpPlan = {
  destinationIndex: number;
  destination: RoutineStep;
  targetSteps: RoutineStep[];
  passedPendingSteps: RoutineStep[];
};

function isPending(step: RoutineStep, records: TrainingSetRecords) {
  return !records[step.stepId]?.completed && !records[step.stepId]?.skipped;
}

export function planWorkoutJump(
  steps: RoutineStep[],
  records: TrainingSetRecords,
  activeIndex: number,
  target: WorkoutMapTarget,
): WorkoutJumpPlan | null {
  const targetSteps = steps.filter(
    (step) =>
      step.sectionId === target.sectionId &&
      (target.kind === "section" || step.id === target.exerciseId),
  );
  const destination =
    targetSteps.find((step) => isPending(step, records)) ?? targetSteps[0];
  if (!destination) return null;

  const destinationIndex = steps.indexOf(destination);
  return {
    destinationIndex,
    destination,
    targetSteps,
    passedPendingSteps: steps
      .slice(activeIndex, Math.max(activeIndex, destinationIndex))
      .filter((step) => isPending(step, records)),
  };
}

export function applyWorkoutJump(
  records: TrainingSetRecords,
  plan: WorkoutJumpPlan,
  action?: PassedSetsAction,
): TrainingSetRecords {
  const updated = { ...records };
  if (action) {
    for (const step of plan.passedPendingSteps) {
      if (!isPending(step, records)) continue;
      updated[step.stepId] = {
        ...(records[step.stepId] ?? {
          weight: step.weight,
          reps: step.minReps,
          completed: false,
          skipped: false,
        }),
        skipped: action === "skip",
        deferred: action === "defer",
      };
    }
  }
  for (const step of plan.targetSteps) {
    if (isPending(step, records) && records[step.stepId]?.deferred) {
      updated[step.stepId] = { ...records[step.stepId], deferred: false };
    }
  }
  return updated;
}

export function findPendingWorkoutStepIndex(
  steps: RoutineStep[],
  records: TrainingSetRecords,
  fromIndex: number,
  excludedIds: ReadonlySet<string> = new Set(),
  deferred = false,
) {
  return steps.findIndex(
    (step, index) =>
      index >= fromIndex &&
      !excludedIds.has(step.stepId) &&
      isPending(step, records) &&
      Boolean(records[step.stepId]?.deferred) === deferred,
  );
}

export function nextWorkoutStepIndex(
  steps: RoutineStep[],
  records: TrainingSetRecords,
  fromIndex: number,
  excludedIds: ReadonlySet<string> = new Set(),
) {
  const forward = findPendingWorkoutStepIndex(
    steps, records, fromIndex, excludedIds,
  );
  if (forward >= 0) return forward;
  const earlier = findPendingWorkoutStepIndex(steps, records, 0, excludedIds);
  return earlier >= 0
    ? earlier
    : findPendingWorkoutStepIndex(steps, records, 0, excludedIds, true);
}
