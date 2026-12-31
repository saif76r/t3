import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, 
  Calculator, 
  Plus, 
  Trash2, 
  ReceiptText, 
  Coins, 
  Sprout, 
  Bug, 
  ShieldAlert, 
  Wheat, 
  Droplets, 
  Tractor, 
  Users, 
  Package, 
  AlertTriangle, 
  Copy, 
  Check, 
  RotateCcw,
  Cloud
} from 'lucide-react';
import { Language, SupplyCategoryType, SupplyExpenseItem, CropSaleRecord } from '../types';
import { 
  syncExpenseToFirestore, 
  removeExpenseFromFirestore, 
  syncCropSaleToFirestore, 
  subscribeToUserExpenses, 
  subscribeToUserCropSale,
  syncCalculatorSummaryToFirestore,
  clearAllExpensesFromFirestore,
  getActiveFarmerId,
  normalizePhone
} from '../lib/firestoreService';
import { toBnDigits } from '../utils/agronomicEngine';

interface SuppliesCalculatorProps {
  language: Language;
  onBack: () => void;
  onOpenChatWithTopic?: (topic: string) => void;
  currentUser?: { name: string; phone: string; district: string; landSize: string } | null;
}

interface CategoryConfig {
  id: SupplyCategoryType;
  nameBn: string;
  nameEn: string;
  icon: React.ReactNode;
  bgLight: string;
  textColor: string;
  defaultUnit: string;
  suggestionsBn: string[];
  suggestionsEn: string[];
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: 'fertilizer',
    nameBn: 'সার',
    nameEn: 'Fertilizer',
    icon: <Sprout className="w-4 h-4" />,
    bgLight: 'bg-emerald-50/85 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30',
    textColor: 'text-emerald-700 dark:text-emerald-300',
    defaultUnit: 'কেজি',
    suggestionsBn: ['ইউরিয়া সার', 'টিএসপি (TSP)', 'ডিএপি (DAP)', 'এমওপি (পটাশ)', 'জিপসাম', 'জিংক সালফেট', 'বোরন'],
    suggestionsEn: ['Urea', 'TSP', 'DAP', 'MoP (Potash)', 'Gypsum', 'Zinc Sulphate', 'Boron'],
  },
  {
    id: 'pesticide',
    nameBn: 'কীটনাশক',
    nameEn: 'Insecticide',
    icon: <Bug className="w-4 h-4" />,
    bgLight: 'bg-amber-50/85 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
    textColor: 'text-amber-700 dark:text-amber-300',
    defaultUnit: 'প্যাকেট',
    suggestionsBn: ['ক্লোরানট্রানিলিপ্রোল (কোরাজেন)', 'পাইমেট্রোজিন (চেস)', 'ইমিডাক্লোপ্রিড (DAE পরামর্শে)', 'নিম তেল (জৈব বালাইনাশক)', 'ফেরোমোন ফাঁদ'],
    suggestionsEn: ['Chlorantraniliprole (Coragen)', 'Pymetrozine (Chess)', 'Imidacloprid (DAE advised)', 'Neem Oil (Organic)', 'Pheromone Trap'],
  },
  {
    id: 'fungicide',
    nameBn: 'ছত্রাকনাশক',
    nameEn: 'Fungicide',
    icon: <ShieldAlert className="w-4 h-4" />,
    bgLight: 'bg-purple-50/85 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-400/30',
    textColor: 'text-purple-700 dark:text-purple-300',
    defaultUnit: 'প্যাকেট',
    suggestionsBn: ['ম্যানকোজেব ৮০% ডব্লিউপি', 'নাটিভো (Nativo)', 'কার্বেনডাজিম ৫০%', 'এমিস্টার টপ', 'ট্রাইসাইক্লাজোল (ব্লাস্ট)'],
    suggestionsEn: ['Mancozeb 80% WP', 'Nativo 75 WG', 'Carbendazim 50%', 'Amistar Top', 'Tricyclazole 75% WP'],
  },
  {
    id: 'seed',
    nameBn: 'বীজ ও চারা',
    nameEn: 'Seeds & Seedlings',
    icon: <Wheat className="w-4 h-4" />,
    bgLight: 'bg-green-50/85 text-green-700 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-400/30',
    textColor: 'text-green-700 dark:text-green-300',
    defaultUnit: 'কেজি',
    suggestionsBn: ['উন্নত ধান বীজ (ব্রি-২৮/৮৯)', 'উন্নত আলু বীজ (ডায়মন্ড)', 'হাইব্রিড ভুট্টা বীজ', 'সবজির চারা'],
    suggestionsEn: ['Rice Seed (BRRI)', 'Potato Seed (Diamant)', 'Hybrid Maize', 'Vegetable Seedlings'],
  },
  {
    id: 'irrigation',
    nameBn: 'সেচ ও জ্বালানি',
    nameEn: 'Irrigation & Fuel',
    icon: <Droplets className="w-4 h-4" />,
    bgLight: 'bg-blue-50/85 text-blue-700 border-blue-200 dark:bg-sky-500/15 dark:text-blue-300 dark:border-sky-400/30',
    textColor: 'text-blue-700 dark:text-blue-300',
    defaultUnit: 'টাকা',
    suggestionsBn: ['টিউবওয়েল সেচ খরচ', 'পাম্পের ডিজেল জ্বালানি', 'মোটর বিদ্যুৎ বিল', 'ড্রেনেজ নালা তৈরি'],
    suggestionsEn: ['Tubewell Irrigation', 'Pump Diesel', 'Electricity Bill', 'Canal Maintenance'],
  },
  {
    id: 'tillage',
    nameBn: 'জমি চাষ ও প্রস্তুতি',
    nameEn: 'Tillage & Prep',
    icon: <Tractor className="w-4 h-4" />,
    bgLight: 'bg-orange-50/85 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/30',
    textColor: 'text-orange-700 dark:text-orange-300',
    defaultUnit: 'ঘণ্টা',
    suggestionsBn: ['পাওয়ার টিলার চাষ ভাড়া', 'ট্রাক্টর গভীর চাষ', 'মই দিয়ে জমি সমান করা', 'আইল মেরামত'],
    suggestionsEn: ['Power Tiller Rent', 'Tractor Tillage', 'Land Leveling', 'Field Border Repair'],
  },
  {
    id: 'labor',
    nameBn: 'শ্রমিক খরচ',
    nameEn: 'Labor Cost',
    icon: <Users className="w-4 h-4" />,
    bgLight: 'bg-rose-50/85 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/30',
    textColor: 'text-rose-700 dark:text-rose-300',
    defaultUnit: 'জন',
    suggestionsBn: ['চারা রোপণ শ্রমিক', 'আগাছা নিড়ানি শ্রমিক', 'ওষুধ স্প্রে শ্রমিক', 'ফসল কাটা ও মাড়াই'],
    suggestionsEn: ['Planting Labor', 'Weeding Labor', 'Spray Labor', 'Harvesting Labor'],
  },
  {
    id: 'transport_other',
    nameBn: 'পরিবহন ও অন্যান্য',
    nameEn: 'Transport & Other',
    icon: <Package className="w-4 h-4" />,
    bgLight: 'bg-slate-100/85 text-slate-700 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/15',
    textColor: 'text-slate-700 dark:text-slate-300',
    defaultUnit: 'বস্তা',
    suggestionsBn: ['খালি বস্তা ক্রয়', 'হাটে ভ্যান পরিবহন ভাড়া', 'লোডিং ও আনলোডিং', 'পলিথিন ও দড়ি'],
    suggestionsEn: ['Sacks / Bags', 'Transport Van', 'Loading/Unloading', 'Rope & Cover'],
  },
];

