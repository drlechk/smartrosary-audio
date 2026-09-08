import { promises as fs } from 'node:fs';
import path from 'node:path';
import { BACKENDS } from './audio-selection.mjs';
import { readAudioEncoding } from './audio-encoding.mjs';

const repoRoot = path.resolve(new URL('..', import.meta.url).pathname);
const textsPath = path.join(repoRoot, 'basic-prayer-texts.json');
const audioLanguagesDir = path.join(repoRoot, 'audio-languages');
const audioPackagePath = path.join(repoRoot, 'audio-package.json');
const outputPath = path.join(repoRoot, 'audio-data.json');
const siteDirArg = process.argv.find((arg) => arg.startsWith('--site-dir='));
const siteDir = siteDirArg ? path.resolve(repoRoot, siteDirArg.split('=').slice(1).join('=')) : null;

if (siteDir && (siteDir === repoRoot || !siteDir.startsWith(`${repoRoot}${path.sep}`))) {
  throw new Error('--site-dir must point to a staging directory inside this repository');
}

const languageNames = {
  pl: 'Polski',
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
  la: 'Latina',
  pt: 'Português'
};

const languageOrder = ['pl', 'en', 'de', 'fr', 'es', 'it', 'pt', 'la'];

const clipTitles = {
  en: {
    '010': "Apostles' Creed",
    '020': 'Our Father, first part',
    '021': 'Our Father, second part',
    '030': 'Hail Mary, first part',
    '031': 'Hail Mary, second part',
    '032': 'We fly to Thy protection',
    '040': 'Glory Be',
    '050': 'Fatima prayer',
    '060': 'Divine Mercy Chaplet: Eternal Father prayer',
    '070': 'Divine Mercy Chaplet: For the sake of His sorrowful Passion',
    '071': 'Divine Mercy Chaplet: mercy response',
    '080': 'Divine Mercy Chaplet: Holy God prayer',
    '090': 'Divine Mercy Chaplet: Jesus, I trust in You',
    '100': 'Rosary of Peace: for the victory of Mary',
    '110': 'Rosary of Peace: for the defeat of Satan',
    '120': 'Rosary of Peace: for the triumph of the Immaculate Heart of Mary',
    '130': 'Rosary of Peace: Queen of Peace, pray for us',
    mT1: 'Joyful Mysteries set title',
    mT2: 'Luminous Mysteries set title',
    mT3: 'Sorrowful Mysteries set title',
    mT4: 'Glorious Mysteries set title',
    mT5: 'Divine Mercy Chaplet title'
  },
  pl: {
    '010': 'Skład Apostolski',
    '020': 'Ojcze nasz, pierwsza część',
    '021': 'Ojcze nasz, druga część',
    '030': 'Zdrowaś Maryjo, pierwsza część',
    '031': 'Zdrowaś Maryjo, druga część',
    '032': 'Pod Twoją obronę',
    '040': 'Chwała Ojcu',
    '050': 'Modlitwa fatimska',
    '060': 'Koronka do Miłosierdzia Bożego: modlitwa Ojcze Przedwieczny',
    '070': 'Koronka do Miłosierdzia Bożego: Dla Jego bolesnej męki',
    '071': 'Koronka do Miłosierdzia Bożego: odpowiedź o miłosierdzie',
    '080': 'Koronka do Miłosierdzia Bożego: Święty Boże',
    '090': 'Koronka do Miłosierdzia Bożego: Jezu, ufam Tobie',
    '100': 'Różaniec Pokoju: w intencji zwycięstwa Maryi',
    '110': 'Różaniec Pokoju: o pokonanie Szatana',
    '120': 'Różaniec Pokoju: za triumf Niepokalanego Serca Maryi',
    '130': 'Różaniec Pokoju: Królowo Pokoju, módl się za nami',
    mT1: 'Tytuł tajemnic radosnych',
    mT2: 'Tytuł tajemnic światła',
    mT3: 'Tytuł tajemnic bolesnych',
    mT4: 'Tytuł tajemnic chwalebnych',
    mT5: 'Tytuł Koronki do Miłosierdzia Bożego'
  },
  de: {
    '010': 'Apostolisches Glaubensbekenntnis',
    '020': 'Vaterunser, erster Teil',
    '021': 'Vaterunser, zweiter Teil',
    '030': 'Gegrüßet seist du, Maria, erster Teil',
    '031': 'Gegrüßet seist du, Maria, zweiter Teil',
    '032': 'Unter deinen Schutz',
    '040': 'Ehre sei dem Vater',
    '050': 'Fatima-Gebet',
    '060': 'Barmherzigkeitsrosenkranz: Ewiger Vater',
    '070': 'Barmherzigkeitsrosenkranz: Durch sein schmerzhaftes Leiden',
    '071': 'Barmherzigkeitsrosenkranz: Erbarme dich unser',
    '080': 'Barmherzigkeitsrosenkranz: Heiliger Gott',
    '090': 'Barmherzigkeitsrosenkranz: Jesus, ich vertraue auf dich',
    '100': 'Rosenkranz des Friedens: für den Sieg Mariens',
    '110': 'Rosenkranz des Friedens: für die Niederlage Satans',
    '120': 'Rosenkranz des Friedens: für den Triumph des Unbefleckten Herzens Mariens',
    '130': 'Rosenkranz des Friedens: Königin des Friedens, bitte für uns',
    mT1: 'Titel der freudenreichen Geheimnisse',
    mT2: 'Titel der lichtreichen Geheimnisse',
    mT3: 'Titel der schmerzhaften Geheimnisse',
    mT4: 'Titel der glorreichen Geheimnisse',
    mT5: 'Titel des Barmherzigkeitsrosenkranzes'
  },
  es: {
    '010': 'Credo de los Apóstoles',
    '020': 'Padre nuestro, primera parte',
    '021': 'Padre nuestro, segunda parte',
    '030': 'Ave María, primera parte',
    '031': 'Ave María, segunda parte',
    '032': 'Bajo tu amparo',
    '040': 'Gloria al Padre',
    '050': 'Oración de Fátima',
    '060': 'Coronilla de la Divina Misericordia: oración del Padre Eterno',
    '070': 'Coronilla de la Divina Misericordia: Por su dolorosa Pasión',
    '071': 'Coronilla de la Divina Misericordia: respuesta de misericordia',
    '080': 'Coronilla de la Divina Misericordia: Santo Dios',
    '090': 'Coronilla de la Divina Misericordia: Jesús, en ti confío',
    '100': 'Rosario de la Paz: por la victoria de María',
    '110': 'Rosario de la Paz: por la derrota de Satanás',
    '120': 'Rosario de la Paz: por el triunfo del Inmaculado Corazón de María',
    '130': 'Rosario de la Paz: Reina de la Paz, ruega por nosotros',
    mT1: 'Título de los misterios gozosos',
    mT2: 'Título de los misterios luminosos',
    mT3: 'Título de los misterios dolorosos',
    mT4: 'Título de los misterios gloriosos',
    mT5: 'Título de la Coronilla de la Divina Misericordia'
  },
  fr: {
    '010': 'Symbole des Apôtres',
    '020': 'Notre Père, première partie',
    '021': 'Notre Père, deuxième partie',
    '030': 'Je vous salue Marie, première partie',
    '031': 'Je vous salue Marie, deuxième partie',
    '032': 'Sous l’abri de ta miséricorde',
    '040': 'Gloire au Père',
    '050': 'Prière de Fatima',
    '060': 'Chapelet de la Divine Miséricorde : prière du Père Éternel',
    '070': 'Chapelet de la Divine Miséricorde : Par sa douloureuse Passion',
    '071': 'Chapelet de la Divine Miséricorde : réponse de miséricorde',
    '080': 'Chapelet de la Divine Miséricorde : Dieu Saint',
    '090': "Chapelet de la Divine Miséricorde : Jésus, j'ai confiance en toi",
    '100': 'Rosaire de la Paix : pour la victoire de Marie',
    '110': 'Rosaire de la Paix : pour la défaite de Satan',
    '120': 'Rosaire de la Paix : pour le triomphe du Cœur Immaculé de Marie',
    '130': 'Rosaire de la Paix : Reine de la paix, priez pour nous',
    mT1: 'Titre des mystères joyeux',
    mT2: 'Titre des mystères lumineux',
    mT3: 'Titre des mystères douloureux',
    mT4: 'Titre des mystères glorieux',
    mT5: 'Titre du Chapelet de la Divine Miséricorde'
  },
  it: {
    '010': 'Credo degli Apostoli',
    '020': 'Padre nostro, prima parte',
    '021': 'Padre nostro, seconda parte',
    '030': 'Ave Maria, prima parte',
    '031': 'Ave Maria, seconda parte',
    '032': 'Sotto la tua protezione',
    '040': 'Gloria al Padre',
    '050': 'Preghiera di Fatima',
    '060': 'Coroncina della Divina Misericordia: preghiera dell\'Eterno Padre',
    '070': 'Coroncina della Divina Misericordia: Per la sua dolorosa Passione',
    '071': 'Coroncina della Divina Misericordia: risposta di misericordia',
    '080': 'Coroncina della Divina Misericordia: Santo Dio',
    '090': 'Coroncina della Divina Misericordia: Gesù, confido in Te',
    '100': 'Rosario della Pace: per la vittoria di Maria',
    '110': 'Rosario della Pace: per la sconfitta di Satana',
    '120': 'Rosario della Pace: per il trionfo del Cuore Immacolato di Maria',
    '130': 'Rosario della Pace: Regina della pace, prega per noi',
    mT1: 'Titolo dei misteri gaudiosi',
    mT2: 'Titolo dei misteri luminosi',
    mT3: 'Titolo dei misteri dolorosi',
    mT4: 'Titolo dei misteri gloriosi',
    mT5: 'Titolo della Coroncina della Divina Misericordia'
  },
  pt: {
    '010': 'Credo dos Apóstolos',
    '020': 'Pai Nosso, primeira parte',
    '021': 'Pai Nosso, segunda parte',
    '030': 'Avé Maria, primeira parte',
    '031': 'Avé Maria, segunda parte',
    '032': 'À Vossa Proteção',
    '040': 'Glória ao Pai',
    '050': 'Oração de Fátima',
    '060': 'Terço da Divina Misericórdia: oração do Pai Eterno',
    '070': 'Terço da Divina Misericórdia: Pela sua dolorosa Paixão',
    '071': 'Terço da Divina Misericórdia: resposta de misericórdia',
    '080': 'Terço da Divina Misericórdia: Deus Santo',
    '090': 'Terço da Divina Misericórdia: Jesus, eu confio em vós',
    '100': 'Rosário da Paz: pela vitória de Maria',
    '110': 'Rosário da Paz: pela derrota de Satanás',
    '120': 'Rosário da Paz: pelo triunfo do Imaculado Coração de Maria',
    '130': 'Rosário da Paz: Rainha da paz, rogai por nós',
    mT1: 'Título dos mistérios gozosos',
    mT2: 'Título dos mistérios luminosos',
    mT3: 'Título dos mistérios dolorosos',
    mT4: 'Título dos mistérios gloriosos',
    mT5: 'Título do Terço da Divina Misericórdia'
  },
  la: {
    '010': 'Symbolum Apostolicum',
    '020': 'Pater Noster, pars prima',
    '021': 'Pater Noster, pars secunda',
    '030': 'Ave Maria, pars prima',
    '031': 'Ave Maria, pars secunda',
    '032': 'Sub tuum praesidium',
    '040': 'Gloria Patri',
    '050': 'Oratio Fatimae',
    '060': 'Corona Divinae Misericordiae: Pater aeterne',
    '070': 'Corona Divinae Misericordiae: Pro dolorosa Eius passione',
    '071': 'Corona Divinae Misericordiae: responsum misericordiae',
    '080': 'Corona Divinae Misericordiae: Sanctus Deus',
    '090': 'Corona Divinae Misericordiae: Iesu, confido in Te',
    '100': 'Rosarium Pacis: pro victoria Mariae',
    '110': 'Rosarium Pacis: ad Satanam devincendum',
    '120': 'Rosarium Pacis: pro triumpho Immaculati Cordis Mariae',
    '130': 'Rosarium Pacis: Regina pacis, ora pro nobis',
    mT1: 'Titulus mysteriorum gaudiosorum',
    mT2: 'Titulus mysteriorum luminosorum',
    mT3: 'Titulus mysteriorum dolorosorum',
    mT4: 'Titulus mysteriorum gloriosorum',
    mT5: 'Titulus Coronae Divinae Misericordiae'
  }
};

