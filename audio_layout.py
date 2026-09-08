"""Canonical backend/voice paths; public variant IDs remain stable."""
from pathlib import Path

BACKENDS = ("chatterbox", "omnivoice")

def voice_directory(variant: str, backend: str) -> Path:
    if backend not in BACKENDS:
        raise ValueError(f"unsupported audio backend: {backend!r}")
    name = variant.removesuffix("-omnivoice")
    if not name or Path(name).name != name or name in (".", "..") or "\\" in name:
        raise ValueError(f"invalid audio variant: {variant!r}")
    return Path(backend) / name
