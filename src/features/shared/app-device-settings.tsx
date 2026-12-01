"use client";

import { Bell, ChevronDown, Smartphone } from "lucide-react";

import { useAppDisplayMode } from "@/application/preferences/use-app-display-mode";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export function AppDeviceSettings() {
  const displayMode = useAppDisplayMode();

  return (
    <Card className="mt-5 border-border bg-app-panel shadow-none">
      <CardContent className="space-y-6 p-5 md:p-7 xl:p-8">
        <section aria-labelledby="device-app-title">
          <div className="flex flex-wrap items-center gap-3">
            <Smartphone aria-hidden="true" className="size-5 shrink-0 text-info" />
            <h2 id="device-app-title" className="text-base font-medium">
              RTTP en tu dispositivo
            </h2>
            <Badge variant={displayMode === "app" ? "success" : "outline"}>
              {displayMode === null
                ? "Comprobando…"
                : displayMode === "app"
                  ? "Abierta como app"
                  : "En el navegador"}
            </Badge>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-content-muted">
            {displayMode === null
              ? "Estamos comprobando cómo abriste RTTP."
              : displayMode === "app"
                ? "Estás usando RTTP en una ventana independiente, sin las pestañas del navegador."
                : "Podés agregar RTTP al inicio para abrirla como app. Si ya la agregaste, entrá desde su ícono."}
          </p>
          {displayMode === "browser" && (
            <details className="group mt-4 rounded-2xl border border-border bg-app-surface px-4">
              <summary className="flex min-h-11 cursor-pointer items-center py-3 text-sm font-medium text-info">
                Cómo agregar RTTP
                <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <dl className="space-y-4 pb-4 text-sm leading-relaxed">
                <div>
                  <dt className="font-medium">iPhone o iPad</dt>
                  <dd className="mt-1 text-content-muted">
                    Abrí RTTP en Safari, tocá Compartir y elegí Agregar a pantalla
                    de inicio. Después abrila desde el nuevo ícono.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Android</dt>
                  <dd className="mt-1 text-content-muted">
                    Abrí el menú del navegador y buscá Instalar app o Agregar a
                    pantalla de inicio. El nombre puede variar según el navegador.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Computadora</dt>
                  <dd className="mt-1 text-content-muted">
                    Si tu navegador lo ofrece, usá el ícono de instalación de la
                    barra de direcciones o la opción de agregar la web como app
                    en su menú.
                  </dd>
                </div>
              </dl>
            </details>
          )}
        </section>

        <section aria-labelledby="device-notifications-title" className="border-t border-border pt-6">
          <div className="flex flex-wrap items-center gap-3">
            <Bell aria-hidden="true" className="size-5 shrink-0 text-content-muted" />
            <h2 id="device-notifications-title" className="text-base font-medium">
              Notificaciones
            </h2>
            <Badge variant="outline">Próximamente</Badge>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-content-muted">
            Los recordatorios de entrenamientos agendados todavía no están
            disponibles. Te vamos a pedir permiso cuando puedas activarlos.
          </p>
        </section>
      </CardContent>
    </Card>
  );
}