const mysterySetNames = {
  en: {
    1: 'Joyful Mystery',
    2: 'Luminous Mystery',
    3: 'Sorrowful Mystery',
    4: 'Glorious Mystery'
  },
  pl: {
    1: 'Tajemnica radosna',
    2: 'Tajemnica światła',
    3: 'Tajemnica bolesna',
    4: 'Tajemnica chwalebna'
  },
  de: {
    1: 'Freudenreiches Geheimnis',
    2: 'Lichtreiches Geheimnis',
    3: 'Schmerzhaftes Geheimnis',
    4: 'Glorreiches Geheimnis'
  },
  es: {
    1: 'Misterio gozoso',
    2: 'Misterio luminoso',
    3: 'Misterio doloroso',
    4: 'Misterio glorioso'
  },
  fr: {
    1: 'Mystère joyeux',
    2: 'Mystère lumineux',
    3: 'Mystère douloureux',
    4: 'Mystère glorieux'
  },
  it: {
    1: 'Mistero gaudioso',
    2: 'Mistero luminoso',
    3: 'Mistero doloroso',
    4: 'Mistero glorioso'
  },
  pt: {
    1: 'Mistério gozoso',
    2: 'Mistério luminoso',
    3: 'Mistério doloroso',
    4: 'Mistério glorioso'
  },
  la: {
    1: 'Mysterium gaudiosum',
    2: 'Mysterium luminosum',
    3: 'Mysterium dolorosum',
    4: 'Mysterium gloriosum'
  }
};

