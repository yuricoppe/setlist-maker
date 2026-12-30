import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { IconButton } from './IconButton';

type Props = { song: string; onEdit: () => void; onDelete: () => void };

export function SongMenu({ song, onEdit, onDelete }: Props) {
  return (
    <MenuTrigger>
      <IconButton className="more" name={`Mais ações para ${song}`}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="4" cy="10" r="1.8" />
          <circle cx="10" cy="10" r="1.8" />
          <circle cx="16" cy="10" r="1.8" />
        </svg>
      </IconButton>
      <Popover className="popover" placement="bottom end">
        <Menu className="menu">
          <MenuItem onAction={onEdit}>Editar</MenuItem>
          <MenuItem className="danger" onAction={onDelete}>
            Apagar
          </MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
