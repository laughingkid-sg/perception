import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

interface Option<T extends string> {
  label: string;
  value: T;
}

export function Select<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: Option<T>[];
  value: T;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    setActive(selected);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const choose = (index: number) => {
    onChange(options[index].value);
    close();
  };

  return (
    <div
      className="select"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <span className="field-label" id={`${id}-label`}>{label}</span>
      <button
        aria-controls={open ? `${id}-list` : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-labelledby={`${id}-label ${id}-value`}
        className="field"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          show();
        }}
        ref={trigger}
        type="button"
      >
        <span id={`${id}-value`}>{options[selected].label}</span>
        <ChevronDown aria-hidden="true" size={16} />
      </button>
      {open && (
        <div
          aria-activedescendant={`${id}-${active}`}
          aria-labelledby={`${id}-label`}
          className="options"
          id={`${id}-list`}
          onKeyDown={(event) => {
            const actions: Record<string, () => void> = {
              ArrowDown: () => setActive(Math.min(options.length - 1, active + 1)),
              ArrowUp: () => setActive(Math.max(0, active - 1)),
              Home: () => setActive(0),
              End: () => setActive(options.length - 1),
              Enter: () => choose(active),
              ' ': () => choose(active),
              Escape: close,
            };
            if (!actions[event.key]) return;
            event.preventDefault();
            actions[event.key]();
          }}
          ref={list}
          role="listbox"
          tabIndex={-1}
        >
          {options.map((option, index) => (
            <div
              aria-selected={index === selected}
              className={index === active ? 'option active' : 'option'}
              id={`${id}-${index}`}
              key={option.value}
              onClick={() => choose(index)}
              onPointerMove={() => setActive(index)}
              role="option"
            >
              {option.label}
              {index === selected && <Check aria-hidden="true" size={15} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