const clipGroups = {
  en: {
    rosary: 'Rosary prayers',
    chaplet: 'Divine Mercy Chaplet',
    peace: 'Rosary of Peace',
    setTitles: 'Mystery set titles',
    mysteryTitles: 'Mystery titles'
  },
  pl: {
    rosary: 'Modlitwy różańcowe',
    chaplet: 'Koronka do Miłosierdzia Bożego',
    peace: 'Różaniec Pokoju',
    setTitles: 'Tytuły zestawów tajemnic',
    mysteryTitles: 'Tytuły tajemnic'
  },
  de: {
    rosary: 'Rosenkranzgebete',
    chaplet: 'Barmherzigkeitsrosenkranz',
    peace: 'Rosenkranz des Friedens',
    setTitles: 'Titel der Geheimnisreihen',
    mysteryTitles: 'Titel der Geheimnisse'
  },
  es: {
    rosary: 'Oraciones del rosario',
    chaplet: 'Coronilla de la Divina Misericordia',
    peace: 'Rosario de la Paz',
    setTitles: 'Títulos de grupos de misterios',
    mysteryTitles: 'Títulos de misterios'
  },
  fr: {
    rosary: 'Prières du chapelet',
    chaplet: 'Chapelet de la Divine Miséricorde',
    peace: 'Rosaire de la Paix',
    setTitles: 'Titres des séries de mystères',
    mysteryTitles: 'Titres des mystères'
  },
  it: {
    rosary: 'Preghiere del rosario',
    chaplet: 'Coroncina della Divina Misericordia',
    peace: 'Rosario della Pace',
    setTitles: 'Titoli delle serie di misteri',
    mysteryTitles: 'Titoli dei misteri'
  },
  pt: {
    rosary: 'Orações do rosário',
    chaplet: 'Terço da Divina Misericórdia',
    peace: 'Rosário da Paz',
    setTitles: 'Títulos dos conjuntos de mistérios',
    mysteryTitles: 'Títulos dos mistérios'
  },
  la: {
    rosary: 'Preces Rosarii',
    chaplet: 'Corona Divinae Misericordiae',
    peace: 'Rosarium Pacis',
    setTitles: 'Tituli ordinum mysteriorum',
    mysteryTitles: 'Tituli mysteriorum'
  }
};

