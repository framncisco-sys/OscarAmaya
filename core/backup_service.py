"""Servicio de copias de seguridad (crear / listar / restaurar).

Solo para superusuario o administrador de app.
Escribe en /var/backups/oscaramaya si es escribible; si no, en BASE_DIR/var/backups.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import tarfile
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings

_SAFE_NAME = re.compile(r"^20\d{6}_\d{6}$")
RESTORE_SCRIPT = Path(getattr(settings, "BASE_DIR", Path.cwd())) / "deploy" / "restaurar_backup.sh"
CREATE_SCRIPT = Path(getattr(settings, "BASE_DIR", Path.cwd())) / "deploy" / "solo_backup.sh"


@dataclass
class BackupInfo:
    name: str
    path: Path
    created_at: datetime | None
    size_bytes: int
    has_db: bool
    has_media: bool
    git_commit: str

    @property
    def size_label(self) -> str:
        n = float(self.size_bytes)
        for unit in ("B", "KB", "MB", "GB"):
            if n < 1024 or unit == "GB":
                if unit == "B":
                    return f"{int(n)} {unit}"
                return f"{n:.1f} {unit}"
            n /= 1024
        return f"{self.size_bytes} B"


def backup_root() -> Path:
    preferred = Path(os.environ.get("PBR_BACKUP_ROOT", "/var/backups/oscaramaya"))
    if preferred.is_dir():
        try:
            test = preferred / ".pbr_write_test"
            test.write_text("ok", encoding="utf-8")
            test.unlink(missing_ok=True)
            return preferred
        except OSError:
            pass
    fallback = Path(settings.BASE_DIR) / "var" / "backups"
    fallback.mkdir(parents=True, exist_ok=True)
    return fallback


def _folder_size(path: Path) -> int:
    total = 0
    try:
        for root, _dirs, files in os.walk(path):
            for name in files:
                try:
                    total += (Path(root) / name).stat().st_size
                except OSError:
                    pass
    except OSError:
        return 0
    return total


def list_backups(*, limit: int = 20) -> list[BackupInfo]:
    root = backup_root()
    if not root.is_dir():
        return []
    items: list[BackupInfo] = []
    try:
        folders = sorted(
            [p for p in root.iterdir() if p.is_dir() and _SAFE_NAME.match(p.name)],
            key=lambda p: p.name,
            reverse=True,
        )
    except OSError:
        return []

    for folder in folders[:limit]:
        created = None
        try:
            created = datetime.strptime(folder.name, "%Y%m%d_%H%M%S").replace(tzinfo=timezone.utc)
        except ValueError:
            pass
        commit = ""
        commit_path = folder / "git_commit.txt"
        if commit_path.is_file():
            try:
                commit = commit_path.read_text(encoding="utf-8", errors="replace").strip()[:12]
            except OSError:
                pass
        items.append(
            BackupInfo(
                name=folder.name,
                path=folder,
                created_at=created,
                size_bytes=_folder_size(folder),
                has_db=(folder / "db.dump").is_file(),
                has_media=(folder / "media.tar.gz").is_file(),
                git_commit=commit,
            )
        )
    return items


def latest_backup() -> BackupInfo | None:
    items = list_backups(limit=1)
    return items[0] if items else None


def days_since_latest_backup() -> int | None:
    latest = latest_backup()
    if not latest or not latest.created_at:
        return None
    now = datetime.now(timezone.utc)
    return max(0, (now - latest.created_at).days)


def _db_settings() -> dict:
    return settings.DATABASES.get("default") or {}


def _create_backup_python(dest: Path) -> None:
    db = _db_settings()
    engine = (db.get("ENGINE") or "").lower()
    dump_path = dest / "db.dump"
    env = os.environ.copy()

    if "postgresql" in engine or "postgres" in engine:
        env["PGPASSWORD"] = str(db.get("PASSWORD") or "")
        cmd = [
            "pg_dump",
            "-h",
            str(db.get("HOST") or "localhost"),
            "-p",
            str(db.get("PORT") or "5432"),
            "-U",
            str(db.get("USER") or "paredes"),
            "-d",
            str(db.get("NAME") or "paredes_bienes"),
            "--no-owner",
            "--no-acl",
            "-F",
            "c",
            "-f",
            str(dump_path),
        ]
        completed = subprocess.run(cmd, capture_output=True, text=True, env=env, check=False)
        if completed.returncode != 0:
            raise RuntimeError((completed.stderr or completed.stdout or "pg_dump falló").strip())
    elif "sqlite" in engine:
        src = Path(db.get("NAME") or "")
        if not src.is_file():
            raise RuntimeError("No se encontró la base SQLite.")
        shutil.copy2(src, dest / "db.sqlite3")
    else:
        raise RuntimeError(f"Motor de BD no soportado para respaldo web: {engine}")

    media_dir = Path(settings.MEDIA_ROOT) if getattr(settings, "MEDIA_ROOT", None) else Path(settings.BASE_DIR) / "media"
    if media_dir.is_dir():
        with tarfile.open(dest / "media.tar.gz", "w:gz") as tar:
            tar.add(media_dir, arcname="media")

    meta = dest / "meta.txt"
    meta.write_text(
        datetime.now(timezone.utc).strftime("backup_utc=%Y-%m-%dT%H:%M:%SZ\n"),
        encoding="utf-8",
    )
    try:
        completed = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            cwd=str(settings.BASE_DIR),
            capture_output=True,
            text=True,
            check=False,
        )
        if completed.returncode == 0:
            (dest / "git_commit.txt").write_text(completed.stdout.strip() + "\n", encoding="utf-8")
    except OSError:
        pass


def create_backup(*, timeout: int = 300) -> tuple[bool, str, BackupInfo | None]:
    """Crea un respaldo. Prefiere script bash; si falla permisos, usa Python."""
    root = backup_root()
    before = {b.name for b in list_backups(limit=50)}
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    dest = root / ts

    # Intento 1: script oficial (producción con permisos)
    if CREATE_SCRIPT.is_file() and str(root).startswith("/var/backups"):
        try:
            completed = subprocess.run(
                ["bash", str(CREATE_SCRIPT)],
                cwd=str(settings.BASE_DIR),
                capture_output=True,
                text=True,
                timeout=timeout,
                check=False,
            )
            if completed.returncode == 0:
                after = list_backups(limit=5)
                created = next((b for b in after if b.name not in before), after[0] if after else None)
                msg = (completed.stdout or "").strip().splitlines()
                return True, (msg[-1] if msg else "Respaldo creado."), created
        except (subprocess.TimeoutExpired, OSError):
            pass

    # Intento 2: respaldo directo en Python (siempre disponible para admin)
    try:
        dest.mkdir(parents=True, exist_ok=True)
        _create_backup_python(dest)
    except Exception as exc:  # noqa: BLE001
        if dest.exists():
            shutil.rmtree(dest, ignore_errors=True)
        return False, str(exc), None

    info = BackupInfo(
        name=ts,
        path=dest,
        created_at=datetime.strptime(ts, "%Y%m%d_%H%M%S").replace(tzinfo=timezone.utc),
        size_bytes=_folder_size(dest),
        has_db=(dest / "db.dump").is_file() or (dest / "db.sqlite3").is_file(),
        has_media=(dest / "media.tar.gz").is_file(),
        git_commit="",
    )
    commit_path = dest / "git_commit.txt"
    if commit_path.is_file():
        info.git_commit = commit_path.read_text(encoding="utf-8", errors="replace").strip()[:12]
    return True, f"Backup OK: {dest} ({info.size_label})", info


def restore_backup(name: str, *, confirm: str, timeout: int = 600) -> tuple[bool, str]:
    """Restaura un respaldo. Requiere confirm='RESTAURAR'."""
    if (confirm or "").strip() != "RESTAURAR":
        return False, "Debe escribir exactamente RESTAURAR para confirmar."
    if not _SAFE_NAME.match(name or ""):
        return False, "Nombre de respaldo inválido."

    root = backup_root()
    target = root / name
    if not target.is_dir():
        return False, "El respaldo no existe."
    if not (target / "db.dump").is_file() and not (target / "db.sqlite3").is_file():
        return False, "El respaldo no tiene base de datos."

    # Preferir script oficial en producción
    if RESTORE_SCRIPT.is_file() and (target / "db.dump").is_file() and str(root).startswith("/var/backups"):
        env = os.environ.copy()
        env["PBR_CONFIRM"] = "RESTAURAR"
        try:
            completed = subprocess.run(
                ["bash", str(RESTORE_SCRIPT), str(target)],
                cwd=str(settings.BASE_DIR),
                capture_output=True,
                text=True,
                timeout=timeout,
                check=False,
                env=env,
                input="RESTAURAR\n",
            )
        except subprocess.TimeoutExpired:
            return False, "La restauración superó el tiempo máximo de espera."
        except OSError as exc:
            return False, f"No se pudo ejecutar la restauración: {exc}"
        out = ((completed.stdout or "") + "\n" + (completed.stderr or "")).strip()
        if completed.returncode != 0:
            return False, out or f"Error al restaurar (código {completed.returncode})."
        return True, out or "Restauración completada."

    # Restauración Python (SQLite / PostgreSQL custom dump si hay pg_restore)
    db = _db_settings()
    engine = (db.get("ENGINE") or "").lower()
    try:
        if "sqlite" in engine and (target / "db.sqlite3").is_file():
            dest = Path(db.get("NAME") or "")
            shutil.copy2(target / "db.sqlite3", dest)
        elif "postgres" in engine and (target / "db.dump").is_file():
            env = os.environ.copy()
            env["PGPASSWORD"] = str(db.get("PASSWORD") or "")
            cmd = [
                "pg_restore",
                "-h",
                str(db.get("HOST") or "localhost"),
                "-p",
                str(db.get("PORT") or "5432"),
                "-U",
                str(db.get("USER") or "paredes"),
                "-d",
                str(db.get("NAME") or "paredes_bienes"),
                "--clean",
                "--if-exists",
                "--no-owner",
                "--no-acl",
                str(target / "db.dump"),
            ]
            completed = subprocess.run(cmd, capture_output=True, text=True, env=env, check=False)
            # pg_restore puede devolver 1 con avisos; 0/1 suelen ser aceptables si no hay error fatal
            if completed.returncode not in (0, 1):
                return False, (completed.stderr or completed.stdout or "pg_restore falló").strip()
        else:
            return False, "No hay herramienta de restauración disponible para este entorno."

        media_tar = target / "media.tar.gz"
        if media_tar.is_file():
            media_root = Path(settings.MEDIA_ROOT) if getattr(settings, "MEDIA_ROOT", None) else Path(settings.BASE_DIR) / "media"
            parent = media_root.parent
            with tarfile.open(media_tar, "r:gz") as tar:
                tar.extractall(parent)
        return True, "Restauración completada."
    except Exception as exc:  # noqa: BLE001
        return False, str(exc)
