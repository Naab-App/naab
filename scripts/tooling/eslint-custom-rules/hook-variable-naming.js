function isHookCall(node) {
  if (node.type !== 'CallExpression') return false;
  const callee = node.callee;
  if (callee.type === 'Identifier') return /^use[A-Z]/.test(callee.name);
  return false;
}

function getExpectedName(hookName) {
  const withoutUse = hookName.slice(3);
  return withoutUse.charAt(0).toLowerCase() + withoutUse.slice(1);
}

const SKIP_HOOKS = new Set([
  'useState',
  'useReducer',
  'useRef',
  'useCallback',
  'useMemo',
  'useEffect',
  'useLayoutEffect',
  'useContext',
  'useId',
  'useTransition',
  'useActionState',
  'useDeferredValue',
  'useImperativeHandle',
  'useDebugValue',
  'useSyncExternalStore',
  'useInsertionEffect',
  'useSuspenseQuery',
  'useQuery',
  'useInfiniteQuery',
  'useSuspenseInfiniteQuery',
  'useMutation',
  'useForm',
  'useFieldArray',
  'useFormContext',
  'useWatch',
  'useController',
  'useNavigate',
  'useRouter',
  'useParams',
  'useSearch',
  'useMatch',
  'useLocation',
  'useRouterState',
  'useMatchRoute',
  'useBlocker',
  'useReducedMotion',
  'useCalendarContext',
  'useDirection',
  'useComboboxHighlight',
  'useContextMenuHighlight',
  'useDynamicPopover',
  'useMenuHighlight',
  'usePopoverMode',
  'useSelectHighlight',
  'useMobileSelect',
  'useAnimation',
  'useTheme',
  'useSession',
  'useSendSmsDialog',
  'usePatientDialog',
  'useTogglePatientStatusDialog',
  'useMobileSidebarDialog',
  'useReservationsCalendar',
  'useSchedulePage',
  'useTodayVisitsSection',
  'useCurrencyConversionSettings'
]);

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Enforce hook variable naming: "const signIn = useSignIn()" — variable = hook name minus "use"'
    },
    schema: []
  },
  create(context) {
    return {
      VariableDeclarator(node) {
        if (!node.init || !isHookCall(node.init)) return;
        if (node.id.type !== 'Identifier') return;

        const hookName = node.init.callee.name;
        if (SKIP_HOOKS.has(hookName)) return;
        if (node.init.arguments.length > 0) return; // selector/param pattern (e.g. zustand)
        if (hookName.endsWith('Store')) return; // stores with selectors return selected values

        const expected = getExpectedName(hookName);
        const actual = node.id.name;

        if (actual !== expected) {
          context.report({
            node: node.id,
            message: `Hook variable should be named "${expected}" (from ${hookName}), but found "${actual}".`
          });
        }
      }
    };
  }
};