const fixedOrder = [
  '010', '020', '021', '030', '031', '032', '040', '050',
  '060', '070', '071', '080', '090',
  'mT1', 'mT2', 'mT3', 'mT4', 'mT5'
];

const compendiumUrls = {
  en: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html',
  de: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_ge.html',
  es: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_sp.html',
  fr: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_fr.html',
  it: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_it.html',
  pt: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_po.html'
};

const migrantRosaryUrls = {
  en: 'https://www.vatican.va/roman_curia/pontifical_councils/migrants/Rosario/rc_pc_migrants_rosario_en.html',
  de: 'https://www.vatican.va/roman_curia/pontifical_councils/migrants/Rosario/rc_pc_migrants_rosario_ge.html',
  es: 'https://www.vatican.va/roman_curia/pontifical_councils/migrants/Rosario/rc_pc_migrants_rosario_sp.html',
  fr: 'https://www.vatican.va/roman_curia/pontifical_councils/migrants/Rosario/rc_pc_migrants_rosario_fr.html',
  it: 'https://www.vatican.va/roman_curia/pontifical_councils/migrants/Rosario/rc_pc_migrants_rosario_it.html',
  pt: 'https://www.vatican.va/roman_curia/pontifical_councils/migrants/Rosario/rc_pc_migrants_rosario_po.html'
};

