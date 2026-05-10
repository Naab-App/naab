function isPascalCase(name) {
  return /^[A-Z][a-zA-Z0-9]*$/.test(name);
}

function getFunctionName(node) {
  if (node.type === 'FunctionDeclaration' && node.id) {
    return node.id.name;
  }
  if (
    node.parent &&
    node.parent.type === 'VariableDeclarator' &&
    node.parent.id &&
    node.parent.id.type === 'Identifier'
  ) {
    return node.parent.id.name;
  }
  return null;
}

function checkFunction(context, node) {
  const name = getFunctionName(node);
  if (!name || !isPascalCase(name)) return;

  const params = node.params;
  if (params.length === 0) return;

  const firstParam = params[0];
  if (firstParam.type === 'ObjectPattern') {
    context.report({
      node: firstParam,
      message: `Component "${name}" should not destructure props in the function signature. Use "props: ${name}Props" instead.`
    });
  }
}

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow destructuring props in React component function signatures'
    },
    schema: []
  },
  create(context) {
    return {
      FunctionDeclaration(node) {
        checkFunction(context, node);
      },
      ArrowFunctionExpression(node) {
        checkFunction(context, node);
      },
      FunctionExpression(node) {
        checkFunction(context, node);
      }
    };
  }
};
