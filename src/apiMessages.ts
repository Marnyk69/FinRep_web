import {clientFields} from './domain';
import {fieldsFor} from './forms';

const messages: Record<string, string> = {
  'Too many login attempts': 'Příliš mnoho pokusů o přihlášení. Zkuste to znovu za chvíli.',
  'Invalid credentials': 'Neplatné přihlašovací údaje.',
  'Two-factor code required': 'Zadejte kód z autentizační aplikace.',
  'Two-factor verification is unavailable': 'Dvoufázové ověření teď není dostupné.',
  'Set up two-factor authentication first': 'Nejprve nastavte dvoufázové ověření.',
  'Two-factor authentication is already enabled': 'Dvoufázové ověření už je zapnuté.',
  'Two-factor authentication is not enabled': 'Dvoufázové ověření není zapnuté.',
  'New password must differ from the current one': 'Nové heslo se musí lišit od současného.',
  'Password contains an unsupported character': 'Heslo obsahuje nepodporovaný znak.',
  'Only an admin may modify shared records': 'Sdílené záznamy může upravovat pouze administrátor.',
  'Only an admin may create shared records': 'Sdílené záznamy může vytvářet pouze administrátor.',
  'A shared product requires a shared institution': 'U sdíleného produktu vyberte sdílenou instituci.',
  'Database constraint violation': 'Záznam nelze uložit. Zkontrolujte vazby, povinné hodnoty a duplicity.',
  'Record is referenced by other records or refers to a missing record': 'Na záznam odkazují jiné záznamy nebo chybí navázaný záznam.',
  'Record with the same key already exists': 'Záznam se stejným klíčem už existuje.',
  'Value violates a database rule': 'Hodnota nesplňuje pravidla databáze.',
  'Required value is missing': 'Chybí povinná hodnota.',
  'No data provided': 'Chybí data k uložení.',
  'No IDs provided': 'Vyberte alespoň jeden záznam.',
  'Report changed; reload before saving': 'Report byl mezitím změněn. Před uložením obnovte stránku.',
  'The layout already exists; send the revision you last read': 'Rozložení již existuje. Před uložením ho znovu načtěte.',
  'The layout no longer exists; save it without a revision': 'Rozložení bylo smazáno. Uložte ho jako nové.',
  'The record was changed in the meantime; reload it and repeat the change': 'Záznam se mezitím změnil. Obnovte data a změnu zopakujte.',
  'Conflict with a concurrent change, retry': 'Data právě upravuje někdo další. Zkuste to znovu.',
  'The PDF is larger than 20 MiB': 'PDF překračuje limit 20 MiB.',
  'The storage for report PDFs is full; delete older reports or save this one without the PDF': 'Úložiště PDF je plné. Uvolněte místo odstraněním starších reportů.',
  'pdf_base64 is not a PDF file': 'Soubor není platné PDF.',
  'pdf_base64 is not valid base64': 'PDF má neplatné kódování.',
  'The client is archived': 'Klient je archivován.',
  'Each client may be listed only once': 'Každého klienta lze uvést jen jednou.',
  'Each product subclass may be listed only once': 'Každou podtřídu lze uvést jen jednou.',
  'Ownership shares exceed 100 %': 'Součet vlastnických podílů překračuje 100 %.',
  "Ownership shares would exceed 100 %; lower another owner's share first": 'Součet by překročil 100 %. Nejdříve snižte podíl jiného vlastníka.',
  'The weights must add up to 1': 'Součet vah musí být přesně 100 %.',
  'A product subclass without an index series cannot be simulated': 'Podtřídu bez indexové řady nelze simulovat.',
  'CZK is the base currency and has no exchange rate': 'CZK je základní měna a nemá směnný kurz.',
  'date_from must not be after date_to': 'Začátek období musí předcházet konci nebo připadnout na stejný den.',
  'Reports were recalculated a moment ago': 'Reporty byly právě přepočítány. Zkuste to znovu za chvíli.',
  'The client has no calculated portfolio; recalculate the reports first': 'Nejprve přepočítejte reporty klienta. Portfolio zatím není spočítané.',
  'The calculation worker failed': 'Výpočet selhal. Zkuste to znovu za chvíli.',
  'The calculation worker is not available': 'Výpočetní služba je dočasně nedostupná.',
  'The calculation worker is not configured': 'Výpočetní služba není nastavená.',
  'The outlook cannot be calculated for this client': 'Pro tohoto klienta nelze výhled spočítat.',
  'Currency not found': 'Měna nebyla nalezena.',
  'Client not found': 'Klient nebyl nalezen.',
  'Valuation not found': 'Ocenění nebylo nalezeno.',
  'Account product not found for this client': 'Klient nemá tento produkt na účtu.',
  'Report PDF not found': 'PDF reportu nebylo nalezeno.',
};

const fallback: Record<number, string> = {
  400: 'Požadavek není platný. Zkontrolujte zadané údaje.',
  401: 'Přihlášení se nezdařilo. Zkontrolujte přihlašovací údaje.',
  403: 'K této operaci nemáte oprávnění.',
  404: 'Požadovaný záznam nebyl nalezen.',
  409: 'Změnu nelze provést. Obnovte data a zkontrolujte záznam.',
  413: 'Odesílaná data jsou příliš velká.',
  422: 'Zkontrolujte zadané hodnoty.',
  429: 'Příliš mnoho požadavků. Zkuste to znovu za chvíli.',
  500: 'Server nemohl požadavek zpracovat. Zkontrolujte dostupnost databáze a migrace.',
  503: 'Služba je dočasně nedostupná. Zkuste to znovu za chvíli.',
};

