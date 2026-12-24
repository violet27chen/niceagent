import React, { useState, useEffect, useRef } from 'react';
import { SearchIcon, CloseIcon } from '../uiIcons';
import { t } from '../i18n';

// Controlled input with 300ms debounce on the callback value.
export function SearchBox({ value = '', onChange, locale }) {
  const [val, setVal] = useState(value);
  const timer = useRef(null);

  useEffect(() => {
    setVal(value);
  }, [value]);

  const handle = (e) => {
    const v = e.target.value;
    setVal(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(v), 300);
  };

  const clear = () => {
    setVal('');
    if (timer.current) clearTimeout(timer.current);
    onChange('');
  };

  return (
    <div className="search">
      <SearchIcon className="search__icon" width={18} height={18} />
      <input
        className="search__input"
        type="search"
        value={val}
        onChange={handle}
        placeholder={t(locale, 'searchPlaceholder')}
        aria-label={t(locale, 'searchAria')}
        autoComplete="off"
      />
      {val && (
        <button type="button" className="search__clear" onClick={clear} aria-label={t(locale, 'clearSearch')}>
          <CloseIcon width={16} height={16} />
        </button>
      )}
    </div>
  );
}