const divineMercyUrls = {
  en: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_en.html',
  de: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_ge.html',
  es: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_sp.html',
  fr: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_fr.html',
  it: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_it.html',
  pl: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_pl.html',
  pt: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_po.html',
  la: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020629_decree-ii_lt.html'
};

const sourceRefs = {
  commonPrayers: {
    label: 'Vatican: Compendium of the Catechism of the Catholic Church, Appendix A - Common Prayers',
    urls: compendiumUrls,
    fallbackLanguage: 'en'
  },
  rosaryMysteries: {
    label: 'Vatican: Compendium of the Catechism of the Catholic Church, The Rosary',
    urls: {
      ...compendiumUrls,
      pl: 'https://www.vatican.va/content/john-paul-ii/pl/apost_letters/2002/documents/hf_jp-ii_apl_20021016_rosarium-virginis-mariae.html',
      la: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html'
    },
    fallbackLanguage: 'en'
  },
  subTuum: {
    label: 'Vatican: Enchiridion Indulgentiarum, Sub tuum praesidium',
    urls: {
      la: 'https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020826_enchiridion-indulgentiarum_lt.html'
    },
    fallbackLanguage: 'la'
  },
  fatimaPrayer: {
    label: 'Vatican: Rosary of Migrants and Itinerants, O My Jesus',
    urls: migrantRosaryUrls,
    fallbackLanguage: 'en'
  },
  divineMercy: {
    label: 'Vatican: Apostolic Penitentiary Decree on Divine Mercy devotions',
    urls: divineMercyUrls,
    fallbackLanguage: 'en'
  }
};