const fieldNames = new Map<string, string>([
  ...['accounts','account-products','assets','liabilities','balances','valuations','flows','products','institutions','buckets','currencies']
    .flatMap(kind => fieldsFor(kind, {})).concat(clientFields).map(field => [field.name, field.label] as const),
  ['name','Název'], ['title','Název'], ['value','Hodnota'], ['weight','Váha'], ['ownership_share','Vlastnický podíl'],
  ['username','E-mail'], ['password','Heslo'], ['totp_code','Ověřovací kód'], ['currency','Měna'], ['date','Datum'],
  ['product_subclass_id','Podtřída produktu'], ['document','Dokument reportu'], ['client_id','Klient'],
]);

type ValidationError = {loc?: (string | number)[]; type?: string; msg?: string; ctx?: Record<string, unknown>};

function validationMessage({loc, type, msg, ctx}: ValidationError) {
  const path = Array.isArray(loc) ? loc : [];
  const row = path.find(k => typeof k === 'number');
  const message = typeof msg === 'string' ? msg.replace(/^Value error, /, '') : '';
  const key = message.match(/^([a-z_]+)(?: |:)/)?.[1];
  const field = fieldNames.get(String(path.at(-1))) || fieldNames.get(key || '');
  const label = [row == null ? '' : `Řádek ${row + 1}`, field].filter(Boolean).join(' · ');
  const reasons: Record<string, string> = {
    missing: 'Vyplňte povinné pole.',
    extra_forbidden: 'Toto pole není povolené.',
    string_type: 'Zadejte text.',
    string_too_short: `Zadejte alespoň ${ctx?.min_length} znaků.`,
    string_too_long: `Zadejte nejvýše ${ctx?.max_length} znaků.`,
    string_pattern_mismatch: 'Hodnota nemá správný formát.',
    greater_than: `Zadejte hodnotu větší než ${ctx?.gt}.`,
    greater_than_equal: `Zadejte hodnotu nejméně ${ctx?.ge}.`,
    less_than: `Zadejte hodnotu menší než ${ctx?.lt}.`,
    less_than_equal: `Zadejte hodnotu nejvýše ${ctx?.le}.`,
    literal_error: 'Vyberte jednu z povolených hodnot.',
    finite_number: 'Zadejte konečné číslo.',
  };
  let reason = reasons[type || ''];
  const length = message.match(/must have at most (\d+) characters/);
  const digits = message.match(/at most (\d+) integer digits and (\d+) decimal places/);
  if (message.includes('not a valid e-mail') || message.includes('valid email address')) reason = 'Zadejte platnou e-mailovou adresu.';
  else if (message.includes('may contain only digits')) reason = 'Zadejte platné telefonní číslo s alespoň třemi číslicemi.';
  else if (/must not be empty|cannot be null|Field required/.test(message)) reason = reasons.missing;
  else if (message.includes('must not be negative')) reason = 'Hodnota nesmí být záporná.';
  else if (message.includes('must not be before start_date')) reason = 'Datum nesmí předcházet začátku investice.';
  else if (message.includes('must not be in the future')) reason = 'Datum nesmí být v budoucnosti.';
  else if (message.includes('outside the supported range')) reason = 'Zadejte datum v letech 1900 až 2200.';
  else if (message.includes('number is too long')) reason = 'Číslo je příliš dlouhé.';
  else if (message.includes('NUL character')) reason = 'Text obsahuje nepovolený znak.';
  else if (length) reason = `Zadejte nejvýše ${length[1]} znaků.`;
  else if (digits) reason = `Zadejte nejvýše ${digits[1]} číslic před čárkou a ${digits[2]} za ní.`;
  else if (type?.startsWith('date')) reason = 'Zadejte platné datum.';
  else if (type?.startsWith('int_')) reason = 'Zadejte celé číslo.';
  else if (/^(decimal|float)_/.test(type || '')) reason = 'Zadejte platné číslo.';
  if (!reason || reason.includes('undefined')) reason = 'Zkontrolujte zadanou hodnotu.';
  return [label, reason].filter(Boolean).join(' – ');
}

export function apiMessage(status: number, detail: unknown): string {
  if (Array.isArray(detail)) {
    const errors = detail.filter(e => e && typeof e === 'object').map(validationMessage);
    if (errors.length) return errors.join(' ');
  }
  if (typeof detail === 'string') {
    if (Object.hasOwn(messages, detail)) return messages[detail];
    if (detail.startsWith('Cannot remove the last owner')) return 'Posledního vlastníka nelze odebrat. Nejprve přidejte dalšího.';
    if (detail.startsWith('value must be positive for flow types')) return 'Částka musí být kladná. Směr určuje typ toku.';
    if (/cannot be null|must not be before start_date/.test(detail)) return validationMessage({msg: detail});
    if (detail.includes('info.missing_ter')) return 'Výhled po odečtení nákladů nelze spočítat. Chybí údaj o nákladovosti (TER).';
    const short = detail.match(/^The proposed split uses a subclass without (\d+) months of index returns: (.+)/);
    if (short) return `Pro podtřídy ${short[2]} chybí ${short[1]} měsíců historie indexu.`;
    const none = detail.match(/^No part of the portfolio .* has (\d+) months of returns/);
    if (none) return `Žádná část portfolia nemá potřebných ${none[1]} měsíců historie indexu.`;
    const common = detail.match(/^At least (\d+) months of index returns .* needed, (\d+) found/);
    if (common) return `Pro simulaci je potřeba alespoň ${common[1]} společných měsíců historie indexů. K dispozici je ${common[2]}.`;
  }
  return fallback[status] || `Požadavek selhal (${status}).`;
}
