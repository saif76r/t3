"""NASA POWER daily weather data fetcher & BMD adapter placeholder."""

from __future__ import annotations

from datetime import date
from typing import Dict, List, Optional, Tuple

import httpx
import pandas as pd

from scientific_engine.models import DataQualityLevel, DataQualityReport
from scientific_engine.weather.fao56_eto import (
    adjust_wind_speed_to_2m,
    compute_fao56_penman_monteith_eto,
)

# Representative coordinates for major Bangladesh districts (used when lat/lon omitted)
DISTRICT_COORDS: Dict[str, Tuple[float, float]] = {
    "dhaka": (23.8103, 90.4125),
    "bogura": (24.8465, 89.3776),
    "rajshahi": (24.3745, 88.6042),
    "rangpur": (25.7439, 89.2752),
    "dinajpur": (25.6279, 88.6332),
    "mymensingh": (24.7471, 90.4203),
    "sylhet": (24.8949, 91.8687),
    "sunamganj": (25.0658, 91.3950),
    "khulna": (22.8456, 89.5403),
    "jashore": (23.1664, 89.2081),
    "satkhira": (22.7185, 89.0705),
    "barishal": (22.7010, 90.3535),
    "cumilla": (23.4607, 91.1809),
    "chattogram": (22.3569, 91.7832),
    "cox's bazar": (21.4272, 92.0058),
    "gazipur": (23.9999, 90.4203),
    "tangail": (24.2513, 89.9167),
    "pabna": (24.0064, 89.2372),
    "naogaon": (24.8055, 88.9488),
    "kushtia": (23.9013, 89.1204),
    "faridpur": (23.6071, 89.8429),
    "noakhali": (22.8696, 91.0994),
    "feni": (23.0159, 91.3976),
    "kishoreganj": (24.4449, 90.7766),
    "netrokona": (24.8700, 90.7279),
    "sirajganj": (24.4534, 89.7007),
}

NASA_POWER_DAILY_URL = "https://power.larc.nasa.gov/api/temporal/daily/point"
NASA_PARAMS = "T2M_MIN,T2M_MAX,PRECTOTCORR,ALLSKY_SFC_SW_DWN,RH2M,WS2M"


def resolve_coordinates(district: str, lat: Optional[float], lon: Optional[float]) -> Tuple[float, float]:
    if lat is not None and lon is not None:
        return lat, lon
    key = district.strip().lower()
    if key in DISTRICT_COORDS:
        return DISTRICT_COORDS[key]
    raise ValueError(
        f"Coordinates not found for district '{district}'. Provide explicit latitude and longitude."
    )


def _clean_power_val(val: object) -> Optional[float]:
    if val is None:
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    # NASA POWER uses -999 (or -999.0) as missing data sentinel
    if f <= -900.0:
        return None
    return f


