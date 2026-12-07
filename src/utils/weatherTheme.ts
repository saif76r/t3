import nightCropImg from '../assets/images/weather_night_crop_field_1796649728584.jpg';
import sunnyCropImg from '../assets/images/weather_sunny_crop_field_1796649729242.jpg';
import rainyCropImg from '../assets/images/weather_rainy_crop_field_1796649730690.jpg';
import cloudyCropImg from '../assets/images/weather_cloudy_crop_field_1796649729202.jpg';

export const daySunnyCropImg = sunnyCropImg;
export const nightMoonCropImg = nightCropImg;

export type WeatherAtmosphereMode = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rainy' | 'storm' | 'fog' | 'night';

export interface WeatherVisualTheme {
  mode: WeatherAtmosphereMode;
  sceneImage: string;
  sceneAltBn: string;
  sceneAltEn: string;
  scrimClass: string;
  cardBgClass: string;
  accentGlowClass: string;
  secondaryGlowClass: string;
  subPanelClass: string;
  metricAccentClass: string;
  badgeClass: string;
  atmosphereLabelBn: string;
  atmosphereLabelEn: string;
}

export function isLocalNightTime(): boolean {
  const hour = new Date().getHours();
  return hour >= 18 || hour < 6;
}

export function resolveWeatherVisualTheme(params: {
  conditionEn?: string;
  iconSrc?: string;
  rainChance?: number;
  cloudCover?: number;
  temp?: number;
  isNightOverride?: boolean;
}): WeatherVisualTheme {
  const cond = String(params.conditionEn || '').toLowerCase();
  const icon = String(params.iconSrc || '').toLowerCase();
  const rainChance = Number(params.rainChance ?? 0);
  const cloudCover = Number(params.cloudCover ?? 0);
  const temp = Number(params.temp ?? 26);
  const nightNow = params.isNightOverride !== undefined ? params.isNightOverride : isLocalNightTime();

  let mode: WeatherAtmosphereMode = nightNow ? 'night' : 'sunny';

  if (cond.includes('thunder') || cond.includes('storm') || icon.includes('thunder') || icon.includes('storm')) {
    mode = 'storm';
  } else if (cond.includes('rain') || cond.includes('shower') || cond.includes('drizzle') || icon.includes('rain') || rainChance >= 60) {
    mode = 'rainy';
  } else if (cond.includes('fog') || cond.includes('mist') || cond.includes('haze') || icon.includes('fog')) {
    mode = 'fog';
  } else if (nightNow || cond.includes('night') || icon.includes('night')) {
    mode = 'night';
  } else if (cond.includes('overcast') || (cond.includes('cloud') && !cond.includes('partly')) || cloudCover >= 75) {
    mode = 'cloudy';
  } else if (cond.includes('clear') || cond.includes('sunny') || icon.includes('sunny')) {
    mode = 'sunny';
  } else {
    mode = 'partly-cloudy';
  }

  switch (mode) {
    case 'storm':
      return {
        mode,
        sceneImage: rainyCropImg,
        sceneAltBn: 'বজ্রবৃষ্টি ও মেঘাচ্ছন্ন ফসলের ক্ষেত',
        sceneAltEn: 'Stormy sky over lush crop field',
        scrimClass:
          'bg-gradient-to-r from-[#070E1A]/75 via-[#0B1628]/55 to-[#070E1A]/35',
        cardBgClass:
          'bg-gradient-to-br from-[#172033] via-[#1E293B] to-[#0F172A] border border-indigo-400/25 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.6)]',
        accentGlowClass: 'bg-indigo-400/25',
        secondaryGlowClass: 'bg-sky-400/20',
        subPanelClass: 'bg-black/28 backdrop-blur-md border border-white/18',
        metricAccentClass: 'text-amber-300',
        badgeClass: 'bg-indigo-400/20 backdrop-blur-md border-indigo-300/35 text-indigo-100',
        atmosphereLabelBn: 'বজ্রবৃষ্টি ও মেঘাচ্ছন্ন',
        atmosphereLabelEn: 'Stormy Sky',
      };
    case 'rainy':
      return {
        mode,
        sceneImage: rainyCropImg,
        sceneAltBn: 'বৃষ্টিস্নাত সবুজ ধানের ক্ষেত',
        sceneAltEn: 'Monsoon rainfall over green paddy field',
        scrimClass:
          'bg-gradient-to-r from-[#071D2E]/72 via-[#0B2B40]/52 to-[#071D2E]/32',
        cardBgClass:
          'bg-gradient-to-br from-[#0F3554] via-[#134E6F] to-[#0B2D48] border border-sky-300/25 shadow-[0_18px_40px_-14px_rgba(12,74,110,0.55)]',
        accentGlowClass: 'bg-sky-300/25',
        secondaryGlowClass: 'bg-teal-300/20',
        subPanelClass: 'bg-black/26 backdrop-blur-md border border-sky-200/22',
        metricAccentClass: 'text-cyan-200',
        badgeClass: 'bg-sky-400/20 backdrop-blur-md border-sky-200/40 text-sky-100',
        atmosphereLabelBn: 'বৃষ্টিস্নাত আকাশ',
        atmosphereLabelEn: 'Active Rainfall',
      };
    case 'fog':
      return {
        mode,
        sceneImage: cloudyCropImg,
        sceneAltBn: 'কুয়াশাচ্ছন্ন ফসলের মাঠ',
        sceneAltEn: 'Misty morning over crop field',
        scrimClass:
          'bg-gradient-to-r from-[#0D1E24]/72 via-[#162C33]/52 to-[#0D1E24]/32',
        cardBgClass:
          'bg-gradient-to-br from-[#334155] via-[#3F5368] to-[#1E3A34] border border-slate-300/30 shadow-[0_18px_40px_-14px_rgba(51,65,85,0.45)]',
        accentGlowClass: 'bg-slate-200/25',
        secondaryGlowClass: 'bg-emerald-300/15',
        subPanelClass: 'bg-black/26 backdrop-blur-md border border-white/22',
        metricAccentClass: 'text-amber-200',
        badgeClass: 'bg-white/15 backdrop-blur-md border-white/30 text-slate-100',
        atmosphereLabelBn: 'কুয়াশা ও আর্দ্র আবহাওয়া',
        atmosphereLabelEn: 'Misty & Humid',
      };
    case 'night':
      return {
        mode,
        sceneImage: nightCropImg,
        sceneAltBn: 'তারাময় রাতের আকাশ ও সবুজ ধানের ক্ষেত',
        sceneAltEn: 'Starlit dark night sky over emerald rice paddy fields',
        scrimClass:
          'bg-gradient-to-r from-[#050C1D]/72 via-[#071529]/52 to-[#050C1D]/34',
        cardBgClass:
          'bg-gradient-to-br from-[#0B1437] via-[#11224D] to-[#09292B] border border-indigo-300/25 shadow-[0_18px_40px_-14px_rgba(11,20,55,0.65)]',
        accentGlowClass: 'bg-indigo-400/25',
        secondaryGlowClass: 'bg-emerald-400/20',
        subPanelClass: 'bg-black/28 backdrop-blur-md border border-white/18',
        metricAccentClass: 'text-amber-200',
        badgeClass: 'bg-indigo-400/20 backdrop-blur-md border-indigo-200/35 text-indigo-100',
        atmosphereLabelBn: 'রাতের আকাশ',
        atmosphereLabelEn: 'Night Sky',
      };
    case 'cloudy':
      return {
        mode,
        sceneImage: cloudyCropImg,
        sceneAltBn: 'মেঘলা আকাশ ও সবুজ ফসলের ক্ষেত',
        sceneAltEn: 'Cloudy daylight sky over green crop fields',
        scrimClass:
          'bg-gradient-to-r from-[#092226]/72 via-[#0F3135]/52 to-[#092226]/32',
        cardBgClass:
          'bg-gradient-to-br from-[#1C4742] via-[#265A64] to-[#173A4A] border border-teal-200/25 shadow-[0_18px_40px_-14px_rgba(23,58,74,0.48)]',
        accentGlowClass: 'bg-teal-300/20',
        secondaryGlowClass: 'bg-sky-300/15',
        subPanelClass: 'bg-black/26 backdrop-blur-md border border-white/20',
        metricAccentClass: 'text-amber-300',
        badgeClass: 'bg-white/15 backdrop-blur-md border-white/30 text-white',
        atmosphereLabelBn: 'মেঘলা আবহাওয়া',
        atmosphereLabelEn: 'Cloud Cover',
      };
    case 'sunny':
      return {
        mode,
        sceneImage: sunnyCropImg,
        sceneAltBn: 'সকালের উজ্জ্বল সূর্য ও সবুজ ধানের ক্ষেত',
        sceneAltEn: 'Bright morning sunlight over vibrant green rice paddy fields',
        scrimClass:
          'bg-gradient-to-r from-[#072B1C]/68 via-[#0B3D28]/48 to-[#072B1C]/28',
        cardBgClass:
          temp >= 33
            ? 'bg-gradient-to-br from-[#9A4E0B] via-[#0F5C3B] to-[#0A422B] border border-amber-300/30 shadow-[0_18px_40px_-14px_rgba(154,78,11,0.45)]'
            : 'bg-gradient-to-br from-[#0E6B47] via-[#147452] to-[#0B4F38] border border-emerald-200/30 shadow-[0_18px_40px_-14px_rgba(14,107,71,0.48)]',
        accentGlowClass: 'bg-amber-300/35',
        secondaryGlowClass: 'bg-emerald-300/20',
        subPanelClass: 'bg-black/25 backdrop-blur-md border border-white/22',
        metricAccentClass: 'text-amber-200',
        badgeClass: 'bg-amber-300/20 backdrop-blur-md border-amber-200/45 text-amber-50',
        atmosphereLabelBn: temp >= 33 ? 'উষ্ণ ও রৌদ্রোজ্জ্বল' : 'রৌদ্রোজ্জ্বল সকাল',
        atmosphereLabelEn: temp >= 33 ? 'Hot & Sunny' : 'Bright Morning Sun',
      };
    case 'partly-cloudy':
    default:
      return {
        mode: 'partly-cloudy',
        sceneImage: sunnyCropImg,
        sceneAltBn: 'সকালের রোদ ও সবুজ ধানের ক্ষেত',
        sceneAltEn: 'Morning sunshine and clouds over crop fields',
        scrimClass:
          'bg-gradient-to-r from-[#082C1E]/68 via-[#0C3E2A]/48 to-[#082C1E]/28',
        cardBgClass:
          'bg-gradient-to-br from-[#0D5B3A] via-[#0F684A] to-[#094331] border border-emerald-200/25 shadow-[0_18px_40px_-14px_rgba(11,83,52,0.48)]',
        accentGlowClass: 'bg-amber-200/25',
        secondaryGlowClass: 'bg-sky-300/20',
        subPanelClass: 'bg-black/25 backdrop-blur-md border border-white/20',
        metricAccentClass: 'text-amber-300',
        badgeClass: 'bg-white/15 backdrop-blur-md border-white/35 text-white',
        atmosphereLabelBn: 'আংশিক মেঘলা ও স্নিগ্ধ',
        atmosphereLabelEn: 'Partly Cloudy',
      };
  }
}
