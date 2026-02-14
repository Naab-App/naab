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
  'useState',
  'useReducer',
  'useTransition',
  'useActionState',
  'useSuspenseQuery',
  'useQuery',
  'useInfiniteQuery',
  'useSuspenseInfiniteQuery',
  'useMutation',
  'useForm',
  'useFieldArray'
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

        context.report({
          node: node.id,
          message: `Do not destructure the return value of "${hookName}". Assign it to a single variable: "const ${hookName.replace(/^use/, '').replace(/^./, (c) => c.toLowerCase())} = ${hookName}(...)".`
        });
      }
    };
  }
};
