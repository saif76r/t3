"""Authoritative Crop & Cultivar Registry for KrishiGuide.

Scientific Integrity Rules:
1. Never copy one crop's parameters onto another crop.
2. Clearly distinguish FAO default templates from locally validated BRRI/BARI cultivars.
3. Mark crops without a verified default AquaCrop-OSPy template as UNSUPPORTED so the
   API returns HTTP 422 instead of fabricated yield predictions.
4. Keep parameter_overrides empty unless supported by peer-reviewed or trial-calibrated data.
"""

from __future__ import annotations

from typing import Dict, List, Optional, Tuple

from scientific_engine.models import (
    AquaCropCompatibility,
    CropRegistryEntry,
    CultivarInfo,
    ValidationStatus,
)

FAO_REFERENCES = [
    "Steduto, P., Hsiao, T.C., Raes, D., Fereres, E. (2009). AquaCrop — The FAO Crop Model to Simulate Yield Response to Water. Agronomy Journal 101(3):426–437.",
    "Raes, D., Steduto, P., Hsiao, T.C., Fereres, E. (2023). AquaCrop Reference Manual (Chapter 3 & Annexes). FAO, Rome.",
    "Allen, R.G., Pereira, L.S., Raes, D., Smith, M. (1998). Crop Evapotranspiration (FAO Irrigation and Drainage Paper 56).",
]

BRRI_REFERENCES = [
    "Bangladesh Rice Research Institute (BRRI). Adhunik Dhaner Chash (Modern Rice Cultivation Handbook).",
    "BARC (2018/2024). Fertilizer Recommendation Guide. Bangladesh Agricultural Research Council, Dhaka.",
]

