import {
  HashIcon,
  ListBulletsIcon,
  TextAaIcon,
  ToggleLeftIcon
} from '@phosphor-icons/react';

export function getFieldTypeIcon(type: string): React.ElementType {
  switch (type) {
    case 'string':
      return TextAaIcon;
    case 'number':
      return HashIcon;
    case 'boolean':
      return ToggleLeftIcon;
    case 'enum':
      return ListBulletsIcon;
    default:
      return TextAaIcon;
  }
}
