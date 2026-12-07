import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/**
 * UI text in English, Bangla and Italian.
 * Add a key to all three when adding new text. Missing keys fall back to English.
 */
const en = {
  appName: 'Hisab',
  mosque: 'Moschea di Cavalese',
  nav: { home: 'Home', entries: 'Entries', donors: 'Donors', unpaid: 'Unpaid', more: 'More', months: 'Monthly closing', add: 'New entry' },
  common: {
    save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', add: 'Add', search: 'Search', all: 'All',
    loading: 'Loading…', error: 'Something went wrong', retry: 'Try again', optional: 'optional', close: 'Close',
    viewAll: 'View all', back: 'Back', yes: 'Yes', no: 'No', active: 'Active', inactive: 'Inactive', none: 'None',
  },
  kind: { INCOME: 'Income', EXPENSE: 'Expense' },
  method: { CASH: 'Cash', BANK: 'Bank', CARD: 'Card', OTHER: 'Other' },
  role: { ADMIN: 'Admin', TREASURER: 'Treasurer', MEMBER: 'Member' },
  donorType: { MONTHLY: 'Monthly', ONE_TIME: 'One-time' },
  status: { OPEN: 'Open', CLOSED: 'Closed', PAID: 'Paid', PARTIAL: 'Partial', UNPAID: 'Unpaid' },
  login: {
    title: 'Welcome back', subtitle: 'Sign in to see the mosque accounts', identifier: 'Email or phone',
    password: 'Password', submit: 'Sign in', footer: 'Ask the committee admin if you need an account.',
  },
  home: {
    greeting: 'Assalamu alaikum, {{name}}', balance: 'Current balance', thisMonth: 'This month',
    income: 'Income', expense: 'Expenses', net: 'Net this month', opening: 'Opening balance',
    chartTitle: 'Last 12 months', recent: 'Recent entries', unpaidCard: '{{count}} donors have unpaid months',
    unpaidCardNone: 'All monthly donors have paid', monthlyDonors: 'Monthly donors', donors: 'Donors',
    duesProgress: 'Monthly chanda collected', cash: 'Cash', bank: 'Bank', noEntries: 'No entries yet this month',
  },
  entries: {
    title: 'Entries', empty: 'No entries for this month', totalIn: 'In', totalOut: 'Out',
    newIncome: 'New income', newExpense: 'New expense', editEntry: 'Edit entry', amount: 'Amount',
    category: 'Category', donor: 'Donor', chooseDonor: 'Choose donor', noDonor: 'No donor (e.g. Jumma box)',
    date: 'Date', method: 'Paid by', fund: 'Fund', note: 'Note', notePlaceholder: 'Anything to remember',
    applyToDues: 'Count toward monthly chanda', appliedTo: 'Covers {{months}}', enteredBy: 'Entered by {{name}}',
    confirmDelete: 'Delete this entry?', locked: 'This month is closed', saved: 'Saved',
  },
  donors: {
    title: 'Donors', add: 'Add donor', edit: 'Edit donor', empty: 'No donors yet', name: 'Name', phone: 'Phone',
    email: 'Email', group: 'Group', noGroup: 'No group', type: 'Donor type', monthlyAmount: 'Monthly amount',
    startMonth: 'Paying since', note: 'Note', totalGiven: 'Total given', perMonth: '{{amount}} / month',
    monthsDue: '{{count}} months due', history: 'Donation history', dues: 'Monthly chanda', noHistory: 'No donations yet',
    upToDate: 'Up to date', addPayment: 'Add payment',
  },
  unpaid: {
    title: 'Unpaid', subtitle: 'Monthly donors who still owe up to {{month}}', totalDue: 'Total due',
    donorsCount: '{{count}} donors', empty: 'Alhamdulillah, everyone has paid', remind: 'Remind',
    months: '{{count}} months', thisMonthOnly: 'Only this month', olderToo: 'Includes older months',
    reminderText:
      'Assalamu alaikum {{name}}. This is a gentle reminder from the Cavalese mosque: your monthly chanda for {{months}} ({{amount}}) is still pending. JazakAllahu khairan.',
  },
  months: {
    title: 'Monthly closing', opening: 'Opening', closing: 'Closing', income: 'Income', expense: 'Expenses',
    close: 'Close month', reopen: 'Reopen', reopenReason: 'Why reopen?', closedBy: 'Closed by {{name}} on {{date}}',
    cashCounted: 'Cash counted in hand', cashExpected: 'Expected cash', difference: 'Difference',
    closeConfirm: 'After closing, entries in this month cannot be changed. Continue?',
    note: 'Closing note', byCategory: 'By category', setOpening: 'Set opening balance',
    openingHelp: 'Balance carried over from the old books, only for the first month.', duesSummary: 'Monthly chanda',
    cashVsBank: 'Cash and bank movement',
  },
  more: {
    title: 'More', account: 'Account', language: 'Language', changePassword: 'Change password',
    currentPassword: 'Current password', newPassword: 'New password (min. 8)', logout: 'Sign out', admin: 'Admin',
    users: 'Users and roles', groups: 'Donor groups', categories: 'Categories', funds: 'Funds', settings: 'Mosque settings',
    addUser: 'Add user', mosqueName: 'Mosque name', passwordChanged: 'Password changed',
  },
  audit: {
    title: 'Audit log', subtitle: 'Who changed what, and when', empty: 'Nothing recorded yet', more: 'Load more',
    group: { entries: 'Entries', donors: 'Donors', months: 'Months', users: 'Users', settings: 'Settings', logins: 'Logins' },
    action: { create: 'added', update: 'edited', delete: 'deleted', close: 'closed', reopen: 'reopened', login: 'logged in' },
    table: { Transaction: 'entry', Donor: 'donor', Month: 'month', User: 'user', Category: 'category', DonorGroup: 'group', Fund: 'fund', Setting: 'settings' },
    field: { amountCents: 'Amount', date: 'Date', kind: 'Type', method: 'Paid by', note: 'Note', category: 'Category', donor: 'Donor', fund: 'Fund', name: 'Name', phone: 'Phone', email: 'Email', type: 'Type', monthlyAmountCents: 'Monthly amount', startMonth: 'Since', active: 'Active', role: 'Role', group: 'Group', openingCents: 'Opening' },
  },
};

