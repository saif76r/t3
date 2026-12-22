export interface AwarenessVideoItem {
  id: string;
  monthBn: string;
  monthEn: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  sloganBn: string;
  sloganEn: string;
  videoUrl: string;
  cropId?: string;
}

export const MONTHLY_AWARENESS_VIDEOS: AwarenessVideoItem[] = [
  {
    id: '2026-12-potato-late-blight',
    monthBn: 'ডিসেম্বর ২০২৬',
    monthEn: 'December 2026',
    titleBn: 'আলুর নাবি ধসা (নাবিধ্বসা) রোগ: আগে চিনুন, দ্রুত ব্যবস্থা নিন',
    titleEn: 'Potato Late Blight: Identify Early & Act Quickly',
    summaryBn:
      'শীতের কুয়াশা ও ঠান্ডা আর্দ্র আবহাওয়ায় পাতায় পানি ভেজা বা বাদামি-কালো দাগ দেখলে জমিতে পানি জমতে দেবেন না এবং পরামর্শ অনুযায়ী অনুমোদিত ছত্রাকনাশক ব্যবহার করুন।',
    summaryEn:
      'In foggy winter humidity, inspect potato leaves for water-soaked dark lesions, avoid field waterlogging, and apply approved fungicides promptly per label.',
    sloganBn: 'আগে চিনুন, দ্রুত ব্যবস্থা নিন — ফসল বাঁচান, কৃষকের পরিশ্রম বাঁচান।',
    sloganEn: "Identify Early. Act Quickly. Protect the Crops. Protect the Farmer's Hard Work.",
    videoUrl: '/assets/aistudio/VID-20261205-WA0017_c116b8d3.mp4',
    cropId: 'potato',
  },
];
