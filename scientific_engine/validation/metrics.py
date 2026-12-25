"""Exact statistical validation metrics for crop model evaluation.

Implements RMSE, MAE, R², NRMSE (%), and PBIAS (%) following standard
agronomic modeling evaluation literature (Moriasi et al., 2007; Wallach et al., 2019).
"""

from __future__ import annotations

import math
from typing import Sequence

from scientific_engine.models import ValidationMetrics


def compute_validation_metrics(
    observed: Sequence[float],
    simulated: Sequence[float],
) -> ValidationMetrics:
    """Compute RMSE, MAE, R², NRMSE (%), and PBIAS (%) from paired trial records.

    Raises ValueError on empty sequences, mismatched lengths, or non-finite values.
    """
    n = len(observed)
    if n == 0 or n != len(simulated):
        raise ValueError("observed and simulated must be non-empty sequences of equal length.")

    obs = [float(x) for x in observed]
    sim = [float(x) for x in simulated]

    for x in obs + sim:
        if not math.isfinite(x):
            raise ValueError("All observed and simulated values must be finite numbers.")

    errors = [s - o for o, s in zip(obs, sim)]
    abs_errors = [abs(e) for e in errors]
    sq_errors = [e * e for e in errors]

    mae = sum(abs_errors) / n
    rmse = math.sqrt(sum(sq_errors) / n)

    obs_mean = sum(obs) / n
    ss_res = sum(sq_errors)
    ss_tot = sum((o - obs_mean) ** 2 for o in obs)

    r_squared = None if ss_tot == 0.0 else 1.0 - (ss_res / ss_tot)
    nrmse_pct = None if obs_mean == 0.0 else (rmse / abs(obs_mean)) * 100.0

    obs_sum = sum(obs)
    # Moriasi et al. (2007): PBIAS = [sum(obs - sim) * 100] / sum(obs)
    # Positive = model underestimates; negative = model overestimates.
    pbias_pct = None if obs_sum == 0.0 else (sum(o - s for o, s in zip(obs, sim)) / obs_sum) * 100.0

    return ValidationMetrics(
        n_samples=n,
        rmse=round(rmse, 4),
        mae=round(mae, 4),
        r_squared=round(r_squared, 4) if r_squared is not None else None,
        nrmse_pct=round(nrmse_pct, 2) if nrmse_pct is not None else None,
        pbias_pct=round(pbias_pct, 2) if pbias_pct is not None else None,
    )
