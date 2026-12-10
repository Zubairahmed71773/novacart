import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { translations } from './translations';

/**
 * Translation hook.
 *   const t = useT();
 *   t('add_to_cart')            -> "Add to cart"
 *   t('only_left', { n: 3 })    -> "Only 3 left"
 */
export default function useT() {
  const lang = useSelector((s) => s.ui.lang);
  return useCallback(
    (key, vars) => {
      let text = translations[lang]?.[key] ?? translations.en[key] ?? key;
      if (vars) Object.entries(vars).forEach(([k, v]) => (text = text.replace(`{${k}}`, v)));
      return text;
    },
    [lang],
  );
}
