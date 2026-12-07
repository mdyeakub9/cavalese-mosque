/**
 * Everything shown on the public page. Edit here and redeploy.
 * Values marked TODO are placeholders: replace them with the mosque's real details.
 */
export const site = {
  name: 'Moschea di Cavalese',
  appUrl: 'https://app.moscheacavalese.it', // TODO: real app domain
  address: 'Cavalese (TN), Italia', // TODO: street address
  mapQuery: 'Cavalese, Trentino, Italia', // TODO: exact address for the map
  phone: '+39 000 000 0000', // TODO
  email: 'info@moscheacavalese.it', // TODO
  iban: 'IT00 X000 0000 0000 0000 0000 000', // TODO: real IBAN
  ibanHolder: 'Associazione Culturale Islamica Cavalese', // TODO: account holder name
  jumma: { khutbah: '13:15', salah: '13:30' }, // TODO
  // Iqamah times shown in the table. TODO: update seasonally (or link a prayer-time service later).
  prayers: { fajr: '06:15', dhuhr: '12:45', asr: '14:30', maghrib: '16:45', isha: '18:30' },
  notices: [
    { date: '2026-12-01', it: 'Corsi di Corano per bambini ogni sabato e domenica.', bn: 'প্রতি শনি ও রবিবার শিশুদের কুরআন শিক্ষা।', en: "Qur'an classes for children every Saturday and Sunday." },
  ],
};

export type Lang = 'it' | 'bn' | 'en';

export const t = {
  it: {
    lang: 'Italiano', welcome: 'Benvenuti', tagline: 'Un luogo di preghiera, comunità e pace nel cuore della Val di Fiemme.',
    prayerTimes: 'Orari di preghiera', jumma: 'Preghiera del venerdì', khutbah: 'Khutbah', salah: 'Preghiera',
    fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
    donate: 'Sostieni la moschea', donateText: 'La moschea vive grazie alle donazioni della comunità. Ogni contributo, piccolo o grande, aiuta a pagare affitto, utenze e attività.',
    bank: 'Bonifico bancario', holder: 'Intestatario', cash: 'In contanti', cashText: 'Puoi donare in contanti presso la moschea, consegnando al tesoriere che rilascia la ricevuta.',
    monthly: 'Donazione mensile', monthlyText: 'Diventa donatore mensile: chiedi al comitato per registrarti.',
    notices: 'Avvisi', visit: 'Come trovarci', contact: 'Contatti', login: 'Area riservata', copy: 'Copia',
    copied: 'Copiato', transparency: 'Ogni entrata e uscita è registrata e verificata ogni mese dal comitato.',
    footer: 'Tutti sono benvenuti.', privacy: 'I dati dei donatori sono trattati solo per la gestione delle donazioni (GDPR).',
  },
  bn: {
    lang: 'বাংলা', welcome: 'স্বাগতম', tagline: 'ভাল দি ফিয়েমের হৃদয়ে নামাজ, সমাজ ও শান্তির একটি স্থান।',
    prayerTimes: 'নামাজের সময়', jumma: 'জুমার নামাজ', khutbah: 'খুতবা', salah: 'নামাজ',
    fajr: 'ফজর', dhuhr: 'যোহর', asr: 'আসর', maghrib: 'মাগরিব', isha: 'এশা',
    donate: 'মসজিদকে সাহায্য করুন', donateText: 'মসজিদ চলে সবার দানে। ছোট বা বড় যেকোনো দান ভাড়া, বিল ও কার্যক্রম চালাতে সাহায্য করে।',
    bank: 'ব্যাংক ট্রান্সফার', holder: 'অ্যাকাউন্টের নাম', cash: 'নগদ', cashText: 'মসজিদে এসে হিসাবরক্ষকের কাছে নগদ দিতে পারেন, রসিদ দেওয়া হবে।',
    monthly: 'মাসিক চাঁদা', monthlyText: 'মাসিক দাতা হতে কমিটির সাথে যোগাযোগ করুন।',
    notices: 'নোটিশ', visit: 'কিভাবে আসবেন', contact: 'যোগাযোগ', login: 'লগইন', copy: 'কপি',
    copied: 'কপি হয়েছে', transparency: 'প্রতিটি আয় ও ব্যয় লিখে রাখা হয় এবং কমিটি প্রতি মাসে যাচাই করে।',
    footer: 'সবাইকে স্বাগতম।', privacy: 'দাতাদের তথ্য শুধু দানের হিসাবের জন্য ব্যবহার করা হয় (GDPR)।',
  },
  en: {
    lang: 'English', welcome: 'Welcome', tagline: 'A place of prayer, community and peace in the heart of Val di Fiemme.',
    prayerTimes: 'Prayer times', jumma: 'Friday prayer', khutbah: 'Khutbah', salah: 'Prayer',
    fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
    donate: 'Support the mosque', donateText: 'The mosque runs on the generosity of the community. Every gift, small or large, helps pay rent, bills and activities.',
    bank: 'Bank transfer', holder: 'Account holder', cash: 'Cash', cashText: 'You can give cash at the mosque to the treasurer, who will give you a receipt.',
    monthly: 'Monthly giving', monthlyText: 'Become a monthly donor: ask the committee to sign you up.',
    notices: 'Notices', visit: 'Find us', contact: 'Contact', login: 'Members area', copy: 'Copy',
    copied: 'Copied', transparency: 'Every income and expense is recorded and checked by the committee every month.',
    footer: 'Everyone is welcome.', privacy: 'Donor data is only used to manage donations (GDPR).',
  },
} satisfies Record<Lang, Record<string, string>>;
