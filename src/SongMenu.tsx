import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { IconButton } from './IconButton';

type Props = {
  song: string;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onStep: (by: -1 | 1) => void;
  onAskPosition: () => void;
  onDelete: () => void;
};

export function SongMenu({ song, isFirst, isLast, onEdit, onStep, onAskPosition, onDelete }: Props) {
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
          <MenuItem isDisabled={isFirst} onAction={() => onStep(-1)}>
            Subir
          </MenuItem>
          <MenuItem isDisabled={isLast} onAction={() => onStep(1)}>
            Descer
          </MenuItem>
          <MenuItem isDisabled={isFirst && isLast} onAction={onAskPosition}>
            Mover para a posição…
          </MenuItem>
          <MenuItem className="danger" onAction={onDelete}>
            Apagar
          </MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