type Dict = typeof en;
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

const bn: DeepPartial<Dict> = {
  appName: 'হিসাব',
  nav: { home: 'হোম', entries: 'আয়-ব্যয়', donors: 'দাতা', unpaid: 'বাকি', more: 'আরও', months: 'মাসিক হিসাব বন্ধ', add: 'নতুন এন্ট্রি' },
  common: {
    save: 'সেভ', cancel: 'বাতিল', delete: 'মুছুন', edit: 'এডিট', add: 'যোগ করুন', search: 'খুঁজুন', all: 'সব',
    loading: 'লোড হচ্ছে…', error: 'কিছু একটা ভুল হয়েছে', retry: 'আবার চেষ্টা', optional: 'ঐচ্ছিক', close: 'বন্ধ',
    viewAll: 'সব দেখুন', back: 'পেছনে', yes: 'হ্যাঁ', no: 'না', active: 'সক্রিয়', inactive: 'নিষ্ক্রিয়', none: 'কিছু না',
  },
  kind: { INCOME: 'আয়', EXPENSE: 'ব্যয়' },
  method: { CASH: 'নগদ', BANK: 'ব্যাংক', CARD: 'কার্ড', OTHER: 'অন্যান্য' },
  role: { ADMIN: 'অ্যাডমিন', TREASURER: 'হিসাবরক্ষক', MEMBER: 'সদস্য' },
  donorType: { MONTHLY: 'মাসিক', ONE_TIME: 'এককালীন' },
  status: { OPEN: 'খোলা', CLOSED: 'বন্ধ', PAID: 'পরিশোধিত', PARTIAL: 'আংশিক', UNPAID: 'বাকি' },
  login: {
    title: 'আসসালামু আলাইকুম', subtitle: 'মসজিদের হিসাব দেখতে লগইন করুন', identifier: 'ইমেইল বা ফোন',
    password: 'পাসওয়ার্ড', submit: 'লগইন', footer: 'অ্যাকাউন্ট লাগলে কমিটির অ্যাডমিনকে বলুন।',
  },
  home: {
    greeting: 'আসসালামু আলাইকুম, {{name}}', balance: 'বর্তমান ব্যালেন্স', thisMonth: 'এই মাস', income: 'আয়',
    expense: 'ব্যয়', net: 'এই মাসের নিট', opening: 'শুরুর ব্যালেন্স', chartTitle: 'গত ১২ মাস', recent: 'সাম্প্রতিক এন্ট্রি',
    unpaidCard: '{{count}} জন দাতার মাসিক চাঁদা বাকি', unpaidCardNone: 'সব মাসিক দাতা দিয়েছেন', monthlyDonors: 'মাসিক দাতা',
    donors: 'দাতা', duesProgress: 'মাসিক চাঁদা আদায়', cash: 'নগদ', bank: 'ব্যাংক', noEntries: 'এই মাসে এখনো কোনো এন্ট্রি নেই',
  },
  entries: {
    title: 'আয়-ব্যয়', empty: 'এই মাসে কোনো এন্ট্রি নেই', totalIn: 'আয়', totalOut: 'ব্যয়', newIncome: 'নতুন আয়',
    newExpense: 'নতুন ব্যয়', editEntry: 'এন্ট্রি এডিট', amount: 'পরিমাণ', category: 'খাত', donor: 'দাতা',
    chooseDonor: 'দাতা বাছুন', noDonor: 'দাতা নেই (যেমন জুমার বাক্স)', date: 'তারিখ', method: 'কিভাবে', fund: 'ফান্ড',
    note: 'নোট', notePlaceholder: 'মনে রাখার মতো কিছু', applyToDues: 'মাসিক চাঁদায় গণনা করুন', appliedTo: '{{months}} এর চাঁদা',
    enteredBy: '{{name}} এন্ট্রি দিয়েছেন', confirmDelete: 'এন্ট্রিটি মুছবেন?', locked: 'এই মাস বন্ধ', saved: 'সেভ হয়েছে',
  },
  donors: {
    title: 'দাতা', add: 'দাতা যোগ', edit: 'দাতা এডিট', empty: 'এখনো কোনো দাতা নেই', name: 'নাম', phone: 'ফোন',
    email: 'ইমেইল', group: 'গ্রুপ', noGroup: 'গ্রুপ নেই', type: 'দাতার ধরন', monthlyAmount: 'মাসিক পরিমাণ',
    startMonth: 'কবে থেকে', note: 'নোট', totalGiven: 'মোট দিয়েছেন', perMonth: '{{amount}} / মাস',
    monthsDue: '{{count}} মাস বাকি', history: 'দানের ইতিহাস', dues: 'মাসিক চাঁদা', noHistory: 'এখনো কোনো দান নেই',
    upToDate: 'সব পরিশোধিত', addPayment: 'টাকা জমা',
  },
  unpaid: {
    title: 'বাকি', subtitle: '{{month}} পর্যন্ত যাদের মাসিক চাঁদা বাকি', totalDue: 'মোট বাকি', donorsCount: '{{count}} জন',
    empty: 'আলহামদুলিল্লাহ, সবাই দিয়েছেন', remind: 'মনে করান', months: '{{count}} মাস', thisMonthOnly: 'শুধু এই মাস',
    olderToo: 'আগের মাসও বাকি',
    reminderText:
      'আসসালামু আলাইকুম {{name}}। কাভালেসে মসজিদ থেকে একটি অনুরোধ: আপনার {{months}} মাসের চাঁদা ({{amount}}) এখনো বাকি আছে। জাযাকাল্লাহু খাইরান।',
  },
  months: {
    title: 'মাসিক হিসাব বন্ধ', opening: 'শুরু', closing: 'শেষ', income: 'আয়', expense: 'ব্যয়', close: 'মাস বন্ধ করুন',
    reopen: 'আবার খুলুন', reopenReason: 'কেন খুলছেন?', closedBy: '{{name}} {{date}} তারিখে বন্ধ করেছেন',
    cashCounted: 'হাতে গোনা নগদ', cashExpected: 'হিসাব অনুযায়ী নগদ', difference: 'পার্থক্য',
    closeConfirm: 'বন্ধ করার পর এই মাসের এন্ট্রি আর বদলানো যাবে না। চালিয়ে যাবেন?', note: 'নোট', byCategory: 'খাত অনুযায়ী',
    setOpening: 'শুরুর ব্যালেন্স দিন', openingHelp: 'পুরনো খাতা থেকে আনা ব্যালেন্স, শুধু প্রথম মাসের জন্য।',
    duesSummary: 'মাসিক চাঁদা', cashVsBank: 'নগদ ও ব্যাংক',
  },
  more: {
    title: 'আরও', account: 'অ্যাকাউন্ট', language: 'ভাষা', changePassword: 'পাসওয়ার্ড বদলান', currentPassword: 'বর্তমান পাসওয়ার্ড',
    newPassword: 'নতুন পাসওয়ার্ড (কমপক্ষে ৮)', logout: 'লগআউট', admin: 'অ্যাডমিন', users: 'ইউজার ও রোল', groups: 'দাতা গ্রুপ',
    categories: 'খাত', funds: 'ফান্ড', settings: 'মসজিদের সেটিংস', addUser: 'ইউজার যোগ', mosqueName: 'মসজিদের নাম',
    passwordChanged: 'পাসওয়ার্ড বদলানো হয়েছে',
  },
  audit: {
    title: 'অডিট লগ', subtitle: 'কে কখন কী বদলেছে', empty: 'এখনো কিছু নেই', more: 'আরও দেখুন',
    group: { entries: 'এন্ট্রি', donors: 'দাতা', months: 'মাস', users: 'ইউজার', settings: 'সেটিংস', logins: 'লগইন' },
    action: { create: 'যোগ করেছেন', update: 'এডিট করেছেন', delete: 'মুছেছেন', close: 'বন্ধ করেছেন', reopen: 'আবার খুলেছেন', login: 'লগইন করেছেন' },
    table: { Transaction: 'এন্ট্রি', Donor: 'দাতা', Month: 'মাস', User: 'ইউজার', Category: 'খাত', DonorGroup: 'গ্রুপ', Fund: 'ফান্ড', Setting: 'সেটিংস' },
    field: { amountCents: 'পরিমাণ', date: 'তারিখ', kind: 'ধরন', method: 'কিভাবে', note: 'নোট', category: 'খাত', donor: 'দাতা', fund: 'ফান্ড', name: 'নাম', phone: 'ফোন', email: 'ইমেইল', type: 'ধরন', monthlyAmountCents: 'মাসিক পরিমাণ', startMonth: 'কবে থেকে', active: 'সক্রিয়', role: 'রোল', group: 'গ্রুপ', openingCents: 'শুরুর ব্যালেন্স' },
  },
};