function getSourceRef(sourceKey, languageCode) {
  const source = sourceRefs[sourceKey];
  const sourceLanguage = source.urls[languageCode] ? languageCode : source.fallbackLanguage;
  const fallbackNote = sourceLanguage === languageCode ? '' : ` (${languageNames[sourceLanguage] || sourceLanguage.toUpperCase()})`;
  return {
    label: `${source.label}${fallbackNote}`,
    url: source.urls[sourceLanguage]
  };
}

function getClipSources(id, languageCode) {
  if (['010', '020', '021', '030', '031', '040'].includes(id)) {
    return [getSourceRef('commonPrayers', languageCode)];
  }
  if (id === '032') return [getSourceRef('subTuum', languageCode)];
  if (id === '050') return [getSourceRef('fatimaPrayer', languageCode)];
  if (['060', '070', '071', '080', '090', 'mT5'].includes(id)) {
    return [getSourceRef('divineMercy', languageCode)];
  }
  if (/^mT[1-4]$/.test(id) || /^m[1-5][1-4]$/.test(id)) {
    return [getSourceRef('rosaryMysteries', languageCode)];
  }
  return [];
}

function clipSortKey(id) {
  const fixedIndex = fixedOrder.indexOf(id);
  if (fixedIndex !== -1) return fixedIndex;
  const mysteryMatch = /^m([1-5])([1-4])$/.exec(id);
  if (mysteryMatch) {
    const mysteryNumber = Number(mysteryMatch[1]);
    const setNumber = Number(mysteryMatch[2]);
    return fixedOrder.length + (setNumber - 1) * 5 + mysteryNumber - 1;
  }
  return fixedOrder.length + 100 + id.charCodeAt(0);
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function getAudioLanguageTexts(languageCode) {
  const filePath = path.join(audioLanguagesDir, `${languageCode}.json`);
  if (!(await exists(filePath))) return {};
  const data = await readJson(filePath);
  return data.texts || {};
}

async function getAudioVersion() {
  const audioPackage = await readJson(audioPackagePath);
  if (audioPackage.format !== 'smartrosary-audio-package-v1' || !audioPackage.version) {
    throw new Error('audio-package.json must contain format smartrosary-audio-package-v1 and a version');
  }
  return audioPackage.version;
}

function getClipTitle(id, languageCode) {
  const titles = clipTitles[languageCode] || clipTitles.en;
  if (titles[id]) return titles[id];
  const mysteryMatch = /^m([1-5])([1-4])$/.exec(id);
  if (!mysteryMatch) return id;
  const mysteryNumber = Number(mysteryMatch[1]);
  const setNumber = Number(mysteryMatch[2]);
  const setNames = mysterySetNames[languageCode] || mysterySetNames.en;
  return `${setNames[setNumber]} ${mysteryNumber}`;
}

function getClipGroup(id, languageCode) {
  const groups = clipGroups[languageCode] || clipGroups.en;
  if (/^\d/.test(id) && Number(id) < 60) return groups.rosary;
  if (['100', '110', '120', '130'].includes(id)) return groups.peace;
  if (/^\d/.test(id)) return groups.chaplet;
  if (/^mT/.test(id)) return groups.setTitles;
  return groups.mysteryTitles;
}

function variantSort(a, b) {
  return a.voice.localeCompare(b.voice) || a.id.localeCompare(b.id);
}

async function copyFileIntoSite(relativeFile) {
  if (!siteDir) return;
  const source = path.join(repoRoot, relativeFile);
  const target = path.join(siteDir, relativeFile);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(source, target);
}

async function copyPublicFiles(voiceIds) {
  if (!siteDir) return;
  await fs.rm(siteDir, { recursive: true, force: true });
  await fs.mkdir(siteDir, { recursive: true });
  await copyFileIntoSite('index.html');
  await copyFileIntoSite('favicon.svg');
  await copyFileIntoSite('audio-data.json');
  await copyFileIntoSite('scripts/audio-selection.mjs');
  for (const voiceId of voiceIds) {
    const sourceDir = path.join(repoRoot, voiceId);
    const targetDir = path.join(siteDir, voiceId);
    await fs.mkdir(targetDir, { recursive: true });
    const files = (await fs.readdir(sourceDir)).filter((name) => name.endsWith('.mp3'));
    for (const file of files) {
      await fs.copyFile(path.join(sourceDir, file), path.join(targetDir, file));
    }
  }
}

async function build() {
  const basic = await readJson(textsPath);
  const audioVersion = await getAudioVersion();
  const voices = basic.voices || {};
  const languages = new Map();
  const publicVoiceIds = [];

  for (const [voiceId, voiceInfo] of Object.entries(voices)) {
    const languageCode = voiceInfo.texts;
    const relativeDir = `${voiceInfo.backend || 'chatterbox'}/${voiceId.replace(/-omnivoice$/, '')}`;
    const voiceDir = path.join(repoRoot, relativeDir);
    if (!(await exists(voiceDir))) continue;

    const files = (await fs.readdir(voiceDir))
      .filter((name) => name.endsWith('.mp3'))
      .sort((a, b) => clipSortKey(path.basename(a, '.mp3')) - clipSortKey(path.basename(b, '.mp3')));

    if (!files.length) continue;
    publicVoiceIds.push(relativeDir);

    const audioTexts = await getAudioLanguageTexts(languageCode);
    const clips = [];
    // Bound ffprobe processes while retaining the existing clip order.
    for (let offset = 0; offset < files.length; offset += 4) {
      clips.push(...await Promise.all(files.slice(offset, offset + 4).map(async (fileName) => {
        const id = path.basename(fileName, '.mp3');
        const stat = await fs.stat(path.join(voiceDir, fileName));
        return {
          id,
          file: `${relativeDir}/${fileName}`,
          title: getClipTitle(id, languageCode),
          group: getClipGroup(id, languageCode),
          text: basic.texts?.[languageCode]?.[id] || audioTexts[id] || '',
          sources: getClipSources(id, languageCode),
          bytes: stat.size,
          encoding: await readAudioEncoding(path.join(voiceDir, fileName))
        };
      })));
    }

    if (!languages.has(languageCode)) {
      languages.set(languageCode, {
        code: languageCode,
        name: languageNames[languageCode] || languageCode.toUpperCase(),
        variants: []
      });
    }

    languages.get(languageCode).variants.push({
      id: voiceId,
      voice: voiceInfo.voice || voiceId,
      backend: voiceInfo.backend || 'chatterbox',
      speakerId: voiceInfo.speaker_id || voiceId.split('-').slice(1).join('-'),
      language: voiceInfo.language || languageCode,
      version: audioVersion,
      clipCount: clips.length,
      clips
    });
  }

  const data = {
    backends: BACKENDS.filter((backend) => Array.from(languages.values()).some((language) => language.variants.some((variant) => variant.backend === backend.id))),
    languages: Array.from(languages.values())
      .sort((a, b) => {
        const aOrder = languageOrder.indexOf(a.code);
        const bOrder = languageOrder.indexOf(b.code);
        const orderDiff = (aOrder === -1 ? 999 : aOrder) - (bOrder === -1 ? 999 : bOrder);
        return orderDiff || a.name.localeCompare(b.name);
      })
      .map((language) => ({
        ...language,
        variants: language.variants.sort(variantSort)
      }))
  };

  await fs.writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`);
  await copyPublicFiles(publicVoiceIds);
  console.log(`Wrote ${path.relative(repoRoot, outputPath)} with ${data.languages.length} languages.`);
  if (siteDir) console.log(`Prepared ${path.relative(repoRoot, siteDir)} for GitHub Pages.`);
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
