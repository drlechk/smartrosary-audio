export const BACKENDS = [
  { id: 'chatterbox', label: 'Chatterbox' },
  { id: 'omnivoice', label: 'OmniVoice' }
];

export function backendOf(variant) {
  return variant.backend || 'chatterbox';
}

function speakerOf(variant) {
  return variant.speakerId || variant.id.replace(/^[^-]+-/, '').replace(/-omnivoice$/, '');
}

// Resolve all three controls together so a backend switch never plays another set.
export function selectAudio(data, { backend, language, voice } = {}) {
  const allLanguages = (data.languages || []).filter((item) => item.variants?.length);
  const allVariants = allLanguages.flatMap((item) => item.variants);
  const previous = allVariants.find((item) => item.id === voice);
  const backends = BACKENDS.filter((item) => allVariants.some((variant) => backendOf(variant) === item.id));
  if (!backends.length) throw new Error('No audio sets are available');
  const requested = backend || (previous && backendOf(previous)) || 'chatterbox';
  const selectedBackend = backends.find((item) => item.id === requested)?.id || backends[0].id;
  const languages = allLanguages.filter((item) => item.variants.some((variant) => backendOf(variant) === selectedBackend));
  const selectedLanguage = languages.find((item) => item.code === language) || languages[0];
  const variants = selectedLanguage.variants.filter((item) => backendOf(item) === selectedBackend);
  const variant = variants.find((item) => item.id === voice)
    || (previous && variants.find((item) => speakerOf(item) === speakerOf(previous)))
    || variants[0];
  return { backend: selectedBackend, language: selectedLanguage, variant, backends, languages, variants };
}
