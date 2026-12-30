import { useEffect, useId, useRef, useState } from 'react';
import { Button, Dialog, DialogTrigger, Popover, Tooltip, TooltipTrigger } from 'react-aria-components';
import { parseWholeNumber } from './rules';

type FieldProps = {
  label: string;
  unit: string;
  value: number | undefined;
  min: number;
  optional?: boolean;
  error: string;
  onChange: (value: number | undefined) => void;
  onError: (message: string) => void;
};

type Props = FieldProps & {
  /** What the button shows. */
  text: string;
  /** The button's name, when the text alone does not say what it changes. */
  name?: string;
};

const STEP = 5;

/** A value that shows as text and opens a number field. */
export function NumberSetting({ text, name, ...field }: Props) {
  return (
    <DialogTrigger>
      <Button className="value" aria-label={name}>
        {text}
      </Button>
      <Popover className="popover" placement="bottom start">
        <Dialog className="setting" aria-label={field.label}>
          {({ close }) => <NumberField {...field} onDone={close} />}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

/** Typed text counts when the popover closes, by Enter or a tap outside. Escape puts back the value it opened with. */
function NumberField({ label, unit, value, min, optional, error, onChange, onError, onDone }: FieldProps & { onDone: () => void }) {
  const [typed, setTyped] = useState(value === undefined ? '' : String(value));
  const id = useId();
  const accepts = (text: string) => {
    const number = parseWholeNumber(text, min);
    return number !== null && (number !== undefined || optional === true);
  };
  const isValid = accepts(typed);

  const initial = useRef(value);
  const isCancelled = useRef(false);
  const finish = useRef(() => {});
  useEffect(() => {
    finish.current = () => {
      const number = parseWholeNumber(typed, min) ?? undefined;
      if (!isCancelled.current && isValid && number !== value) onChange(number);
    };
  });
  useEffect(() => () => finish.current(), []);

  const step = (by: number) => {
    const next = String(Math.max(min, (parseWholeNumber(typed, min) ?? value ?? 0) + by));
    if (!accepts(next)) return;
    isCancelled.current = false;
    setTyped(next);
    onChange(Number(next));
  };

  const undoOnEscape = (event: { key: string }) => {
    if (event.key !== 'Escape') return;
    isCancelled.current = true;
    onChange(initial.current);
    setTyped(initial.current === undefined ? '' : String(initial.current));
  };

  return (
    <form
      noValidate
      // On the way down: a React Aria button keeps the Escape to itself when it has a handler of its own.
      onKeyDownCapture={undoOnEscape}
      onSubmit={(event) => {
        event.preventDefault();
        if (isValid) onDone();
        else onError(error);
      }}
    >
      <label htmlFor={id}>
        {label} <small>({unit})</small>
      </label>
      <div className="stepper">
        <Step name={`Menos ${STEP} ${unit}`} sign="−" onPress={() => step(-STEP)} />
        <input
          id={id}
          // The person opened this popover to type here.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          value={typed}
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={!isValid}
          aria-describedby={`${id}-message`}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            isCancelled.current = false;
            setTyped(event.target.value);
            if (isValid && !accepts(event.target.value)) onError(error);
          }}
        />
        <Step name={`Mais ${STEP} ${unit}`} sign="+" onPress={() => step(STEP)} />
      </div>
      <p id={`${id}-message`} className="message error">
        {!isValid && error}
      </p>
    </form>
  );
}

function Step({ name, sign, onPress }: { name: string; sign: string; onPress: () => void }) {
  return (
    <TooltipTrigger delay={300}>
      <Button className="button" aria-label={name} onPress={onPress}>
        {sign}
      </Button>
      <Tooltip className="tooltip">{name}</Tooltip>
    </TooltipTrigger>
  );
}
