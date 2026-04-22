function isHookCall(node) {
  if (node.type !== 'CallExpression') return false;

  const callee = node.callee;
  if (callee.type === 'Identifier') {
    return /^use[A-Z]/.test(callee.name);
  }
  if (
    callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier'
  ) {
    return /^use[A-Z]/.test(callee.property.name);
  }
  return false;
}

function getHookName(node) {
  const callee = node.callee;
  if (callee.type === 'Identifier') return callee.name;
  if (
    callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier'
  ) {
    return callee.property.name;
  }
  return 'unknown';
}

const ALLOWED_HOOKS = new Set([
  // React built-ins that return tuples/objects meant to be destructured
  'useState',
  'useReducer',
  'useTransition',
  'useActionState',
  'useMemo',
  // TanStack Query
  'useSuspenseQuery',
  'useQuery',
  'useInfiniteQuery',
  'useSuspenseInfiniteQuery',
  'useMutation',
  // react-hook-form
  'useForm',
  'useFieldArray',
  'useFormContext',
  'useFormState',
  'useFormField',
  // react-i18next
  'useTranslation',
  // TanStack Router
  'useSearch',
  'useParams',
  // Convex / auth
  'useConvexAuth',
  'useAuthActions',
  'useAuth',
  'useGetSession',
  'useSession',
  // Third-party libraries where destructuring is idiomatic
  'useTheme',
  'useSonner',
  'useDraggable',
  'useDroppable',
  // Project common utility hooks that expose multiple helpers
  'useBreakpoint',
  'usePermissions',
  'useDialog',
  'useStepsDialog',
  'useDynamicPopover',
  'useDynamicPopoverTrigger',
  'useUnsavedChanges',
  'useUploadConfig',
  'useTouchScreen',
  'useMouseImmediatePress',
  'useDragToCreate',
  'useColumnOverflow',
  'useHorizontalColumnOverflow',
  'useCalendarContext',
  'useTextFieldState',
  'useTagComboboxListHighlight',
  'useDataTableCoreLogic',
  'useChart',
  'useMenuItemHighlight',
  'useContextMenuItemHighlight',
  'useComboboxItemHighlight',
  'useSelectItemHighlight'
]);

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow destructuring hook return values — assign to a single variable instead'
    },
    schema: []
  },
  create(context) {
    return {
      VariableDeclarator(node) {
        if (!node.init || !isHookCall(node.init)) return;
        if (node.id.type !== 'ObjectPattern') return;

        const hookName = getHookName(node.init);
        if (ALLOWED_HOOKS.has(hookName)) return;
        // Project convention: useGet*/useFetch*/useConvex* hooks wrap
        // TanStack Query results and are meant to be destructured.
        if (
          /^useGet[A-Z]/.test(hookName) ||
          /^useFetch[A-Z]/.test(hookName) ||
          /^useConvex[A-Z]/.test(hookName) ||
          /^useSubscription[A-Z]/.test(hookName) ||
          hookName.endsWith('Query')
        ) {
          return;
        }

        context.report({
          node: node.id,
          message: `Do not destructure the return value of "${hookName}". Assign it to a single variable: "const ${hookName.replace(/^use/, '').replace(/^./, (c) => c.toLowerCase())} = ${hookName}(...)".`
        });
      }
    };
  }
};
