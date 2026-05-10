export const normalizeColor = (color: string) => color.toLowerCase();

export const isSameColor = (first: string, second: string) =>
  normalizeColor(first) === normalizeColor(second);

type StarClickAction =
  | {
      type: 'toggle-current-color';
      nextActiveAnchorKey: string | null;
      nextEditingStarredColor: string | null;
    }
  | {
      type: 'update-edited-starred-color';
      previousColor: string;
      nextColor: string;
    };

export function getStarClickAction(params: {
  editingStarredColor: string | null;
  isCurrentColorStarred: boolean;
  localColor: string;
}): StarClickAction {
  if (
    params.editingStarredColor &&
    !isSameColor(params.editingStarredColor, params.localColor)
  ) {
    return {
      type: 'update-edited-starred-color',
      previousColor: params.editingStarredColor,
      nextColor: params.localColor
    };
  }

  return {
    type: 'toggle-current-color',
    nextActiveAnchorKey: params.isCurrentColorStarred
      ? null
      : `starred-${params.localColor}`,
    nextEditingStarredColor: params.isCurrentColorStarred
      ? null
      : params.localColor
  };
}
