"""FAO-56 Penman-Monteith daily reference evapotranspiration (ETo, mm/day).

Source:
Allen, R.G., Pereira, L.S., Raes, D., Smith, M. (1998).
Crop evapotranspiration - Guidelines for computing crop water requirements.
FAO Irrigation and Drainage Paper 56, Chapter 3 & 4 (Equations 6, 7, 8, 11–14, 17–25, 37–39, 47).
"""

from __future__ import annotations

import math
from datetime import date
from typing import Optional, Tuple

SOLAR_CONSTANT_MJ_M2_MIN = 0.0820
STEFAN_BOLTZMANN_MJ_M2_K4_DAY = 4.903e-9
DEFAULT_ALBEDO = 0.23


def _saturation_vapor_pressure(temp_c: float) -> float:
    """FAO-56 Eq. 11: saturation vapor pressure (kPa)."""
    return 0.6108 * math.exp((17.27 * temp_c) / (temp_c + 237.3))


def _slope_vapor_pressure_curve(temp_mean_c: float) -> float:
    """FAO-56 Eq. 13: slope of saturation vapor pressure curve (kPa/°C)."""
    es = _saturation_vapor_pressure(temp_mean_c)
    return (4098.0 * es) / ((temp_mean_c + 237.3) ** 2)


def _psychrometric_constant(elevation_m: float) -> float:
    """FAO-56 Eq. 7 & 8: atmospheric pressure (kPa) and psychrometric constant (kPa/°C)."""
    pressure_kpa = 101.3 * (((293.0 - 0.0065 * elevation_m) / 293.0) ** 5.26)
    return 0.000665 * pressure_kpa


def _extraterrestrial_radiation(day_date: date, latitude_deg: float) -> float:
    """FAO-56 Eq. 21–25: daily extraterrestrial radiation Ra (MJ/m²/day)."""
    j = day_date.timetuple().tm_yday
    lat_rad = (math.pi / 180.0) * latitude_deg
    dr = 1.0 + 0.033 * math.cos((2.0 * math.pi / 365.0) * j)
    delta = 0.409 * math.sin((2.0 * math.pi / 365.0) * j - 1.39)
    tan_prod = max(-1.0, min(1.0, -math.tan(lat_rad) * math.tan(delta)))
    omega_s = math.acos(tan_prod)
    ra = (
        (24.0 * 60.0 / math.pi)
        * SOLAR_CONSTANT_MJ_M2_MIN
        * dr
        * (
            omega_s * math.sin(lat_rad) * math.sin(delta)
            + math.cos(lat_rad) * math.cos(delta) * math.sin(omega_s)
        )
    )
    return max(0.0, ra)


def adjust_wind_speed_to_2m(wind_speed_m_s: float, measured_height_m: float) -> float:
    """FAO-56 Eq. 47: logarithmic wind profile adjustment to 2m height."""
    if measured_height_m <= 0.5:
        raise ValueError("measured_height_m must be > 0.5 m")
    if abs(measured_height_m - 2.0) < 1e-6:
        return max(0.1, wind_speed_m_s)
    return max(0.1, wind_speed_m_s * (4.87 / math.log(67.8 * measured_height_m - 5.42)))


def compute_fao56_penman_monteith_eto(
    day_date: date,
    latitude_deg: float,
    tmin_c: float,
    tmax_c: float,
    solar_rad_mj_m2_day: Optional[float],
    rh_mean_pct: Optional[float],
    wind_2m_m_s: Optional[float],
    elevation_m: float = 10.0,
) -> Tuple[float, str]:
    """Compute daily ETo (mm/day) using FAO-56 Penman-Monteith.

    Falls back to FAO-56 Hargreaves-Samani (Eq. 52) ONLY if radiation, humidity,
    or wind inputs are absent — explicitly returning the method string so data
    quality reports stay honest.
    """
    tmean = (tmin_c + tmax_c) / 2.0
    ra = _extraterrestrial_radiation(day_date, latitude_deg)

    if solar_rad_mj_m2_day is None or rh_mean_pct is None or wind_2m_m_s is None:
        # FAO-56 Eq. 52: temperature-based Hargreaves-Samani estimate (explicitly flagged)
        td_range = max(0.0, tmax_c - tmin_c)
        eto_hs = 0.0023 * (tmean + 17.8) * math.sqrt(td_range) * (ra * 0.408)
        return round(max(0.0, eto_hs), 3), "hargreaves_samani_fallback"

    # Full FAO-56 Penman-Monteith
    delta = _slope_vapor_pressure_curve(tmean)
    gamma = _psychrometric_constant(elevation_m)

    es_tmin = _saturation_vapor_pressure(tmin_c)
    es_tmax = _saturation_vapor_pressure(tmax_c)
    es = (es_tmin + es_tmax) / 2.0

    rh = max(1.0, min(100.0, rh_mean_pct))
    ea = es * (rh / 100.0)

    rso = (0.75 + 2e-5 * elevation_m) * ra
    rs = max(0.0, min(solar_rad_mj_m2_day, rso if rso > 0 else solar_rad_mj_m2_day))
    rns = (1.0 - DEFAULT_ALBEDO) * rs

    rs_ratio = (rs / rso) if rso > 0 else 0.7
    rs_ratio = max(0.3, min(1.0, rs_ratio))

    t_max_k4 = (tmax_c + 273.16) ** 4
    t_min_k4 = (tmin_c + 273.16) ** 4
    rnl = (
        STEFAN_BOLTZMANN_MJ_M2_K4_DAY
        * ((t_max_k4 + t_min_k4) / 2.0)
        * (0.34 - 0.14 * math.sqrt(max(0.0, ea)))
        * (1.35 * rs_ratio - 0.35)
    )
    rn = rns - rnl
    g = 0.0  # Daily soil heat flux ≈ 0 (FAO-56 Eq. 42)
    u2 = max(0.1, wind_2m_m_s)

    numerator = 0.408 * delta * (rn - g) + gamma * (900.0 / (tmean + 273.0)) * u2 * (es - ea)
    denominator = delta + gamma * (1.0 + 0.34 * u2)
    eto = numerator / denominator if denominator > 0 else 0.0
    return round(max(0.0, eto), 3), "fao56_penman_monteith"