CROP_REGISTRY: Dict[str, CropRegistryEntry] = {
    "rice": CropRegistryEntry(
        id="rice",
        name_en="Rice (Paddy)",
        name_bn="ধান",
        aquacrop_compatibility=AquaCropCompatibility.SUPPORTED_DEFAULT_FAO,
        aquacrop_template="PaddyRice",
        supported_seasons=["boro", "aman", "aus"],
        model_notes=(
            "Primary supported crop in Phase 1 using the official FAO AquaCrop-OSPy 'PaddyRice' template "
            "(includes aeration-stress lag for flooded paddy soils and bunded water management). "
            "BRRI cultivar-specific parameter overrides are NOT yet calibrated against independent multi-location "
            "field trials, so outputs reflect FAO default PaddyRice parameterization and carry "
            "'unvalidated_default_fao' status."
        ),
        scientific_references=FAO_REFERENCES + BRRI_REFERENCES,
        cultivars=[
            CultivarInfo(
                id="brri_dhan28",
                crop_id="rice",
                name_en="BRRI dhan28",
                name_bn="ব্রি ধান ২৮",
                season_tag="boro",
                aquacrop_template="PaddyRice",
                parameter_version="fao-paddyrice-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="140 days (BRRI Boro reference)",
                provenance="AquaCrop-OSPy built-in 'PaddyRice' defaults; awaiting BRRI field-trial calibration.",
                notes="Popular short-duration Boro variety. No unverified cultivar parameter overrides injected.",
            ),
            CultivarInfo(
                id="brri_dhan29",
                crop_id="rice",
                name_en="BRRI dhan29",
                name_bn="ব্রি ধান ২৯",
                season_tag="boro",
                aquacrop_template="PaddyRice",
                parameter_version="fao-paddyrice-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="160 days (BRRI Boro reference)",
                provenance="AquaCrop-OSPy built-in 'PaddyRice' defaults; awaiting BRRI field-trial calibration.",
                notes="High-yield long-duration Boro variety. Calibration dataset required before marking validated.",
            ),
            CultivarInfo(
                id="brri_dhan49",
                crop_id="rice",
                name_en="BRRI dhan49",
                name_bn="ব্রি ধান ৪৯",
                season_tag="aman",
                aquacrop_template="PaddyRice",
                parameter_version="fao-paddyrice-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="135 days (BRRI Aman reference)",
                provenance="AquaCrop-OSPy built-in 'PaddyRice' defaults; awaiting BRRI field-trial calibration.",
                notes="Widely grown T. Aman variety.",
            ),
            CultivarInfo(
                id="brri_dhan87",
                crop_id="rice",
                name_en="BRRI dhan87",
                name_bn="ব্রি ধান ৮৭",
                season_tag="aman",
                aquacrop_template="PaddyRice",
                parameter_version="fao-paddyrice-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="127 days (BRRI Aman reference)",
                provenance="AquaCrop-OSPy built-in 'PaddyRice' defaults; awaiting BRRI field-trial calibration.",
                notes="High-yield T. Aman variety.",
            ),
            CultivarInfo(
                id="brri_dhan89",
                crop_id="rice",
                name_en="BRRI dhan89",
                name_bn="ব্রি ধান ৮৯",
                season_tag="boro",
                aquacrop_template="PaddyRice",
                parameter_version="fao-paddyrice-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="154–158 days (BRRI Boro reference)",
                provenance="AquaCrop-OSPy built-in 'PaddyRice' defaults; awaiting BRRI field-trial calibration.",
                notes="Mega Boro variety.",
            ),
            CultivarInfo(
                id="bangabandhu_dhan100",
                crop_id="rice",
                name_en="Bangabandhu dhan100",
                name_bn="বঙ্গবন্ধু ধান ১০০",
                season_tag="boro",
                aquacrop_template="PaddyRice",
                parameter_version="fao-paddyrice-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="148 days (BRRI Boro reference)",
                provenance="AquaCrop-OSPy built-in 'PaddyRice' defaults; awaiting BRRI field-trial calibration.",
                notes="Zinc-enriched Boro variety.",
            ),
        ],
    ),
    "wheat": CropRegistryEntry(
        id="wheat",
        name_en="Wheat",
        name_bn="গম",
        aquacrop_compatibility=AquaCropCompatibility.SUPPORTED_DEFAULT_FAO,
        aquacrop_template="Wheat",
        supported_seasons=["rabi"],
        model_notes=(
            "Built-in FAO AquaCrop-OSPy 'Wheat' template available. Not yet calibrated for Bangladesh BARI Gom "
            "cultivars; pending independent field-trial validation."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[
            CultivarInfo(
                id="bari_gom33",
                crop_id="wheat",
                name_en="BARI Gom 33",
                name_bn="বারি গম ৩৩",
                season_tag="rabi",
                aquacrop_template="Wheat",
                parameter_version="fao-wheat-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="110–115 days (BARI/BWMRI reference)",
                provenance="AquaCrop-OSPy built-in 'Wheat' defaults; pending BWMRI calibration.",
                notes="Blast-resistant cultivar; disease loss is not modeled by AquaCrop water-balance engine.",
            ),
        ],
    ),
    "maize": CropRegistryEntry(
        id="maize",
        name_en="Maize (Corn)",
        name_bn="ভুট্টা",
        aquacrop_compatibility=AquaCropCompatibility.SUPPORTED_DEFAULT_FAO,
        aquacrop_template="Maize",
        supported_seasons=["rabi", "kharif1", "kharif2"],
        model_notes=(
            "Built-in FAO AquaCrop-OSPy 'Maize' template available. Pending Bangladesh hybrid cultivar calibration."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[
            CultivarInfo(
                id="bari_hybrid_maize9",
                crop_id="maize",
                name_en="BARI Hybrid Maize-9",
                name_bn="বারি হাইব্রিড ভুট্টা-৯",
                season_tag="rabi",
                aquacrop_template="Maize",
                parameter_version="fao-maize-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="140–150 days (BARI Rabi reference)",
                provenance="AquaCrop-OSPy built-in 'Maize' defaults; pending BARI calibration.",
                notes="Unmodified FAO default Maize template.",
            ),
        ],
    ),
    "potato": CropRegistryEntry(
        id="potato",
        name_en="Potato",
        name_bn="আলু",
        aquacrop_compatibility=AquaCropCompatibility.SUPPORTED_DEFAULT_FAO,
        aquacrop_template="Potato",
        supported_seasons=["rabi"],
        model_notes=(
            "Built-in FAO AquaCrop-OSPy 'Potato' template available (dry tuber yield). "
            "Pending Bangladesh BARI Alu cultivar calibration; late blight disease loss is outside AquaCrop scope."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[
            CultivarInfo(
                id="bari_alu7_diamant",
                crop_id="potato",
                name_en="BARI Alu-7 (Diamant)",
                name_bn="ডায়মন্ড (বারি আলু-৭)",
                season_tag="rabi",
                aquacrop_template="Potato",
                parameter_version="fao-potato-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="90–95 days (BARI reference)",
                provenance="AquaCrop-OSPy built-in 'Potato' defaults; pending BARI calibration.",
                notes="Note: AquaCrop reports dry yield (tonne/ha); fresh tuber conversion requires measured dry matter %.",
            ),
        ],
    ),
    "tomato": CropRegistryEntry(
        id="tomato",
        name_en="Tomato",
        name_bn="টমেটো",
        aquacrop_compatibility=AquaCropCompatibility.SUPPORTED_DEFAULT_FAO,
        aquacrop_template="Tomato",
        supported_seasons=["rabi", "summer"],
        model_notes=(
            "Built-in FAO AquaCrop-OSPy 'Tomato' template exists in select versions. Availability is checked "
            "dynamically at runtime; if absent in the installed aquacrop version, simulation fails cleanly without fake values."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[
            CultivarInfo(
                id="bari_tomato14",
                crop_id="tomato",
                name_en="BARI Tomato-14",
                name_bn="বারি টমেটো-১৪",
                season_tag="rabi",
                aquacrop_template="Tomato",
                parameter_version="fao-tomato-default-v1.0",
                validation_status=ValidationStatus.UNVALIDATED_DEFAULT_FAO,
                parameter_overrides={},
                maturity_days_reference="BARI winter cycle",
                provenance="AquaCrop-OSPy built-in 'Tomato' template (if bundled); pending BARI calibration.",
                notes="No unverified overrides applied.",
            ),
        ],
    ),
    "banana": CropRegistryEntry(
        id="banana",
        name_en="Banana",
        name_bn="কলা",
        aquacrop_compatibility=AquaCropCompatibility.UNSUPPORTED,
        aquacrop_template=None,
        supported_seasons=["year_round"],
        model_notes=(
            "UNSUPPORTED in FAO AquaCrop-OSPy: Banana is a perennial multi-cycle herbaceous crop without a "
            "validated built-in AquaCrop-OSPy parameter set. Requires a separately validated perennial crop model."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[],
    ),
    "brinjal": CropRegistryEntry(
        id="brinjal",
        name_en="Brinjal (Eggplant)",
        name_bn="বেগুন",
        aquacrop_compatibility=AquaCropCompatibility.UNSUPPORTED,
        aquacrop_template=None,
        supported_seasons=["rabi", "kharif", "year_round"],
        model_notes=(
            "UNSUPPORTED in FAO AquaCrop-OSPy: No verified built-in Brinjal/Eggplant crop parameter file exists "
            "in AquaCrop-OSPy. Do NOT substitute Tomato parameters as validated Brinjal predictions."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[],
    ),
    "cucumber": CropRegistryEntry(
        id="cucumber",
        name_en="Cucumber",
        name_bn="শসা",
        aquacrop_compatibility=AquaCropCompatibility.UNSUPPORTED,
        aquacrop_template=None,
        supported_seasons=["rabi", "kharif"],
        model_notes=(
            "UNSUPPORTED in FAO AquaCrop-OSPy: No verified built-in Cucumber crop parameter file exists "
            "in AquaCrop-OSPy. Requires a separately validated horticultural model or peer-reviewed parameterization."
        ),
        scientific_references=FAO_REFERENCES,
        cultivars=[],
    ),
}


def list_crops() -> List[CropRegistryEntry]:
    return list(CROP_REGISTRY.values())


def get_crop(crop_id: str) -> Optional[CropRegistryEntry]:
    return CROP_REGISTRY.get(crop_id.strip().lower())


def resolve_crop_and_cultivar(crop_id: str, cultivar_id: str) -> Tuple[CropRegistryEntry, CultivarInfo]:
    crop = get_crop(crop_id)
    if crop is None:
        raise KeyError(f"Unknown crop_id '{crop_id}'.")
    if crop.aquacrop_compatibility == AquaCropCompatibility.UNSUPPORTED:
        raise ValueError(
            f"Crop '{crop.name_en}' is unsupported in FAO AquaCrop-OSPy. {crop.model_notes}"
        )
    cid = cultivar_id.strip().lower()
    for cv in crop.cultivars:
        if cv.id == cid:
            return crop, cv
    raise KeyError(f"Unknown cultivar_id '{cultivar_id}' for crop '{crop_id}'.")
