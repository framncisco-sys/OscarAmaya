"""Vistas web: crear y restaurar copias de seguridad (solo admin)."""

from __future__ import annotations

from django.contrib import messages
from django.contrib.auth.decorators import login_required, user_passes_test
from django.shortcuts import redirect, render
from django.views.decorators.http import require_http_methods

from core.backup_service import create_backup, days_since_latest_backup, list_backups, restore_backup
from usuarios.roles import es_superusuario_o_admin_app


def _es_admin(user) -> bool:
    return es_superusuario_o_admin_app(user)


@login_required
@user_passes_test(_es_admin)
@require_http_methods(["GET", "POST"])
def backup_hub(request):
    """Panel: crear / listar / restaurar respaldos."""
    if request.method == "POST":
        accion = (request.POST.get("accion") or "").strip().lower()
        if accion == "crear":
            ok, msg, info = create_backup()
            if ok:
                detail = f" ({info.name}, {info.size_label})" if info else ""
                messages.success(request, f"Copia de seguridad creada correctamente{detail}.")
            else:
                messages.error(request, f"No se pudo crear la copia: {msg}")
            return redirect("app:backup_hub")

        if accion == "restaurar":
            name = (request.POST.get("backup_name") or "").strip()
            confirm = (request.POST.get("confirm") or "").strip()
            ok, msg = restore_backup(name, confirm=confirm)
            if ok:
                messages.success(
                    request,
                    "Restauración completada. Si el servicio se reinició, vuelva a iniciar sesión.",
                )
            else:
                messages.error(request, f"No se pudo restaurar: {msg}")
            return redirect("app:backup_hub")

        messages.error(request, "Acción no reconocida.")
        return redirect("app:backup_hub")

    backups = list_backups(limit=15)
    days = days_since_latest_backup()
    return render(
        request,
        "app/backup_hub.html",
        {
            "backups": backups,
            "days_since_backup": days,
            "backup_urgente": days is None or days >= 30,
            "page_title": "Copias de seguridad",
        },
    )
