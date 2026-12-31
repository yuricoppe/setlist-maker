import type { ReactNode } from 'react';
import { Menu, MenuTrigger, Popover } from 'react-aria-components';
import { IconButton } from './IconButton';

/** What can be done with a song or a setlist, besides what its band does. */
export function MoreMenu({ name, children }: { name: string; children: ReactNode }) {
  return (
    <MenuTrigger>
      <IconButton className="more" name={`Mais ações para ${name}`}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="4" cy="10" r="1.8" />
          <circle cx="10" cy="10" r="1.8" />
          <circle cx="16" cy="10" r="1.8" />
        </svg>
      </IconButton>
      <Popover className="popover" placement="bottom end">
        <Menu className="menu">{children}</Menu>
      </Popover>
    </MenuTrigger>
  );
}
