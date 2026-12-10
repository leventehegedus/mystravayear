import { azA, cap, nf } from '../lib/format';

/** Ends a sentence with a period unless it already ends with one (dates like `okt. 11.` do). */
const dot = (s: string): string => (s.endsWith('.') ? s : s + '.');

/** All user-facing Hungarian strings. Add another language by copying this file with the same shape. */
export const hu = {
  months: [
    'január',
    'február',
    'március',
    'április',
    'május',
    'június',
    'július',
    'augusztus',
    'szeptember',
    'október',
    'november',
    'december',
  ],
  monthsShort: ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'],
  monthsInitial: ['J', 'F', 'M', 'Á', 'M', 'J', 'J', 'A', 'Sz', 'O', 'N', 'D'],
  weekdays: ['hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat', 'vasárnap'],
  weekdaysShort: ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'],
  sports: {
    run: 'Futás',
    ride: 'Kerékpár',
    walk: 'Gyaloglás',
    hike: 'Túra',
    swim: 'Úszás',
    yoga: 'Jóga',
    ski: 'Sífutás',
    strength: 'Erősítés',
    workout: 'Edzés',
    row: 'Evezés',
    other: 'Egyéb',
  } as Record<string, string>,
  races: { marathon: 'maraton', half: 'félmaraton', '10k': '10 km', '5k': '5 km' } as Record<string, string>,

  app: {
    name: 'Futóposztereim',
    tagline: 'A futóéved 17 retró poszteren, Instagram-méretben.',
    connect: 'Csatlakozás a Stravával',
    demo: 'Kipróbálom minta adatokkal',
    privacyShort: 'Az adataidat nem tároljuk, csak a böngésződben gyorsítótárazzuk.',
    landingLead:
      'Jelentkezz be a Stravával, válassz egy évet, és a futásaidból 17 nagy körökből épülő, retró posztert készítünk. Letöltheted egyenként vagy egyben, és mehetnek Instagramra lapozós posztként.',
    landingSteps: [
      'Bejelentkezés a Stravával (csak olvasási jog)',
      'Évválasztás, a futások betöltése',
      '1080×1350-es PNG-k letöltése, egyenként vagy ZIP-ben',
    ],
    year: 'Év',
    refresh: 'Frissítés',
    logout: 'Kijelentkezés',
    exitDemo: 'Kilépés a mintából',
    demoBadge: 'Minta adatok',
    loading: (n: number) => (n ? `${n} edzés betöltve…` : 'Edzések betöltése…'),
    loadingCache: 'Betöltés a gyorsítótárból…',
    basic: 'Alap 10',
    bonus: 'Bónusz 5',
    downloadPng: 'PNG letöltése',
    downloadAll: 'Mind letöltése (ZIP)',
    share: 'Megosztás Instagramra',
    exporting: (i: number, n: number) => `PNG készítése ${i}/${n}…`,
    zipping: 'ZIP összeállítása…',
    scale: 'Felbontás',
    open: 'Megnyitás nagyban',
    close: 'Bezárás',
    prev: 'Előző',
    next: 'Következő',
    counter: (i: number, n: number) => `${i} / ${n}`,
    notEnough: 'Ehhez a poszterhez nincs elég adat',
    notEnoughSub: 'A ZIP-be nem kerül bele.',
    settings: 'Beállítások',
    snapRaces: 'Versenytávok kerekítése',
    snapRacesHint:
      'A 42,0–43,0 km-es futás maratonként (42,2 km) szerepel; ugyanígy a félmaraton, 10 és 5 km.',
    maxHr: 'Max. pulzus',
    maxHrHint: 'A terhelésbecsléshez, ha a Strava nem ad Relative Effortot.',
    seam: 'lapozás',
    panoramaHalf: (k: number) => `${k}. kép`,
    panorama: 'Panoráma',
    lastFetched: (s: string) => `Letöltve: ${s}`,
    noYears: 'Nincs elérhető év',
    errors: {
      generic: 'Hiba történt. Próbáld újra.',
      rateLimit: (min: number) =>
        `Strava korlát: túl sok kérés. Próbáld később${min ? `, kb. ${min} perc múlva` : ''}.`,
      unauthorized: 'A Strava-munkamenet lejárt. Jelentkezz be újra.',
      revoked: 'A hozzáférést visszavonták. Jelentkezz be újra, ha folytatnád.',
      network: 'Nincs kapcsolat a szerverrel.',
      export: 'Nem sikerült a PNG elkészítése.',
      state: 'A bejelentkezés nem sikerült (érvénytelen állapot). Próbáld újra.',
      denied: 'A Strava-hozzáférést nem engedélyezted.',
      config: 'A szerver Strava-beállítása hiányzik (lásd a README-t).',
    },
    retry: 'Újra',
    backHome: 'Vissza a kezdőlapra',
    privacy: 'Adatok kezelése',
    poweredBy: 'Powered by Strava',
    revoke: 'Hozzáférés visszavonása',
    revokeConfirm: 'Biztosan visszavonod az alkalmazás hozzáférését a Strava-fiókodhoz?',
    clearCache: 'Helyi gyorsítótár törlése',
    cacheCleared: 'A helyi gyorsítótár törölve.',
    privacyTitle: 'Adatok kezelése',
    privacyBody: [
      'Az alkalmazás a Strava API-n keresztül, csak olvasási joggal (read, activity:read_all) kéri le az edzéseidet.',
      'A szerveren nem tárolunk edzésadatot. A Strava-hozzáférési tokenek egy titkosított, httpOnly sütiben vannak a böngésződben; a böngészőben futó kód nem látja őket.',
      'Az egy évre letöltött, tömörített edzéslistát a böngésződ IndexedDB-tárában gyorsítótárazzuk, hogy ne kelljen újra és újra lekérni. Ezt bármikor törölheted lent.',
      'Az adataidat csak te látod. Nincs nyilvános oldal vagy ranglista; a posztereket te töltöd le és te osztod meg.',
      'Kijelentkezéskor a süti törlődik. A „Hozzáférés visszavonása” a Stravánál is visszavonja az alkalmazás jogosultságát.',
    ],
  },

  /** Poster titles, labels and the generated "take" sentences. */
  p: {
    dataBtn: 'adatok',
  },
  posters: {
    titles: {
      1: (y: number) => `${y} · futás`,
      2: 'Havi kilométerek',
      3: 'Heti kilométerek',
      4: 'Forma és fáradtság',
      5: 'Edzésidő sportáganként',
      6: 'Melyik napon, mikor',
      7: 'Napszak',
      8: 'Tempó és pulzus',
      9: 'Hosszú vagy rövid nap?',
      10: '10 leghosszabb futás',
      11: 'Az év naptára',
      13: 'Kumulált kilométerek',
      14: 'Hány napot futsz egy héten?',
      15: 'Milyen tempóban futsz?',
      16: 'Könnyű futások tempója',
      17: '10 legkeményebb nap',
    } as Record<number, string | ((y: number) => string)>,
    c1: {
      aria: 'Az év futott kilométerei összesen',
      kmRun: 'km futás',
      days: 'futónap',
      hours: 'óra',
      pace: 'átl. tempó /km',
      take: (ongoing: boolean, km: string, days: number) =>
        ongoing ? `Az év eddig: ${km} km ${days} futónapon.` : `Egy év, egy kör: ${km} km ${days} futónapon.`,
      th: ['mutató', 'érték'],
      rows: ['futott km', 'futónap', 'futásidő (óra)', 'átl. tempó (/km)'],
    },
    c2: {
      aria: 'Havi futott kilométerek körökkel',
      noDataYet: 'még nincs adat',
      noRun: 'nem volt futás',
      tip: (mo: string, km: string, days: number, h: string, running: boolean) =>
        `${mo}: ${km} km\n${days} futónap · ${h} óra${running ? '\n(a hónap még tart)' : ''}`,
      take: (mo: string, km: string, avg: string | null, ongoing: boolean) =>
        `Csúcs: ${mo} (${km} km).` +
        (avg ? ` Átlag: ${avg} km/hó${ongoing ? ' (a most futó hónap nélkül)' : ''}.` : ''),
      th: ['hónap', 'km', 'futónap', 'óra'],
    },
    c3: {
      aria: 'Heti futott kilométerek oszlopokkal',
      unit: 'km / hét',
      avgLbl: (a: string) => `- - átlag ${a} km/hét`,
      peak: (x: string) => `csúcs ${x}`,
      tip: (a: string, b: string, km: string, days: number, partial: boolean) =>
        `${a} – ${b}: ${km} km\n${days} futónap${partial ? ' (a hét még tart)' : ''}`,
      take: (avg: string, max: string, on: string) =>
        `Átlag ${avg} km/hét; a legerősebb hét ${max} km volt (a ${on} kezdődő héten).`,
      th: ['hét kezdete', 'km', 'futónap'],
    },
    c4: {
      aria: 'Forma és fáradtság az év során',
      fit: 'forma',
      fat: 'fáradtság',
      fitLegend: 'forma (42 napos)',
      fatLegend: 'fáradtság (7 napos)',
      tip: (d: string, f: number, a: number, bal: string) =>
        `${d}\nforma ${f} · fáradtság ${a}\nfrissesség ${bal}`,
      take: (peak: number, on: string, now: number, ongoing: boolean) =>
        `A formád csúcsa ${peak} volt (${on}), ${ongoing ? 'most' : 'az év végén'} ${now}.`,
      note: (maxHr: number) =>
        `Napi terhelés: Strava Relative Effort, ha nincs: perc × (átl. pulzus / ${maxHr})². Forma = 42, fáradtság = 7 napos exponenciális átlag.`,
      th: ['dátum', 'forma', 'fáradtság'],
    },
    c5: {
      aria: 'Edzésidő sportáganként, a körök területe arányos',
      hours: (h: string) => `${h} óra`,
      tip: (n: string, h: string, k: number, load: string) =>
        `${n}: ${h} óra\n${k} alkalom · terhelés ${load}`,
      take: (sport: string, pct: string, h: string, tot: string) =>
        `${/^[aáeéiíoóöőuúüű]/i.test(sport) ? 'Az' : 'A'} ${sport} az edzésidő ${pct}%-a (${h} óra az összesen ${tot} órából).`,
      th: ['sport', 'óra', 'alkalom'],
    },
    c6: {
      aria: 'Futott kilométerek a hét napja és hónap szerint',
      tip: (wd: string, mo: string, km: string, n: number) => `${wd} · ${mo}: ${km} km\n${n} futónap`,
      take: (wd: string, km: string, we: string) =>
        `Legtöbb km: ${wd} (${km} km). A kilométerek ${we}%-a hétvégére esik.`,
      th: ['nap', 'összes km', 'futónap'],
    },
    c7: {
      aria: 'Futások napszaki eloszlása félórás sávokban',
      peakLbl: 'csúcsóra',
      share: (p: string) => `a km ${p}%-a`,
      tip: (a: string, b: string, km: string, n: number) =>
        `${a}–${b} · ${km} km\n${n} futás érinti ezt a sávot`,
      take: (a: string, b: string, p: string, mor: string, eve: string) =>
        `Legtöbbet ${a} és ${b} között futsz (${p}% a km-ednek). Reggel (5–11) ${mor}%, este (16–22) ${eve}%.`,
      th: ['időszak', 'km', 'futás'],
    },
    c8: {
      aria: 'Tempó és pulzus minden 20 percnél hosszabb futásra',
      yLbl: 'pulzus (ütés/perc)',
      xLbl: '← lassabb  tempó (perc/km)  gyorsabb →',
      tip: (d: string, km: string, p: string, hr: number) => `${d}\n${km} km · ${p}/km · ${hr} ütés/perc`,
      take: (n: number, p: string, hr: string, r: number) => {
        const a = Math.abs(r).toFixed(2).replace('.', ',');
        const rel =
          r < -0.25
            ? 'gyorsabb tempónál magasabb a pulzus'
            : r > 0.25
              ? 'lassabb tempónál magasabb a pulzus'
              : 'a tempó és a pulzus között gyenge az összefüggés';
        return `${n} futás (≥20 perc): átlag ${p}/km tempó, ${hr} ütés/perc. Kapcsolat erőssége: r = ${a} (${rel}).`;
      },
      th: ['mutató', 'érték'],
      rows: ['futás (≥20 perc)', 'átl. tempó', 'átl. pulzus', 'kapcsolat erőssége (|r|)'],
    },
    c9: {
      aria: 'Futónapok eloszlása napi össztáv szerint',
      xLbl: 'futónap napi össztávja (km, 2 km-es sávok)',
      unit: (u: number) => `● = ${u} futónap`,
      tip: (bin: string, c: number) => `${bin} km: ${c} futónap`,
      take: (bin: string, pct: string, med: string) =>
        `A leggyakoribb napi táv ${bin} km (a futónapok ${pct}%-a). Medián: ${med} km.`,
      th: ['napi táv (km)', 'futónap'],
    },
    c10: {
      aria: 'A tíz leghosszabb futás',
      tip: (
        d: string,
        km: string,
        race: string | null,
        real: string | null,
        p: string,
        hr: number | null,
        h: number,
        min: number,
      ) =>
        `${d} · ${km} km${race ? ` (${race}; követett: ${real} km)` : ''}\n${p}/km · ${hr ? hr + ' ütés/perc' : 'nincs pulzus'}\n${h} ó ${min} p`,
      takeMarathon: (n: number, dates: string[], nm: string | null, nmd: string | null) => {
        const w = ['', 'Egy', 'Két', 'Három', 'Négy', 'Öt'][n] ?? String(n);
        const list =
          dates.length > 1 ? dates.slice(0, -1).join(', ') + ' és ' + dates[dates.length - 1] : dates[0];
        return (
          dot(`${w} maraton (42,2 km): ${list}`) +
          (nm ? ` A leghosszabb nem maratoni futás ${nm} km (${nmd}).` : '')
        );
      },
      take: (km: string, d: string, n: number, avg: string) =>
        `A leghosszabb futásod ${km} km volt (${d}); a ${n} leghosszabb átlaga ${avg} km.`,
      th: ['dátum', 'km', 'követett km', 'tempó/km', 'pulzus'],
      viewOnStrava: 'View on Strava',
    },
    c11: {
      aria: 'Naptár: minden nap egy kör, a futónapok mérete a kilométerekkel arányos',
      otherWorkout: 'más edzés',
      rest: 'pihenő',
      legRun: 'futás (méret = km)',
      legOther: 'más edzés',
      legRest: 'pihenő',
      days: (n: number) => `${n} nap`,
      streak: (a: string, b: string) => `leghosszabb futássorozat (${a} – ${b})`,
      gap: (end: string) => `leghosszabb futásmentes szakasz (vége: ${end})`,
      share: (rd: number, nd: number) => `futónap (${rd} / ${nd} nap)`,
      take: (a: string, b: string, rd: number, km: string, other: number) =>
        `${a} – ${b}: ${rd} futónap, ${km} km, plusz ${other} további aktív nap.`,
      empty: 'Az év második fele még előttünk van.',
      summary: (rd: number, nd: number, km: string) => `Az év naptára: ${rd} futónap ${nd} napból, ${km} km.`,
      th: ['hónap', 'futónap', 'aktív nap', 'km'],
    },
    c13: {
      aria: 'Kumulált futott kilométerek az év során',
      lbl: 'összesen, napról napra',
      tip: (d: string, km: string) => `${d}: ${km} km eddig`,
      take: (t: string, days: number, avg: string, ms: [number, string][]) =>
        `${t} km ${days} nap alatt, napi átlag ${avg} km.` +
        ms
          .map(([v, d], i) =>
            i === 0 ? ` ${cap(azA(v))} ${nf(v)}. km: ${d}` : `, ${azA(v)} ${nf(v)}.: ${d}`,
          )
          .join('')
          .replace(/^(.+)$/, (x) => dot(x)),
      th: ['mérföldkő', 'dátum'],
    },
    c14: {
      aria: 'A hetek száma a heti futónapok szerint',
      lbl: 'hány hétben futottál ennyi napot?',
      days: (k: number) => `${k} nap`,
      tip: (k: number, c: number) => `${k} futónap/hét: ${c} hét`,
      take: (mode: number, max: number, weeks: number, five: number) =>
        `Leggyakoribb: ${mode} futónap/hét (${max} hét a ${weeks} teljes hétből). ${five} hétben futottál legalább 5 napot.`,
      th: ['futónap/hét', 'hetek'],
    },
    c15: {
      aria: 'Futott kilométerek tempósávok szerint',
      names: [
        '4:00-nál gyorsabb',
        '4:00–4:30',
        '4:30–5:00',
        '5:00–5:30',
        '5:30–6:00',
        '6:00–6:30',
        '6:30-nál lassabb',
      ],
      lbl: 'tempó /km · km a futásokból (≥10 perc)',
      tip: (n: string, km: string, p: string) => `${n} /km: ${km} km (${p}%)`,
      take: (p: string, band: string, f500: string, f430: string) =>
        `A km-ek ${p}%-át ${band} /km tempóban futod. 5:00/km-nél gyorsabb: ${f500}%, 4:30/km-nél gyorsabb: ${f430}%.`,
      th: ['tempó /km', 'km', '%'],
    },
    c16: {
      aria: 'Könnyű futások átlagtempója havonta',
      lbl: '↑ gyorsabb · könnyű futások átlagtempója /km',
      arrow: { up: '↗ gyorsuló', down: '↘ lassuló', flat: '→ stabil' } as Record<string, string>,
      tip: (mo: string, p: string, n: number) => `${mo}: ${p}/km\n${n} könnyű futás`,
      take: (med: string, a: string, pa: string, b: string, pb: string, d: number, _slope: string) =>
        `Könnyű futás: az éves medián tempódnál (${med}/km) lassabb. ${cap(a)}: ${pa}/km, ${b}: ${pb}/km` +
        (Math.abs(d) < 1
          ? ', gyakorlatilag ugyanannyi.'
          : ` (${nf(Math.abs(d))} mp/km-rel ${d < 0 ? 'gyorsabb' : 'lassabb'}).`),
      th: ['hónap', 'tempó /km', 'futás'],
    },
    c17: {
      aria: 'A tíz legnagyobb edzésterhelésű nap',
      lbl: 'napi edzésterhelés',
      other: 'más edzés',
      tip: (d: string, wd: string, load: number, km: string) => `${d} (${wd}): terhelés ${load}\n${km} km`,
      take: (d: string, load: number, km: string, n: number, we: number) =>
        `A legkeményebb nap ${d} volt (terhelés ${load}, ${km} km). A ${n} napból ${we} hétvégére esett.`,
      th: ['dátum', 'terhelés', 'km'],
    },
  },
};

export type Strings = typeof hu;
