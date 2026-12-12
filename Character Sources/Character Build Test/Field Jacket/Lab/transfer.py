"""Shared preparation and contact checks for fitted upper garments."""

import runpy, tempfile, numpy as np
from pathlib import Path

SOLVER = Path(__file__).resolve().parent.parent / "solver"
api = runpy.run_path(str(SOLVER / "rebake.py"))


def check_topology(cloth, spec, field):
    result = api["topology"]["check_surface"](cloth["p"], cloth["f"], generic=not field)
    rings = sorted(result["boundaries"].values())
    print("Rim sizes:", rings)
    if "boundaryLengths" in spec and rings != sorted(spec["boundaryLengths"]):
        raise ValueError(
            f"Unexpected boundaries. Found {rings}. Check for missing faces."
        )
    if not field and "boundaryLengths" not in spec:
        print(
            "No approved rim sizes yet. Visually check the openings before locking this profile."
        )
    return result


def simulate(work, cloth, body, spec, fps, field):
    check_topology(cloth, spec, field)
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        return api["simulate"](
            tmp,
            cloth["p"],
            cloth["f"],
            body["c"],
            body["f"],
            fps,
            None if field else spec,
        )


def verify_start(work, cloth, body, spec, field):
    check_topology(cloth, spec, field)
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        api["verify"](
            tmp,
            cloth["p"],
            cloth["f"],
            body["p"][None].repeat(2, axis=0),
            body["f"],
            cloth["c"][:1].repeat(2, axis=0),
            generic=not field,
        )
