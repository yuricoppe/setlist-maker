import { useId, useState } from 'react';
import { Button, Dialog, DialogTrigger, Popover, Tooltip, TooltipTrigger } from 'react-aria-components';

type Props = {
  label: string;
  unit: string;
  /** What the button shows. */
  text: string;
  /** The button's name, when the text alone does not say what it changes. */
  name?: string;
  value: number | undefined;
  min: number;
  optional?: boolean;
  error: string;
  onChange: (value: number | undefined) => void;
};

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

const STEP = 5;
const MAX = 999;

function NumberField({ label, unit, value, min, optional, error, onChange, onDone }: Omit<Props, 'text' | 'name'> & { onDone: () => void }) {
  const [typed, setTyped] = useState(value === undefined ? '' : String(value));
  const id = useId();
  const number = /^[0-9]{1,3}$/.test(typed.trim()) ? Number(typed) : undefined;
  const isValid = typed.trim() === '' ? optional === true : number !== undefined && number >= min;

  const type = (next: string) => {
    setTyped(next);
    const digits = next.trim();
    if (digits === '' && optional) onChange(undefined);
    else if (/^[0-9]{1,3}$/.test(digits) && Number(digits) >= min) onChange(Number(digits));
  };
  const step = (by: number) => type(String(Math.min(MAX, Math.max(min, (number ?? value ?? 0) + by))));

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (isValid) onDone();
      }}
    >
      <label htmlFor={id}>
        {label} <small>({unit})</small>
      </label>
      <div className="stepper">
        <Step name="Menos" sign="−" onPress={() => step(-STEP)} />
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
          onChange={(event) => type(event.target.value)}
        />
        <Step name="Mais" sign="+" onPress={() => step(STEP)} />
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
