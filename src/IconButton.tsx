import type { ReactNode } from 'react';
import { Button, Tooltip, TooltipTrigger } from 'react-aria-components';

type Props = { name: string; className: string; onPress?: () => void; children: ReactNode };

/** A button that shows only a sign: its name is read out, and shows on hover and on focus. */
export function IconButton({ name, className, onPress, children }: Props) {
  return (
    <TooltipTrigger delay={300}>
      <Button className={className} aria-label={name} onPress={onPress}>
        {children}
      </Button>
      <Tooltip className="tooltip">{name}</Tooltip>
    </TooltipTrigger>
  );
}
