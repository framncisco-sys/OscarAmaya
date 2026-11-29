"""Temporada automática de Navidad y Fin de Año (concepto Católico Romano).

Se activa automáticamente cada año del 1 de diciembre (00:00) al 6 de enero (23:59),
y se desactiva automáticamente el 7 de enero (00:00), hora de El Salvador.

Fechas especiales con ventana flotante animada automática:
- 25 de diciembre: Solemnidad de la Natividad del Señor (Navidad)
- 1 de enero: Solemnidad de Santa María, Madre de Dios (Año Nuevo)

Vista previa manual opcional por query string (solo para pruebas):
- ?navidad=1      -> activa el tema navideño
- ?navidad=25dic  -> activa el tema + ventana flotante del 25 de diciembre
- ?navidad=01ene  -> activa el tema + ventana flotante del 1 de enero
- ?navidad=0      -> desactiva en vista previa
"""

from __future__ import annotations

from datetime import date, timedelta
from django.utils import timezone


def _primer_domingo_adviento(anio: int) -> date:
    """Devuelve la fecha del 1.er Domingo de Adviento (4 domingos antes del 25 dic)."""
    navidad = date(anio, 12, 25)
    # weekday(): lunes=0 ... domingo=6
    dias_desde_domingo = (navidad.weekday() + 1) % 7
    if dias_desde_domingo == 0:
        # Si el 25 de diciembre cae domingo, el 4.º domingo de Adviento es 7 días antes
        cuarto_domingo = navidad - timedelta(days=7)
    else:
        cuarto_domingo = navidad - timedelta(days=dias_desde_domingo)
    return cuarto_domingo - timedelta(days=21)


def _velas_adviento(hoy: date) -> tuple[int, bool, str]:
    """Calcula (velas_encendidas 1..4, cirio_blanco_encendido, etapa_liturgica)."""
    if hoy.month == 1:
        # Tiempo de Navidad hasta Epifanía (6 de enero)
        return 4, True, "Tiempo de Navidad y Epifanía"

    if hoy.month == 12:
        if hoy.day >= 24:
            return 4, True, "Solemnidad de la Natividad del Señor"
        primer_dom = _primer_domingo_adviento(hoy.year)
        if hoy < primer_dom:
            return 1, False, "Tiempo de Adviento"
        semanas = ((hoy - primer_dom).days // 7) + 1
        velas = max(1, min(4, semanas))
        nombres = {
            1: "1.ª Semana de Adviento · Esperanza",
            2: "2.ª Semana de Adviento · Paz",
            3: "3.ª Semana de Adviento · Alegría (Gaudete)",
            4: "4.ª Semana de Adviento · Amor",
        }
        return velas, False, nombres[velas]

    return 4, True, "Tiempo de Navidad"


def es_temporada_navidena(hoy: date) -> bool:
    """True del 1 de diciembre al 6 de enero inclusive (se quita el 7 de enero)."""
    if hoy.month == 12:
        return True
    if hoy.month == 1 and hoy.day <= 6:
        return True
    return False


def construir_contexto_navidad(request=None) -> dict:
    """Devuelve el contexto global `pbr_navidad` para templates."""
    hoy = timezone.localdate()
    preview = ""
    if request is not None:
        preview = (request.GET.get("navidad") or "").strip().lower()

    if preview in ("0", "off", "false"):
        return {
            "activo": False,
            "modal_tipo": "",
            "es_preview": True,
            "fecha_clave": hoy.isoformat(),
        }

    es_preview = preview in ("1", "on", "true", "25dic", "navidad", "01ene", "1ene", "anionuevo")
    activo = es_temporada_navidena(hoy) or es_preview

    if not activo:
        return {
            "activo": False,
            "modal_tipo": "",
            "es_preview": False,
            "fecha_clave": hoy.isoformat(),
        }

    modal_tipo = ""
    anio_celebracion = hoy.year + 1 if hoy.month == 12 else hoy.year

    if preview in ("25dic", "navidad"):
        modal_tipo = "navidad"
        fecha_sim = date(hoy.year, 12, 25)
        velas, cirio_blanco, etapa = _velas_adviento(fecha_sim)
    elif preview in ("01ene", "1ene", "anionuevo"):
        modal_tipo = "anio_nuevo"
        fecha_sim = date(anio_celebracion, 1, 1)
        velas, cirio_blanco, etapa = _velas_adviento(fecha_sim)
    else:
        velas, cirio_blanco, etapa = _velas_adviento(hoy)
        if hoy.month == 12 and hoy.day == 25:
            modal_tipo = "navidad"
        elif hoy.month == 1 and hoy.day == 1:
            modal_tipo = "anio_nuevo"

    return {
        "activo": True,
        "es_preview": es_preview,
        "modal_tipo": modal_tipo,
        "velas_encendidas": velas,
        "cirio_blanco": cirio_blanco,
        "etapa_liturgica": etapa,
        "anio_nuevo": anio_celebracion,
        "anio_navidad": hoy.year if hoy.month == 12 else hoy.year - 1,
        "fecha_clave": hoy.isoformat(),
    }
