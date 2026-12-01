"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronRight, Clock3, Dumbbell, ListChecks, SkipForward } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { countLabel } from "@/lib/format";
import { Routine } from "@/lib/rttp-data";
import { cn } from "@/lib/utils";

import { RoutineStep } from "@/domain/routine/routine-steps";
import { optionalBlockName } from "@/domain/routine/routine-metrics";
import { isSequentialRoutine } from "@/domain/routine/routine-structure";
import { TrainingSetRecords } from "@/domain/workout/workout-session";
import {
  PassedSetsAction,
  planWorkoutJump,
  WorkoutMapTarget,
} from "@/domain/workout/workout-navigation";

export function WorkoutOverviewSheet({
  rutina,
  pasos,
  paso,
  registros,
  registrosResueltos,
  registrosPospuestos,
  onNavigate,
}: {
  rutina: Routine;
  pasos: RoutineStep[];
  paso: RoutineStep;
  registros: TrainingSetRecords;
  registrosResueltos: number;
  registrosPospuestos: number;
  onNavigate: (target: WorkoutMapTarget, action?: PassedSetsAction) => boolean;
}) {
  const sequential = isSequentialRoutine(rutina);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<{
    target: WorkoutMapTarget;
    label: string;
    triggerId: string;
  } | null>(null);
  const [error, setError] = useState("");
  const returnFocusId = useRef<string | null>(null);
  const mapId = useId();
  const activeIndex = pasos.findIndex((item) => item.stepId === paso.stepId);
  const jumpPlan = selected
    ? planWorkoutJump(pasos, registros, activeIndex, selected.target)
    : null;
  const passedExerciseCount = new Set(
    jumpPlan?.passedPendingSteps.map((item) => item.id),
  ).size;

  useLayoutEffect(() => {
    if (!selected && returnFocusId.current) {
      document.getElementById(returnFocusId.current)?.focus();
      returnFocusId.current = null;
    }
  }, [selected]);

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    setSelected(null);
    setError("");
  }

  function navigate(target: WorkoutMapTarget, action?: PassedSetsAction) {
    if (onNavigate(target, action)) changeOpen(false);
    else setError("No pudimos cambiar de ejercicio. Volvé a intentarlo.");
  }

  function selectTarget(
    target: WorkoutMapTarget,
    label: string,
    triggerId: string,
  ) {
    const plan = planWorkoutJump(pasos, registros, activeIndex, target);
    setError("");
    if (!plan) {
      setError("Este destino no tiene series disponibles.");
      return;
    }
    if (plan.passedPendingSteps.length === 0) navigate(target);
    else setSelected({ target, label, triggerId });
  }

  function cancelJump() {
    returnFocusId.current = selected?.triggerId ?? null;
    setSelected(null);
    setError("");
  }

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ver resumen de la rutina"
            className="size-9 rounded-full border border-indigo-200/10 text-indigo-100/55 hover:bg-indigo-300/10 hover:text-white"
          />
        }
      >
        <ListChecks />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[min(85dvh,calc(var(--app-available-height)-1rem))] max-w-2xl overflow-y-auto rounded-t-[2rem] border-white/10 bg-app-panel pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white"
      >
        <SheetHeader className="px-5 pt-6 text-left">
          <SheetTitle className="break-words pr-8 text-white">
            {selected ? `Ir a ${selected.label}` : "Vista general"}
          </SheetTitle>
          <SheetDescription className="text-white/60">
            {selected && jumpPlan
              ? `Dejás ${countLabel(passedExerciseCount, "ejercicio")} con ${countLabel(jumpPlan.passedPendingSteps.length, "serie")} pendiente${jumpPlan.passedPendingSteps.length === 1 ? "" : "s"} antes de llegar.`
              : `${registrosResueltos} de ${pasos.length} series resueltas${registrosPospuestos > 0
                  ? ` · ${countLabel(registrosPospuestos, "serie")} para después`
                  : ""}. Tocá un ejercicio${sequential ? "" : " o bloque"} para ir a él.`}
          </SheetDescription>
        </SheetHeader>
        {error && <p role="alert" className="px-4 text-sm text-red-200">{error}</p>}
        {selected && jumpPlan ? (
          <div className="space-y-3 px-4">
            <p className="text-sm leading-relaxed text-content-secondary">
              ¿Qué querés hacer con esas series? Lo completado y lo omitido no cambia.
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => navigate(selected.target, "defer")}
              className="flex w-full items-start gap-3 rounded-2xl border border-cyan-200/20 bg-cyan-300/[0.08] p-4 text-left text-white transition-colors hover:bg-cyan-300/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Clock3 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-200" />
              <span>
                <span className="block text-sm font-semibold">Hacerlas después</span>
                <span className="mt-1 block text-xs leading-relaxed text-content-secondary">
                  Quedan pendientes y las retomás al final, o cuando las elijas en el mapa.
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate(selected.target, "skip")}
              className="flex w-full items-start gap-3 rounded-2xl border border-orange-200/15 bg-orange-300/[0.04] p-4 text-left text-white transition-colors hover:bg-orange-300/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <SkipForward aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-orange-200" />
              <span>
                <span className="block text-sm font-semibold">Omitirlas en esta sesión</span>
                <span className="mt-1 block text-xs leading-relaxed text-content-secondary">
                  Se registran como omitidas y no vuelven al final.
                </span>
              </span>
            </button>
            <Button type="button" variant="ghost" onClick={cancelJump} className="h-11 w-full rounded-full">
              Cancelar
            </Button>
          </div>
        ) : null}
        <div
          hidden={Boolean(selected && jumpPlan)}
          className={selected && jumpPlan ? "hidden" : sequential ? "flex flex-col gap-2 px-4" : "space-y-3 px-4"}
        >
          {rutina.structure.sections.map((itemBlock, blockIndex) => (
            <div
              key={itemBlock.id}
              className={cn(
                sequential ? "contents" : "rounded-2xl border p-4",
                !sequential && (itemBlock.id === paso.sectionId
                  ? "border-cyan-200/20 bg-cyan-300/[0.06]"
                  : "border-white/[0.07] bg-white/[0.025]"),
              )}
            >
              {!sequential && (
                <button
                  id={`${mapId}-section-${itemBlock.id}`}
                  type="button"
                  disabled={!pasos.some((item) => item.sectionId === itemBlock.id)}
                  aria-label={`Ir al bloque ${blockIndex + 1}${optionalBlockName(itemBlock.name) ? `: ${optionalBlockName(itemBlock.name)}` : ""}`}
                  onClick={() => selectTarget(
                    { kind: "section", sectionId: itemBlock.id },
                    `Bloque ${blockIndex + 1}${optionalBlockName(itemBlock.name) ? ` · ${optionalBlockName(itemBlock.name)}` : ""}`,
                    `${mapId}-section-${itemBlock.id}`,
                  )}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg text-left disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.13em] text-cyan-100/65">
                      Bloque {blockIndex + 1} de {rutina.structure.sections.length}
                    </span>
                    {optionalBlockName(itemBlock.name) && (
                      <span className="mt-1 block break-words text-sm font-medium text-white">
                        {optionalBlockName(itemBlock.name)}
                      </span>
                    )}
                  </span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-content-muted" />
                </button>
              )}
              <div className={sequential ? "contents" : "mt-3 space-y-2"}>
                {itemBlock.exercises.map((exercise) => {
                  const exerciseSteps = pasos.filter(
                    (item) => item.id === exercise.id && item.sectionId === itemBlock.id,
                  );
                  const completed = exerciseSteps.filter(
                    (item) => registros[item.stepId]?.completed,
                  ).length;
                  const skipped = exerciseSteps.filter(
                    (item) => registros[item.stepId]?.skipped,
                  ).length;
                  const deferred = exerciseSteps.filter(
                    (item) =>
                      registros[item.stepId]?.deferred &&
                      !registros[item.stepId]?.completed &&
                      !registros[item.stepId]?.skipped,
                  ).length;
                  const current = exercise.id === paso.id;
                  const resolved = completed + skipped === exerciseSteps.length;

                  return (
                    <button
                      key={exercise.id}
                      id={`${mapId}-exercise-${exercise.id}`}
                      type="button"
                      disabled={exerciseSteps.length === 0}
                      aria-current={current ? "step" : undefined}
                      aria-label={`${resolved ? "Revisar" : deferred > 0 ? "Retomar" : "Ir a"} ${exercise.name}`}
                      onClick={() => selectTarget(
                        { kind: "exercise", sectionId: itemBlock.id, exerciseId: exercise.id },
                        exercise.name,
                        `${mapId}-exercise-${exercise.id}`,
                      )}
                      className={cn(
                        "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.1] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        current ? "bg-white/[0.08]" : "bg-black/15",
                      )}
                    >
                      <div
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border",
                          completed === exerciseSteps.length
                            ? "border-cyan-200/20 bg-cyan-300 text-indigo-950"
                            : "border-white/10 text-content-muted",
                        )}
                      >
                        {completed === exerciseSteps.length ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Dumbbell className="size-3" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="break-words text-[13px] font-medium text-white/85">
                          {exercise.name}
                        </div>
                        <div className="mt-0.5 text-[10px] text-white/50">
                          {completed}/{exerciseSteps.length} series
                          {skipped > 0 ? ` · ${skipped} omitidas` : ""}
                          {deferred > 0 ? " · para después" : ""}
                        </div>
                      </div>
                      {current && (
                        <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-cyan-200">
                          Ahora
                        </span>
                      )}
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-content-muted" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
