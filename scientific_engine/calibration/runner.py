"""Structured calibration vs independent validation dataset manager.

Prevents data leakage by strictly separating calibration and independent
validation field-trial records (e.g., BRRI, BARI, SRDI experiments).
Never marks a cultivar/district as validated without independent trial records.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional, Tuple

from scientific_engine.models import ValidationMetrics, ValidationStatus
from scientific_engine.validation.metrics import compute_validation_metrics


@dataclass(frozen=True)
class FieldTrialRecord:
    trial_id: str
    split: str  # "calibration" or "validation"
    source_institution: str  # e.g., "BRRI", "BARI", "SRDI"
    district: str
    crop_id: str
    cultivar_id: str
    season: str
    year: int
    observed_yield_ton_ha: float
    simulated_yield_ton_ha: float


# Commonly used AquaCrop / crop-modeling acceptance thresholds (Loague & Green / Moriasi guidelines)
VALIDATION_ACCEPTANCE = {
    "min_independent_trials": 5,
    "max_nrmse_pct": 20.0,
    "min_r_squared": 0.60,
    "max_abs_pbias_pct": 15.0,
}


def split_trials(
    records: List[FieldTrialRecord],
) -> Tuple[List[FieldTrialRecord], List[FieldTrialRecord]]:
    """Strictly separate calibration and validation trial records.

    Raises ValueError if any trial_id appears in both splits (data leakage guard).
    """
    calibration: List[FieldTrialRecord] = []
    validation: List[FieldTrialRecord] = []
    cal_ids = set()
    val_ids = set()

    for rec in records:
        if rec.split == "calibration":
            calibration.append(rec)
            cal_ids.add(rec.trial_id)
        elif rec.split == "validation":
            validation.append(rec)
            val_ids.add(rec.trial_id)
        else:
            raise ValueError(f"Invalid split '{rec.split}' for trial '{rec.trial_id}'.")

    overlap = cal_ids & val_ids
    if overlap:
        raise ValueError(f"Data leakage detected: trial IDs appear in both splits: {sorted(overlap)}")

    return calibration, validation


def evaluate_cultivar_validation(
    records: List[FieldTrialRecord],
) -> Tuple[ValidationStatus, Optional[ValidationMetrics], Optional[ValidationMetrics], List[str]]:
    """Compute separate calibration and independent validation metrics and decide status."""
    cal, val = split_trials(records)
    notes: List[str] = []

    cal_metrics = (
        compute_validation_metrics(
            [r.observed_yield_ton_ha for r in cal],
            [r.simulated_yield_ton_ha for r in cal],
        )
        if cal
        else None
    )
    val_metrics = (
        compute_validation_metrics(
            [r.observed_yield_ton_ha for r in val],
            [r.simulated_yield_ton_ha for r in val],
        )
        if val
        else None
    )

    if cal_metrics is None:
        notes.append("No calibration trial data supplied.")
        return ValidationStatus.UNVALIDATED_DEFAULT_FAO, None, val_metrics, notes

    if val_metrics is None or val_metrics.n_samples < VALIDATION_ACCEPTANCE["min_independent_trials"]:
        notes.append(
            f"Independent validation requires at least {VALIDATION_ACCEPTANCE['min_independent_trials']} held-out field trials."
        )
        return ValidationStatus.CALIBRATED_PENDING_VALIDATION, cal_metrics, val_metrics, notes

    passes = (
        val_metrics.nrmse_pct is not None
        and val_metrics.nrmse_pct <= VALIDATION_ACCEPTANCE["max_nrmse_pct"]
        and val_metrics.r_squared is not None
        and val_metrics.r_squared >= VALIDATION_ACCEPTANCE["min_r_squared"]
        and val_metrics.pbias_pct is not None
        and abs(val_metrics.pbias_pct) <= VALIDATION_ACCEPTANCE["max_abs_pbias_pct"]
    )
    if passes:
        notes.append("Independent validation passed acceptance criteria.")
        return ValidationStatus.VALIDATED_INDEPENDENT_TRIALS, cal_metrics, val_metrics, notes

    notes.append("Independent validation did not meet acceptance criteria (NRMSE <= 20%, R² >= 0.60, |PBIAS| <= 15%).")
    return ValidationStatus.CALIBRATED_PENDING_VALIDATION, cal_metrics, val_metrics, notes