const it: DeepPartial<Dict> = {
  appName: 'Contabilità',
  nav: { home: 'Home', entries: 'Movimenti', donors: 'Donatori', unpaid: 'Arretrati', more: 'Altro', months: 'Chiusura mensile', add: 'Nuovo movimento' },
  common: {
    save: 'Salva', cancel: 'Annulla', delete: 'Elimina', edit: 'Modifica', add: 'Aggiungi', search: 'Cerca', all: 'Tutti',
    loading: 'Caricamento…', error: 'Qualcosa è andato storto', retry: 'Riprova', optional: 'facoltativo', close: 'Chiudi',
    viewAll: 'Vedi tutto', back: 'Indietro', yes: 'Sì', no: 'No', active: 'Attivo', inactive: 'Non attivo', none: 'Nessuno',
  },
  kind: { INCOME: 'Entrata', EXPENSE: 'Uscita' },
  method: { CASH: 'Contanti', BANK: 'Bonifico', CARD: 'Carta', OTHER: 'Altro' },
  role: { ADMIN: 'Admin', TREASURER: 'Tesoriere', MEMBER: 'Membro' },
  donorType: { MONTHLY: 'Mensile', ONE_TIME: 'Una tantum' },
  status: { OPEN: 'Aperto', CLOSED: 'Chiuso', PAID: 'Pagato', PARTIAL: 'Parziale', UNPAID: 'Da pagare' },
  login: {
    title: 'Bentornato', subtitle: 'Accedi per vedere i conti della moschea', identifier: 'Email o telefono',
    password: 'Password', submit: 'Accedi', footer: "Chiedi all'amministratore se ti serve un account.",
  },
  home: {
    greeting: 'Assalamu alaikum, {{name}}', balance: 'Saldo attuale', thisMonth: 'Questo mese', income: 'Entrate',
    expense: 'Uscite', net: 'Netto del mese', opening: 'Saldo iniziale', chartTitle: 'Ultimi 12 mesi', recent: 'Ultimi movimenti',
    unpaidCard: '{{count}} donatori hanno mesi arretrati', unpaidCardNone: 'Tutti i donatori mensili sono in regola',
    monthlyDonors: 'Donatori mensili', donors: 'Donatori', duesProgress: 'Quote mensili raccolte', cash: 'Contanti', bank: 'Banca',
    noEntries: 'Nessun movimento questo mese',
  },
  entries: {
    title: 'Movimenti', empty: 'Nessun movimento in questo mese', totalIn: 'Entrate', totalOut: 'Uscite',
    newIncome: 'Nuova entrata', newExpense: 'Nuova uscita', editEntry: 'Modifica movimento', amount: 'Importo',
    category: 'Categoria', donor: 'Donatore', chooseDonor: 'Scegli donatore', noDonor: 'Nessun donatore (es. cassetta del venerdì)',
    date: 'Data', method: 'Pagato con', fund: 'Fondo', note: 'Nota', notePlaceholder: 'Qualcosa da ricordare',
    applyToDues: 'Conta come quota mensile', appliedTo: 'Copre {{months}}', enteredBy: 'Inserito da {{name}}',
    confirmDelete: 'Eliminare questo movimento?', locked: 'Questo mese è chiuso', saved: 'Salvato',
  },
  donors: {
    title: 'Donatori', add: 'Aggiungi donatore', edit: 'Modifica donatore', empty: 'Ancora nessun donatore', name: 'Nome',
    phone: 'Telefono', email: 'Email', group: 'Gruppo', noGroup: 'Nessun gruppo', type: 'Tipo', monthlyAmount: 'Quota mensile',
    startMonth: 'Paga da', note: 'Nota', totalGiven: 'Totale donato', perMonth: '{{amount}} / mese', monthsDue: '{{count}} mesi arretrati',
    history: 'Storico donazioni', dues: 'Quote mensili', noHistory: 'Ancora nessuna donazione', upToDate: 'In regola',
    addPayment: 'Registra pagamento',
  },
  unpaid: {
    title: 'Arretrati', subtitle: 'Donatori mensili con quote da pagare fino a {{month}}', totalDue: 'Totale da ricevere',
    donorsCount: '{{count}} donatori', empty: 'Alhamdulillah, tutti hanno pagato', remind: 'Ricorda', months: '{{count}} mesi',
    thisMonthOnly: 'Solo questo mese', olderToo: 'Anche mesi precedenti',
    reminderText:
      'Assalamu alaikum {{name}}. Un gentile promemoria dalla moschea di Cavalese: la quota mensile di {{months}} ({{amount}}) risulta ancora da versare. JazakAllahu khairan.',
  },
  months: {
    title: 'Chiusura mensile', opening: 'Apertura', closing: 'Chiusura', income: 'Entrate', expense: 'Uscite', close: 'Chiudi mese',
    reopen: 'Riapri', reopenReason: 'Perché riaprire?', closedBy: 'Chiuso da {{name}} il {{date}}', cashCounted: 'Contanti contati',
    cashExpected: 'Contanti previsti', difference: 'Differenza',
    closeConfirm: 'Dopo la chiusura i movimenti di questo mese non si potranno modificare. Continuare?', note: 'Nota di chiusura',
    byCategory: 'Per categoria', setOpening: 'Imposta saldo iniziale',
    openingHelp: 'Saldo riportato dai vecchi registri, solo per il primo mese.', duesSummary: 'Quote mensili', cashVsBank: 'Contanti e banca',
  },
  more: {
    title: 'Altro', account: 'Account', language: 'Lingua', changePassword: 'Cambia password', currentPassword: 'Password attuale',
    newPassword: 'Nuova password (min. 8)', logout: 'Esci', admin: 'Amministrazione', users: 'Utenti e ruoli', groups: 'Gruppi di donatori',
    categories: 'Categorie', funds: 'Fondi', settings: 'Impostazioni moschea', addUser: 'Aggiungi utente', mosqueName: 'Nome della moschea',
    passwordChanged: 'Password cambiata',
  },
  audit: {
    title: 'Registro attività', subtitle: 'Chi ha modificato cosa e quando', empty: 'Ancora nessuna attività', more: 'Carica altro',
    group: { entries: 'Movimenti', donors: 'Donatori', months: 'Mesi', users: 'Utenti', settings: 'Impostazioni', logins: 'Accessi' },
    action: { create: 'ha aggiunto', update: 'ha modificato', delete: 'ha eliminato', close: 'ha chiuso', reopen: 'ha riaperto', login: 'ha effettuato l\'accesso' },
    table: { Transaction: 'movimento', Donor: 'donatore', Month: 'mese', User: 'utente', Category: 'categoria', DonorGroup: 'gruppo', Fund: 'fondo', Setting: 'impostazioni' },
    field: { amountCents: 'Importo', date: 'Data', kind: 'Tipo', method: 'Pagato con', note: 'Nota', category: 'Categoria', donor: 'Donatore', fund: 'Fondo', name: 'Nome', phone: 'Telefono', email: 'Email', type: 'Tipo', monthlyAmountCents: 'Quota mensile', startMonth: 'Dal', active: 'Attivo', role: 'Ruolo', group: 'Gruppo', openingCents: 'Apertura' },
  },
};

export const LANGUAGES = [
  { code: 'bn', label: 'বাংলা' },
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
] as const;

const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null;

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, bn: { translation: bn }, it: { translation: it } },
  lng: saved ?? 'bn',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  localStorage.setItem('lang', lng);
  document.documentElement.lang = lng;
});
document.documentElement.lang = i18n.language;

export default i18n;
