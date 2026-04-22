import hookVariableNaming from './hook-variable-naming.js';
import noDestructuredHookReturn from './no-destructured-hook-return.js';
import noDestructuredProps from './no-destructured-props.js';
import noHardcodedPermissions from './no-hardcoded-permissions.js';
import noLtrTailwind from './no-ltr-tailwind.js';
import noPlaceholderComments from './no-placeholder-comments.js';

export default {
  rules: {
    'no-placeholder-comments': noPlaceholderComments,
    'no-destructured-props': noDestructuredProps,
    'no-destructured-hook-return': noDestructuredHookReturn,
    'hook-variable-naming': hookVariableNaming,
    'no-ltr-tailwind': noLtrTailwind,
    'no-hardcoded-permissions': noHardcodedPermissions
  }
};
