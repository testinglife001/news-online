import { useState, useRef, useCallback, useEffect, useImperativeHandle, forwardRef } from 'react';
import { BanglaTypingEngine } from '../../utils/banglaTyping';

const BanglaField = forwardRef(function BanglaField(
  {
    as: Component = 'input',
    value,
    onChange,
    placeholder,
    className,
    disabled,
    rows,
    onKeyDown,
    ...props
  },
  ref
) {
  const [banglaOn, setBanglaOn] = useState(false);
  const engineRef = useRef(null);
  const inputRef = useRef(null);

  useImperativeHandle(ref, () => inputRef.current);

  useEffect(() => {
    if (banglaOn && !engineRef.current) {
      engineRef.current = new BanglaTypingEngine();
    }
    if (!banglaOn) {
      engineRef.current = null;
    }
  }, [banglaOn]);

  const handleChange = useCallback(
    (e) => {
      if (banglaOn && e.nativeEvent?.inputType === 'insertText') {
        const char = e.nativeEvent.data;
        if (char && /^[a-zA-Z ]$/.test(char)) {
          e.preventDefault();
          const engine = engineRef.current;
          if (!engine) return;

          const target = e.target;
          const start = target.selectionStart;
          const end = target.selectionEnd;
          const before = target.value.slice(0, start);
          const after = target.value.slice(end);

          if (char === ' ') {
            const converted = engine.flush();
            const newVal = before + converted + ' ' + after;
            const cursor = (before + converted + ' ').length;
            onChange?.({ target: { value: newVal } });
            requestAnimationFrame(() => {
              target.setSelectionRange(cursor, cursor);
            });
            return;
          }

          const currentWord = engine.type(char);
          const lastSpace = before.lastIndexOf(' ');
          const wordStart = lastSpace === -1 ? 0 : lastSpace + 1;
          const prefix = before.slice(0, wordStart);
          const newVal = prefix + currentWord + after;
          const cursor = (prefix + currentWord).length;
          onChange?.({ target: { value: newVal } });
          requestAnimationFrame(() => {
            target.setSelectionRange(cursor, cursor);
          });
          return;
        }
      }

      if (!banglaOn) {
        onChange?.(e);
      }
    },
    [banglaOn, onChange]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (banglaOn && e.key === ' ') {
        e.preventDefault();
        const engine = engineRef.current;
        if (!engine) return;
        const target = e.target;
        const start = target.selectionStart;
        const before = target.value.slice(0, start);
        const after = target.value.slice(start);
        const converted = engine.flush();
        const newVal = before + converted + ' ' + after;
        const cursor = (before + converted + ' ').length;
        onChange?.({ target: { value: newVal } });
        requestAnimationFrame(() => {
          target.setSelectionRange(cursor, cursor);
        });
        return;
      }

      if (banglaOn && e.key === 'Enter' && Component === 'textarea') {
        const engine = engineRef.current;
        if (engine) {
          engine.flush();
        }
      }

      if (
        banglaOn &&
        ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab', 'Enter'].includes(e.key)
      ) {
        const target = e.target;
        const start = target.selectionStart;
        if (e.key === 'Backspace' && start > 0) {
          const before = target.value.slice(0, start);
          const after = target.value.slice(start);
          const lastBangla = before.match(/[\u0980-\u09FF]+$/);
          if (lastBangla) {
            const removed = before.slice(0, -lastBangla[0].length);
            const engine = engineRef.current;
            if (engine) {
              engine.reset();
              const textBefore = removed.replace(/[^\u0980-\u09FF]/g, ' ');
              const lastWord = removed.split(/[\s/]+/).pop() || '';
              if (/^[a-zA-Z]+$/.test(lastWord)) {
                engine.buffer = lastWord;
              }
            }
            const newVal = removed + after;
            const cursor = removed.length;
            onChange?.({ target: { value: newVal } });
            requestAnimationFrame(() => {
              target.setSelectionRange(cursor, cursor);
            });
            e.preventDefault();
            return;
          }
        }
      }

      onKeyDown?.(e);
    },
    [banglaOn, onChange, onKeyDown, Component]
  );

  const handlePaste = useCallback(
    (e) => {
      if (banglaOn) {
        const engine = engineRef.current;
        if (engine) {
          engine.flush();
          engine.reset();
        }
      }
    },
    [banglaOn]
  );

  const toggleBangla = useCallback(() => {
    if (banglaOn) {
      const engine = engineRef.current;
      if (engine) {
        const flushed = engine.flush();
        if (flushed && inputRef.current) {
          const target = inputRef.current;
          const start = target.selectionStart;
          const before = target.value.slice(0, start);
          const after = target.value.slice(start);
          const newVal = before + flushed + after;
          const cursor = (before + flushed).length;
          onChange?.({ target: { value: newVal } });
          requestAnimationFrame(() => {
            target.setSelectionRange(cursor, cursor);
          });
        }
      }
    }
    setBanglaOn((v) => !v);
  }, [banglaOn, onChange]);

  const InputComponent = Component;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggleBangla}
        title={banglaOn ? 'Switch to English' : 'Switch to Bangla typing'}
        className={`absolute right-2 top-2 z-10 cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none transition-colors ${
          banglaOn
            ? 'bg-emerald-500 text-white shadow-sm'
            : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
        }`}
        style={{ lineHeight: '16px' }}
      >
        {banglaOn ? 'বাং' : 'EN'}
      </button>
      <InputComponent
        ref={inputRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        placeholder={placeholder}
        className={className}
        disabled={disabled}
        rows={rows}
        {...props}
        style={
          banglaOn
            ? { ...(props.style || {}), fontFamily: "'Noto Sans Bengali', 'Siyam Rupali', Arial, sans-serif" }
            : props.style
        }
      />
      {banglaOn && (
        <div className="pointer-events-none absolute bottom-1 left-2 text-[9px] text-emerald-400">
          বাংলা
        </div>
      )}
    </div>
  );
});

export default BanglaField;
