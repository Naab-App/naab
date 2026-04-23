const PERMISSION_FUNCTIONS = new Set([
  'hasPermission',
  'hasAnyPermission',
  'hasAllPermissions'
]);

function isPermissionCall(node) {
  if (node.callee.type === 'Identifier') {
    return PERMISSION_FUNCTIONS.has(node.callee.name);
  }
  if (
    node.callee.type === 'MemberExpression' &&
    node.callee.property.type === 'Identifier'
  ) {
    return PERMISSION_FUNCTIONS.has(node.callee.property.name);
  }
  return false;
}

function checkArgument(context, arg) {
  if (arg.type === 'Literal' && typeof arg.value === 'string') {
    context.report({
      node: arg,
      message: `Use PERMISSIONS constant instead of hardcoded string "${arg.value}". Import PERMISSIONS from "@/constants/core/permissions".`
    });
  }
  if (arg.type === 'TemplateLiteral') {
    context.report({
      node: arg,
      message:
        'Use PERMISSIONS constant instead of template literal. Import PERMISSIONS from "@/constants/core/permissions".'
    });
  }
  if (arg.type === 'ArrayExpression') {
    for (const element of arg.elements) {
      if (element) checkArgument(context, element);
    }
  }
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow hardcoded permission strings in hasPermission/hasAnyPermission calls'
    },
    schema: []
  },
  create(context) {
    return {
      CallExpression(node) {
        if (!isPermissionCall(node)) return;
        for (const arg of node.arguments) {
          checkArgument(context, arg);
        }
      }
    };
  }
};
