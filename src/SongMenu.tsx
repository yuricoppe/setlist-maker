import { MenuItem } from 'react-aria-components';
import { MoreMenu } from './MoreMenu';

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
    <MoreMenu name={song}>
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
    </MoreMenu>
  );
}