const UNIT_OPTIONS_BN = ['কেজি', 'বস্তা', 'প্যাকেট', 'লিটার', 'মিলি', 'গ্রাম', 'মণ', 'জন', 'ঘণ্টা', 'দিন', 'টি'];
const UNIT_OPTIONS_EN = ['Kg', 'Bag', 'Packet', 'Liter', 'ml', 'Gram', 'Mon (40kg)', 'Person', 'Hours', 'Days', 'Pcs'];

const STORAGE_KEY = 'krishi_user_supplies_data';

export const SuppliesCalculator: React.FC<SuppliesCalculatorProps> = ({
  language,
  onBack,
  onOpenChatWithTopic,
  currentUser,
}) => {
  const isBn = language === 'bn';

  // Compute effective farmer UID or normalized phone for cloud storage
  const effectiveFarmerId = currentUser?.phone 
    ? normalizePhone(currentUser.phone) 
    : getActiveFarmerId();

  // State: Expense items (Clean start: no demo items)
  const [expenseItems, setExpenseItems] = useState<SupplyExpenseItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.items && Array.isArray(parsed.items)) {
          // Filter out any legacy demo preset items
          return parsed.items.filter((it: SupplyExpenseItem) => !it.id?.startsWith('preset-') && !it.id?.startsWith('init-'));
        }
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // State: Crop Sale / Revenue Info (Clean start: no demo numbers)
  const [cropSale, setCropSale] = useState<CropSaleRecord>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.cropSale && typeof parsed.cropSale.totalSaleAmount === 'number') {
          return parsed.cropSale;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return {
      cropName: '',
      totalSaleAmount: 0,
    };
  });

  // Active View Tab
  const [activeTab, setActiveTab] = useState<'expenses' | 'revenue'>('expenses');

  // Expense form inputs
  const [selectedCategory, setSelectedCategory] = useState<SupplyCategoryType>('fertilizer');
  const [itemName, setItemName] = useState<string>('');
  const [itemAmount, setItemAmount] = useState<string>('');
  const [itemUnit, setItemUnit] = useState<string>(isBn ? 'কেজি' : 'Kg');
  const [itemCost, setItemCost] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Sale form inputs
  const [saleMode, setSaleMode] = useState<'direct' | 'calculate'>('direct');
  const [saleCropName, setSaleCropName] = useState<string>(cropSale.cropName || '');
  const [saleTotalInput, setSaleTotalInput] = useState<string>(cropSale.totalSaleAmount > 0 ? String(cropSale.totalSaleAmount) : '');
  const [saleQtyInput, setSaleQtyInput] = useState<string>(cropSale.quantity ? String(cropSale.quantity) : '');
  const [saleUnitInput, setSaleUnitInput] = useState<string>(cropSale.unit || (isBn ? 'মণ' : 'Mon'));
  const [saleRateInput, setSaleRateInput] = useState<string>(cropSale.pricePerUnit ? String(cropSale.pricePerUnit) : '');
  const [saleSavedNotice, setSaleSavedNotice] = useState<boolean>(false);

  // Copied alert
  const [hasCopied, setHasCopied] = useState<boolean>(false);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          items: expenseItems,
          cropSale,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch (e) {
      console.warn('Storage save failed', e);
    }
  }, [expenseItems, cropSale]);

  // Live sync with Firestore
  useEffect(() => {
    if (!effectiveFarmerId || effectiveFarmerId === 'default_farmer') return;

    const unsubExpenses = subscribeToUserExpenses(effectiveFarmerId, (remoteItems) => {
      if (remoteItems) {
        setExpenseItems(remoteItems);
      }
    });

    const unsubSale = subscribeToUserCropSale(effectiveFarmerId, (remoteSale) => {
      if (remoteSale) {
        setCropSale(remoteSale);
        if (remoteSale.totalSaleAmount) {
          setSaleTotalInput(String(remoteSale.totalSaleAmount));
        }
        if (remoteSale.cropName) {
          setSaleCropName(remoteSale.cropName);
        }
      }
    });

    return () => {
      unsubExpenses();
      unsubSale();
    };
  }, [effectiveFarmerId]);

  // Current selected category config
  const currentCategoryConfig = useMemo(() => {
    return CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];
  }, [selectedCategory]);

  const handleSelectCategory = (catId: SupplyCategoryType) => {
    setSelectedCategory(catId);
    const cat = CATEGORIES.find((c) => c.id === catId);
    if (cat) {
      setItemUnit(isBn ? cat.defaultUnit : (cat.defaultUnit === 'কেজি' ? 'Kg' : cat.defaultUnit === 'প্যাকেট' ? 'Packet' : 'Pcs'));
    }
    setFormError(null);
  };

  // Add Item to Expense list
  const handleAddExpense = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = itemName.trim();
    const parsedCost = parseFloat(itemCost);
    const parsedAmount = parseFloat(itemAmount) || 1;

    if (!cleanName) {
      setFormError(isBn ? 'অনুগ্রহ করে উপকরণের নাম লিখুন বা সাজেশন থেকে বেছে নিন।' : 'Please enter or pick an item name.');
      return;
    }
    if (isNaN(parsedCost) || parsedCost <= 0) {
      setFormError(isBn ? 'অনুগ্রহ করে সঠিক খরচের টাকা (৳) লিখুন।' : 'Please enter a valid cost in Tk.');
      return;
    }

    const newItem: SupplyExpenseItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      category: selectedCategory,
      name: cleanName,
      amount: parsedAmount,
      unit: itemUnit,
      cost: parsedCost,
      dateAdded: new Date().toLocaleDateString(),
    };

    setExpenseItems((prev) => [newItem, ...prev]);
    setItemName('');
    setItemAmount('');
    setItemCost('');
    setFormError(null);

    // Sync to Firestore cloud
    syncExpenseToFirestore(newItem, effectiveFarmerId).catch((err) => console.warn('Firestore sync note:', err));
  };

  const handleRemoveExpense = (id: string) => {
    setExpenseItems((prev) => prev.filter((item) => item.id !== id));
    // Remove from Firestore cloud
    removeExpenseFromFirestore(id, effectiveFarmerId).catch((err) => console.warn('Firestore remove note:', err));
  };

  const handleClearAll = () => {
    const confirmMsg = isBn ? 'আপনি কি সব হিসাব মুছে নতুন করে শুরু করতে চান?' : 'Are you sure you want to clear all calculations?';
    if (window.confirm(confirmMsg)) {
      setExpenseItems([]);
      setCropSale({ cropName: '', totalSaleAmount: 0 });
      setSaleCropName('');
      setSaleTotalInput('');
      setSaleQtyInput('');
      setSaleRateInput('');
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        console.error(e);
      }
      // Clear in Firebase Firestore
      clearAllExpensesFromFirestore(effectiveFarmerId).catch((err) =>
        console.warn('Firestore clear error:', err)
      );
    }
  };

  // Update Sale Amount
  const handleUpdateCropSale = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    let finalAmount = 0;
    let qty: number | undefined = undefined;
    let rate: number | undefined = undefined;

    if (saleMode === 'calculate') {
      const q = parseFloat(saleQtyInput) || 0;
      const r = parseFloat(saleRateInput) || 0;
      finalAmount = Math.round(q * r);
      qty = q;
      rate = r;
      setSaleTotalInput(String(finalAmount));
    } else {
      finalAmount = parseFloat(saleTotalInput) || 0;
    }

    const updatedSale: CropSaleRecord = {
      cropName: saleCropName.trim(),
      quantity: qty,
      unit: saleUnitInput,
      pricePerUnit: rate,
      totalSaleAmount: finalAmount,
    };

    setCropSale(updatedSale);
    // Sync to Firestore
    syncCropSaleToFirestore(updatedSale, effectiveFarmerId).catch((err) => console.warn('Firestore sale sync note:', err));

    setSaleSavedNotice(true);
    setTimeout(() => setSaleSavedNotice(false), 2000);
  };

  // Calculations
  const totalCost = useMemo(() => {
    return expenseItems.reduce((acc, curr) => acc + (Number(curr.cost) || 0), 0);
  }, [expenseItems]);

  const totalRevenue = useMemo(() => {
    return Number(cropSale.totalSaleAmount) || 0;
  }, [cropSale]);

  const netResult = useMemo(() => {
    return totalRevenue - totalCost;
  }, [totalRevenue, totalCost]);

  const isProfit = netResult > 0;
  const isLoss = netResult < 0;

  const profitMarginPercent = useMemo(() => {
    if (totalCost === 0) return 0;
    return Math.round((Math.abs(netResult) / totalCost) * 100);
  }, [netResult, totalCost]);

  // Auto-sync calculated summary (total cost, revenue, profit/loss) to Firestore
  useEffect(() => {
    if (!effectiveFarmerId || effectiveFarmerId === 'default_farmer') return;

    syncCalculatorSummaryToFirestore(
      {
        userId: effectiveFarmerId,
        totalCost,
        totalRevenue,
        netProfitLoss: netResult,
        status: isProfit ? 'profit' : isLoss ? 'loss' : 'breakeven',
        expensesCount: expenseItems.length,
        cropName: cropSale.cropName || '',
        updatedAt: new Date().toISOString(),
      },
      effectiveFarmerId
    ).catch((err) => console.warn('Firestore summary sync error:', err));
  }, [totalCost, totalRevenue, netResult, isProfit, isLoss, expenseItems.length, cropSale.cropName, effectiveFarmerId]);

  // Grouped by Category
  const categorySummary = useMemo(() => {
    const map: Record<SupplyCategoryType, number> = {
      fertilizer: 0,
      pesticide: 0,
      fungicide: 0,
      seed: 0,
      irrigation: 0,
      labor: 0,
      tillage: 0,
      transport_other: 0,
    };
    expenseItems.forEach((item) => {
      if (map[item.category] !== undefined) {
        map[item.category] += item.cost;
      }
    });
    return map;
  }, [expenseItems]);

  const formatMoney = (val: number) => {
    const formatted = Math.abs(val).toLocaleString('en-IN');
    return isBn ? toBnDigits(formatted) : formatted;
  };

  // Copy statement to clipboard
  const handleCopySummary = () => {
    const statement = `
══════════════════════════════
🌱 স্মার্ট এ্যারো ফিল্ড - কৃষি ইনপুট ও লাভ-ক্ষতির হিসাব
══════════════════════════════
${cropSale.cropName ? `ফসল: ${cropSale.cropName}\n` : ''}তারিখ: ${new Date().toLocaleDateString()}

【মোট উপকরণ খরচ】: ৳ ${formatMoney(totalCost)}
${expenseItems.map((item, i) => `${i + 1}. ${item.name} (${item.amount} ${item.unit}): ৳ ${formatMoney(item.cost)}`).join('\n')}

【ফসল বিক্রির আয়】: ৳ ${formatMoney(totalRevenue)}
${cropSale.quantity ? `পরিমাণ: ${cropSale.quantity} ${cropSale.unit} × ৳${cropSale.pricePerUnit}` : ''}
------------------------------
【ফলাফল】: ${isProfit ? `🎉 নিট লাভ: +৳ ${formatMoney(netResult)} (${profitMarginPercent}%)` : isLoss ? `⚠️ নিট ক্ষতি: -৳ ${formatMoney(netResult)} (${profitMarginPercent}%)` : 'সমান সমান (ব্রেক-ইভেন)'}
══════════════════════════════
    `.trim();

    navigator.clipboard?.writeText(statement);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2500);
  };

  return (
    <div className="space-y-4 pb-24 max-w-4xl mx-auto">
      {/* Clean Header */}
      <div className="flex items-center justify-between glass-hero-emerald text-white rounded-3xl p-4 sm:p-5">
        <div className="flex items-center space-x-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md active:scale-95 text-white transition-all flex-shrink-0 cursor-pointer border border-white/25"
            title={isBn ? 'ফিরে যান' : 'Go back'}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black tracking-tight truncate">
              {isBn ? 'উপকরণ খরচ ও লাভ-ক্ষতি ক্যালকুলেটর' : 'Supplies & Profit/Loss Calculator'}
            </h2>
            <p className="text-[11px] text-emerald-100/90 truncate">
              {isBn ? 'সার, কীটনাশক ও বীজের হিসাব এবং ফসল বিক্রির লাভ-ক্ষতি' : 'Input expenses & crop sales net profit/loss'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Cloud sync indicator */}
          <div 
            className="flex items-center space-x-1 bg-white/15 backdrop-blur-md border border-white/25 text-emerald-100 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-xl whitespace-nowrap"
            title="Firebase Firestore Cloud Connected"
          >
            <Cloud className="w-3.5 h-3.5 text-[#D8E9A8]" />
            <span className="hidden xs:inline">{isBn ? 'ক্লাউড সিঙ্কড' : 'Cloud Synced'}</span>
          </div>

          {(expenseItems.length > 0 || totalRevenue > 0) && (
            <button
              type="button"
              onClick={handleClearAll}
              className="flex-shrink-0 px-2.5 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-rose-600/80 backdrop-blur-md text-white text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer"
              title={isBn ? 'নতুন হিসাব শুরু করুন' : 'Clear all'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isBn ? 'নতুন হিসাব' : 'Reset'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Clean 3-Metric Summary Bar */}
      <div id="tour-supplies-summary-bar" className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-3 divide-x divide-slate-200/60 dark:divide-white/15 text-center">
          <div className="px-2">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isBn ? 'মোট খরচ' : 'Total Cost'}
            </span>
            <span className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 block mt-0.5 font-mono-tabular">
              ৳ {formatMoney(totalCost)}
            </span>
            <span className="text-[10px] text-slate-400 font-mono-tabular">
              {expenseItems.length} {isBn ? 'টি উপকরণ' : 'items'}
            </span>
          </div>

          <div className="px-2">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isBn ? 'ফসল বিক্রি' : 'Crop Sales'}
            </span>
            <span className="text-base sm:text-lg font-black text-sky-600 dark:text-sky-400 block mt-0.5 font-mono-tabular">
              ৳ {formatMoney(totalRevenue)}
            </span>
            <span className="text-[10px] text-slate-400 truncate block">
              {cropSale.cropName || (isBn ? 'বিক্রির আয়' : 'Revenue')}
            </span>
          </div>

          <div className="px-2">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isBn ? 'নিট লাভ / ক্ষতি' : 'Net Result'}
            </span>
            <span className={`text-base sm:text-lg font-black block mt-0.5 font-mono-tabular ${
              isProfit ? 'text-emerald-600 dark:text-emerald-400' : isLoss ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'
            }`}>
              {isProfit && '+'}
              {isLoss && '-'}
              ৳ {formatMoney(netResult)}
            </span>
            <span className="text-[10px] font-bold">
              {isProfit ? (
                <span className="text-emerald-800 dark:text-emerald-200 bg-emerald-100/80 dark:bg-emerald-500/20 px-1.5 py-0.5 rounded font-mono-tabular">
                  {isBn ? `লাভ +${profitMarginPercent}%` : `Profit +${profitMarginPercent}%`}
                </span>
              ) : isLoss ? (
                <span className="text-rose-800 dark:text-rose-200 bg-rose-100/80 dark:bg-rose-500/20 px-1.5 py-0.5 rounded font-mono-tabular">
                  {isBn ? `ক্ষতি -${profitMarginPercent}%` : `Loss -${profitMarginPercent}%`}
                </span>
              ) : (
                <span className="text-slate-400">{isBn ? 'ব্যালেন্স' : 'Balance'}</span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Clean 2-Tab Navigation */}
      <div id="tour-supplies-tabs-bar" className="grid grid-cols-2 gap-1.5 p-1.5 glass-panel-subtle rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveTab('expenses')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'expenses'
              ? 'glass-hero-emerald text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>{isBn ? '১. উপকরণ খরচ যোগ' : '1. Input Expenses'}</span>
          {expenseItems.length > 0 && (
            <span className="font-mono-tabular text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-500/20 text-[#1E5128] dark:text-emerald-200">
              {expenseItems.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('revenue')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'revenue'
              ? 'glass-hero-emerald text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>{isBn ? '২. ফসল বিক্রি ও লাভ-ক্ষতি' : '2. Sales & Net Profit'}</span>
          {totalRevenue > 0 && (
            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-sky-100/80 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200">
              ৳
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: INPUT EXPENSES */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          {/* Add Expense Form Card */}
          <div id="tour-supplies-form-card" className="glass-panel p-4 sm:p-5 rounded-3xl space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider block mb-2">
                {isBn ? 'উপকরণের ধরন নির্বাচন করুন:' : 'Select Category:'}
              </label>

              {/* Clean Category Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center space-x-2 cursor-pointer ${
                        isSelected
                          ? 'glass-hero-emerald text-white border-emerald-400/50 shadow-sm'
                          : 'glass-panel-subtle text-slate-800 dark:text-slate-100 hover:bg-white/80 dark:hover:bg-white/10'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'bg-white/15 text-white' : 'bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/15'
                      }`}>
                        {cat.icon}
                      </div>
                      <span className="text-xs font-bold truncate">
                        {isBn ? cat.nameBn : cat.nameEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Suggestions based on selected category */}
            <div className="pt-2 border-t border-slate-200/70 dark:border-white/15">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">
                {isBn ? `দ্রুত সাজেশন (${currentCategoryConfig.nameBn}):` : `Suggestions:`}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(isBn ? currentCategoryConfig.suggestionsBn : currentCategoryConfig.suggestionsEn).map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setItemName(sug);
                      setFormError(null);
                    }}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      itemName === sug
                        ? 'glass-hero-emerald text-white border-emerald-400/50'
                        : 'glass-panel-subtle text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/12 hover:border-emerald-300 dark:hover:border-emerald-400/40'
                    }`}
                  >
                    + {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Input fields */}
            <form onSubmit={handleAddExpense} className="pt-2 border-t border-slate-200/50 dark:border-white/10 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isBn ? 'উপকরণের নাম' : 'Item Name'}
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={isBn ? 'যেমন: ইউরিয়া সার, নাটিভো, আলু বীজ, সেচ ডিজেল...' : 'e.g. Urea, Seedlings, Spray...'}
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {isBn ? 'পরিমাণ' : 'Quantity'}
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    value={itemAmount}
                    onChange={(e) => setItemAmount(e.target.value)}
                    placeholder="যেমন: ৫০"
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {isBn ? 'একক' : 'Unit'}
                  </label>
                  <select
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100"
                  >
                    {(isBn ? UNIT_OPTIONS_BN : UNIT_OPTIONS_EN).map((u, i) => (
                      <option key={i} value={u} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {isBn ? 'খরচ (টাকা ৳)' : 'Cost (Tk)'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 dark:text-slate-400">৳</span>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={itemCost}
                      onChange={(e) => {
                        setItemCost(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="যেমন: ১৩৫০"
                      className="w-full glass-input rounded-xl pl-7 pr-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="p-2.5 bg-rose-50/80 dark:bg-rose-500/15 backdrop-blur-md border border-rose-200/80 dark:border-rose-400/30 text-rose-800 dark:text-rose-200 rounded-xl text-xs font-medium flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'তালিকায় খরচ যোগ করুন' : 'Add Expense'}</span>
              </button>
            </form>
          </div>

          {/* Expense Entries List */}
          <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-white/10">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                {isBn ? 'খরচের তালিকা' : 'Recorded Expenses'}
              </span>
              <span className="text-xs font-black text-rose-600 dark:text-rose-400 font-mono-tabular">
                {isBn ? 'মোট: ৳ ' : 'Total: ৳ '}{formatMoney(totalCost)}
              </span>
            </div>

            {expenseItems.length === 0 ? (
              <div className="text-center py-8 px-4 glass-panel-subtle rounded-2xl border border-dashed border-slate-300/70 dark:border-white/20">
                <ReceiptText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {isBn ? 'এখনো কোনো খরচ যোগ করা হয়নি' : 'No expenses added yet'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm mx-auto">
                  {isBn 
                    ? 'উপরের ফরম থেকে আপনার কেনা সার, বীজ, কীটনাশক বা সেচ খরচের নাম ও টাকা লিখে যোগ করুন।' 
                    : 'Fill in the form above to add your purchased supplies and farm expenses.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {expenseItems.map((item) => {
                  const cat = CATEGORIES.find((c) => c.id === item.category) || CATEGORIES[0];
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/10 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${cat.bgLight} border`}>
                          {cat.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-1.5 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded bg-white/70 dark:bg-white/10 border border-slate-200/70 dark:border-white/15">
                              {isBn ? cat.nameBn : cat.nameEn}
                            </span>
                          </div>
                          {item.amount > 0 && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block font-mono-tabular">
                              {item.amount} {item.unit}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white font-mono-tabular">
                          ৳ {formatMoney(item.cost)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExpense(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/15 active:scale-95 transition-all cursor-pointer"
                          title={isBn ? 'মুছুন' : 'Delete'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setActiveTab('revenue')}
                  className="w-full mt-2 py-2.5 bg-emerald-50/75 dark:bg-emerald-500/15 backdrop-blur-md hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-[#1E5128] dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-400/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <span>{isBn ? 'পরের ধাপ: ফসল বিক্রি ও লাভ-ক্ষতি দেখুন →' : 'Next: Crop Sales & Net Profit →'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CROP SALES & NET PROFIT/LOSS */}
      {activeTab === 'revenue' && (
        <div className="space-y-4">
          {/* Sale Input Form */}
          <div className="glass-panel p-4 sm:p-5 rounded-3xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-white/10">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {isBn ? 'ফসল বিক্রির আয় (Crop Sales)' : 'Crop Sales Revenue'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isBn ? 'ফসল বিক্রি করে আপনি মোট কত টাকা পেয়েছেন?' : 'Enter the total income from selling your harvest'}
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateCropSale} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isBn ? 'ফসলের নাম (ঐচ্ছিক)' : 'Crop Name (Optional)'}
                </label>
                <input
                  type="text"
                  value={saleCropName}
                  onChange={(e) => setSaleCropName(e.target.value)}
                  placeholder={isBn ? 'যেমন: আমন ধান, গোল আলু, ভুট্টা...' : 'e.g. Rice, Potato, Maize...'}
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100"
                />
              </div>

              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 glass-panel-subtle rounded-xl">
                <button
                  type="button"
                  onClick={() => setSaleMode('direct')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    saleMode === 'direct' ? 'glass-hero-emerald text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isBn ? 'সরাসরি মোট বিক্রির টাকা' : 'Direct Total Sales (Tk)'}
                </button>
                <button
                  type="button"
                  onClick={() => setSaleMode('calculate')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    saleMode === 'calculate' ? 'glass-hero-emerald text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isBn ? 'পরিমাণ × দর হিসাব' : 'Qty × Rate Calculation'}
                </button>
              </div>

              {saleMode === 'direct' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {isBn ? 'মোট বিক্রির টাকা (৳)' : 'Total Sale Amount (Tk)'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 dark:text-slate-400">৳</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={saleTotalInput}
                      onChange={(e) => setSaleTotalInput(e.target.value)}
                      placeholder={isBn ? 'যেমন: ৪৫০৫০' : 'e.g. 45000'}
                      className="w-full glass-input rounded-xl pl-8 pr-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {isBn ? 'উৎপাদন পরিমাণ' : 'Yield Quantity'}
                    </label>
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      value={saleQtyInput}
                      onChange={(e) => setSaleQtyInput(e.target.value)}
                      placeholder="যেমন: ৩৫"
                      className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {isBn ? 'একক' : 'Unit'}
                    </label>
                    <select
                      value={saleUnitInput}
                      onChange={(e) => setSaleUnitInput(e.target.value)}
                      className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100"
                    >
                      <option value={isBn ? 'মণ' : 'Mon'} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">{isBn ? 'মণ (৪০ কেজি)' : 'Mon (40kg)'}</option>
                      <option value={isBn ? 'কেজি' : 'Kg'} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">{isBn ? 'কেজি (Kg)' : 'Kg'}</option>
                      <option value={isBn ? 'বস্তা' : 'Bag'} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">{isBn ? 'বস্তা (Bag)' : 'Bag'}</option>
                      <option value={isBn ? 'টন' : 'Ton'} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">{isBn ? 'টন (Ton)' : 'Ton'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {isBn ? 'প্রতি এককের দর (৳)' : 'Rate per unit (Tk)'}
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 dark:text-slate-400">৳</span>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={saleRateInput}
                        onChange={(e) => setSaleRateInput(e.target.value)}
                        placeholder="যেমন: ১২০০"
                        className="w-full glass-input rounded-xl pl-7 pr-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
                      />
                    </div>
                  </div>
                </div>
              )}

              {saleMode === 'calculate' && (
                <div className="p-2.5 bg-sky-50/75 dark:bg-sky-500/12 backdrop-blur-md border border-sky-200/80 dark:border-sky-400/25 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-semibold text-sky-950 dark:text-sky-200">
                    {isBn ? 'হিসাবকৃত মোট বিক্রি:' : 'Calculated Total:'}
                  </span>
                  <span className="font-bold text-sky-800 dark:text-sky-300 font-mono-tabular">
                    ৳ {formatMoney((parseFloat(saleQtyInput) || 0) * (parseFloat(saleRateInput) || 0))}
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-md"
              >
                <Check className="w-4 h-4" />
                <span>{saleSavedNotice ? (isBn ? 'সংরক্ষণ সম্পন্ন!' : 'Saved!') : (isBn ? 'বিক্রির তথ্য সংরক্ষণ করুন' : 'Save Sales Amount')}</span>
              </button>
            </form>
          </div>

          {/* Clean Net Profit / Loss Card */}
          <div className={`p-5 rounded-3xl border backdrop-blur-xl transition-all shadow-sm ${
            isProfit
              ? 'bg-emerald-50/75 dark:bg-emerald-500/14 border-emerald-200/80 dark:border-emerald-400/30 text-emerald-950 dark:text-emerald-100'
              : isLoss
              ? 'bg-rose-50/75 dark:bg-rose-500/14 border-rose-200/80 dark:border-rose-400/30 text-rose-950 dark:text-rose-100'
              : 'glass-panel text-slate-800 dark:text-slate-100'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/10 border border-slate-200/70 dark:border-white/15 dark:text-white">
                {cropSale.cropName || (isBn ? 'ফসল চাষ' : 'Farm Batch')}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-300 font-mono-tabular">
                {new Date().toLocaleDateString()}
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  {isProfit
                    ? (isBn ? 'নিট লাভ (Net Profit):' : 'Net Profit:')
                    : isLoss
                    ? (isBn ? 'নিট ক্ষতি (Net Loss):' : 'Net Loss:')
                    : (isBn ? 'সমান সমান (ব্রেক-ইভেন):' : 'Break-Even Balance:')}
                </span>
                <span className={`text-2xl sm:text-3xl font-black tracking-tight font-mono-tabular ${
                  isProfit ? 'text-emerald-700 dark:text-emerald-300' : isLoss ? 'text-rose-700 dark:text-rose-300' : 'text-slate-800 dark:text-white'
                }`}>
                  {isProfit && '+'}
                  {isLoss && '-'}
                  ৳ {formatMoney(netResult)}
                </span>
              </div>

              {totalCost > 0 && (
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 dark:text-slate-300 font-medium block">
                    {isBn ? 'শতকরা মার্জিন' : 'Margin'}
                  </span>
                  <span className={`text-base font-bold font-mono-tabular ${
                    isProfit ? 'text-emerald-700 dark:text-emerald-300' : isLoss ? 'text-rose-700 dark:text-rose-300' : 'text-slate-700 dark:text-slate-200'
                  }`}>
                    {isProfit ? '+' : isLoss ? '-' : ''}{profitMarginPercent}%
                  </span>
                </div>
              )}
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-slate-200/70 dark:border-white/15 text-xs">
              <div className="glass-panel-subtle p-2.5 rounded-xl">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{isBn ? 'মোট বিক্রি' : 'Total Sales'}</span>
                <span className="font-bold text-sky-700 dark:text-sky-300 font-mono-tabular">৳ {formatMoney(totalRevenue)}</span>
              </div>
              <div className="glass-panel-subtle p-2.5 rounded-xl">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{isBn ? 'মোট খরচ' : 'Total Cost'}</span>
                <span className="font-bold text-rose-600 dark:text-rose-300 font-mono-tabular">৳ {formatMoney(totalCost)}</span>
              </div>
            </div>
          </div>

          {/* Statement & Action Sheet */}
          <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-white/15">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center space-x-1.5">
                <ReceiptText className="w-4 h-4 text-[#1E5128] dark:text-emerald-400" />
                <span>{isBn ? 'হিসাব বিবরণী' : 'Summary Statement'}</span>
              </span>
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-2.5 py-1 rounded-xl glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
              >
                {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{hasCopied ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'রসিদ কপি' : 'Copy')}</span>
              </button>
            </div>

            {/* Category breakdown if expenses exist */}
            {totalCost > 0 && (
              <div className="space-y-1.5 py-1">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                  {isBn ? 'খাতভিত্তিক খরচের অনুপাত:' : 'Category breakdown:'}
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {CATEGORIES.map((cat) => {
                    const amt = categorySummary[cat.id];
                    if (amt <= 0) return null;
                    const pct = Math.round((amt / totalCost) * 100);
                    return (
                      <div key={cat.id} className="p-2.5 rounded-xl glass-panel-subtle flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-300 font-medium truncate">{isBn ? cat.nameBn : cat.nameEn} ({pct}%)</span>
                        <span className="font-bold text-slate-900 dark:text-white ml-1 font-mono-tabular">৳{formatMoney(amt)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Agronomist Advisory Button */}
            {(totalCost > 0 || totalRevenue > 0) && (
              <button
                type="button"
                onClick={() => {
                  const prompt = isBn
                    ? `আমার ${cropSale.cropName || 'ফসল'} চাষে মোট উপকরণ খরচ হয়েছে ৳${toBnDigits(totalCost)} এবং বিক্রি করেছি ৳${toBnDigits(totalRevenue)} টাকায়। নিট ফলাফল: ${isProfit ? `লাভ ৳${toBnDigits(netResult)}` : `ক্ষতি ৳${toBnDigits(Math.abs(netResult))}`}। সামনের মৌসুমে সার ও কীটনাশকের অপ্রয়োজনীয় খরচ কমিয়ে লাভ আরও বাড়ানোর উপায় কী?`
                    : `My total input cost for ${cropSale.cropName || 'my crop'} was ৳${totalCost} and total sales were ৳${totalRevenue}. Net result: ${isProfit ? `Profit ৳${netResult}` : `Loss ৳${Math.abs(netResult)}`}. How can I reduce unnecessary fertilizer and pesticide costs to increase profit next season?`;
                  onOpenChatWithTopic?.(prompt);
                }}
                className="w-full mt-2 py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-md"
              >
                <span>
                  {isBn 
                    ? 'খরচ কমাতে এআই কৃষিবিদের পরামর্শ নিন' 
                    : 'Ask Gemini Agronomist to Analyze Costs'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
