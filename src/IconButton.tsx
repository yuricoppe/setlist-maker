import { Button, Tooltip, TooltipTrigger, type ButtonProps } from 'react-aria-components';

type Props = Omit<ButtonProps, 'aria-label'> & { name: string; className: string };

/** A button that shows only a sign: its name is read out, and shows on hover and on focus. */
export function IconButton({ name, ...button }: Props) {
  return (
    <TooltipTrigger delay={300}>
      <Button {...button} aria-label={name} />
      <Tooltip className="tooltip">{name}</Tooltip>
    </TooltipTrigger>
  );
}