async def fetch_aquacrop_weather(
    district: str,
    start_date: date,
    end_date: date,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    elevation_m: float = 10.0,
) -> Tuple[pd.DataFrame, DataQualityReport]:
    """Fetch daily NASA POWER data and compute FAO-56 Penman-Monteith ETo.

    Returns a DataFrame with exact AquaCrop-OSPy columns:
    ['Date', 'MinTemp', 'MaxTemp', 'Precipitation', 'ReferenceET']
    plus an explicit DataQualityReport. Raises RuntimeError if required weather
    data cannot be obtained.
    """
    lat, lon = resolve_coordinates(district, latitude, longitude)

    # Cap historical fetch to today's date (NASA POWER daily has ~2-4 day NRT latency)
    params = {
        "parameters": NASA_PARAMS,
        "community": "AG",
        "longitude": round(lon, 4),
        "latitude": round(lat, 4),
        "start": start_date.strftime("%Y%m%d"),
        "end": end_date.strftime("%Y%m%d"),
        "format": "JSON",
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get(NASA_POWER_DAILY_URL, params=params)
        resp.raise_for_status()
        payload = resp.json()

    daily_params = payload.get("properties", {}).get("parameter", {})
    tmin_map: Dict[str, object] = daily_params.get("T2M_MIN", {})
    tmax_map: Dict[str, object] = daily_params.get("T2M_MAX", {})
    rain_map: Dict[str, object] = daily_params.get("PRECTOTCORR", {})
    rad_map: Dict[str, object] = daily_params.get("ALLSKY_SFC_SW_DWN", {})
    rh_map: Dict[str, object] = daily_params.get("RH2M", {})
    ws2m_map: Dict[str, object] = daily_params.get("WS2M", {})

    all_keys = sorted(set(tmin_map.keys()) | set(tmax_map.keys()) | set(rain_map.keys()))
    if not all_keys:
        raise RuntimeError("NASA POWER returned no daily records for the requested date window.")

    rows: List[dict] = []
    missing_core_days = 0
    pm_days = 0
    hs_fallback_days = 0

    for key in all_keys:
        try:
            d = date(int(key[0:4]), int(key[4:6]), int(key[6:8]))
        except ValueError:
            continue

        tmin = _clean_power_val(tmin_map.get(key))
        tmax = _clean_power_val(tmax_map.get(key))
        rain = _clean_power_val(rain_map.get(key))
        rad = _clean_power_val(rad_map.get(key))
        rh = _clean_power_val(rh_map.get(key))
        ws2m_raw = _clean_power_val(ws2m_map.get(key))

        if tmin is None or tmax is None:
            missing_core_days += 1
            continue

        rain_val = max(0.0, rain if rain is not None else 0.0)
        ws2m = adjust_wind_speed_to_2m(ws2m_raw, 2.0) if ws2m_raw is not None else None

        eto, eto_method = compute_fao56_penman_monteith_eto(
            day_date=d,
            latitude_deg=lat,
            tmin_c=tmin,
            tmax_c=tmax,
            solar_rad_mj_m2_day=rad,
            rh_mean_pct=rh,
            wind_2m_m_s=ws2m,
            elevation_m=elevation_m,
        )
        if eto_method == "fao56_penman_monteith":
            pm_days += 1
        else:
            hs_fallback_days += 1

        rows.append(
            {
                "Date": pd.Timestamp(d),
                "MinTemp": round(tmin, 2),
                "MaxTemp": round(tmax, 2),
                "Precipitation": round(rain_val, 2),
                "ReferenceET": eto,
            }
        )

    expected_days = (end_date - start_date).days + 1
    if len(rows) < 30:
        raise RuntimeError(
            f"Insufficient weather records ({len(rows)} valid days out of {expected_days} requested) "
            "from NASA POWER. Choose a completed historical season or earlier planting date."
        )

    df = pd.DataFrame(rows).sort_values("Date").reset_index(drop=True)
    missing_pct = round(max(0.0, (expected_days - len(df)) / max(1, expected_days) * 100.0), 1)
    warnings: List[str] = []

    if missing_core_days > 0 or missing_pct > 5.0:
        warnings.append(
            f"{missing_pct}% of requested calendar days were unavailable from NASA POWER (possible future dates or NRT lag)."
        )
    if hs_fallback_days > 0:
        warnings.append(
            f"{hs_fallback_days} day(s) used Hargreaves-Samani ETo fallback because solar radiation, RH, or wind was missing."
        )

    if missing_pct <= 5.0 and hs_fallback_days == 0:
        level = DataQualityLevel.HIGH
    elif missing_pct <= 20.0:
        level = DataQualityLevel.MODERATE
    else:
        level = DataQualityLevel.LOW

    report = DataQualityReport(
        level=level,
        source="NASA POWER AG Daily Point API (0.5°×0.625° gridded reanalysis)",
        eto_method="fao56_penman_monteith" if hs_fallback_days == 0 else "mixed_pm_and_hargreaves",
        missing_days_pct=missing_pct,
        coverage_days=len(df),
        bmd_status="not_configured (official Bangladesh Meteorological Department station API feed not connected)",
        warnings=warnings,
    )
    return df, report
