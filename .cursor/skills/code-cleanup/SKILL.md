---
name: code-cleanup
description: Automatically clean up code after changes by removing TODO/FIXME/placeholder comments and enforcing global.mdc rules. Runs after every code modification to ensure consistency.
---

# Code Cleanup

This skill runs automatically after code changes to ensure clean, consistent code that follows project standards.

## When to Apply

Apply this cleanup process **after every code modification** including:
- Creating new files
- Editing existing files
- Refactoring code
- Adding new features

## Cleanup Checklist

After making code changes, verify and fix:

### 1. Remove Placeholder Comments

Remove these types of comments:
- `// TODO` and `// TODO:` comments
- `// FIXME` and `// FIXME:` comments
- `// ...` or `// ... more code` placeholders
- `// Implementation here` type placeholders
- `/* TODO */` block variants

**Keep** these comments:
- JSDoc documentation (`/** */`)
- License headers
- ESLint directives (`// eslint-disable-next-line`)
- TypeScript directives (`// @ts-ignore`, `// @ts-expect-error`)

### 2. Props Handling (STRICT)

```tsx
// ✅ Correct - no destructuring in signature
function Component(props: ComponentProps) {
  return <div>{props.name}</div>;
}

// ❌ Wrong - destructured in signature
function Component({ name }: ComponentProps) {
  return <div>{name}</div>;
}
```

### 3. Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Files | kebab-case | `sign-in-form.tsx` |
| Components | PascalCase | `SignInForm` |
| Hooks | camelCase with `use` prefix | `useSignIn` |
| Hook variable | hook name without `use` | `const signIn = useSignIn()` |

### 4. Exports

- Named exports ONLY - no default exports
- Use `export function` or `export const`

```ts
// ✅ Correct
export function SignIn(props: SignInProps) {}

// ❌ Wrong
export default function SignIn() {}
```

### 5. JSX Rules

- No blank lines between sibling JSX elements
- No inline comments in JSX

```tsx
// ✅ Correct
<div>
  <Header />
  <Main />
  <Footer />
</div>

// ❌ Wrong
<div>
  <Header />

  {/* Main section */}
  <Main />

  <Footer />
</div>
```

### 6. Import Organization

Imports should be grouped:
1. External packages first
2. Internal modules second
3. Type imports use `import type`

### 7. Styling Rules

- Use `gap` instead of margins for flex/grid spacing
- Use `start`/`end` instead of `left`/`right` (RTL support)
- Avoid arbitrary values like `w-[123px]`

### 8. Hook Pattern

- Component logic belongs in separate hook file
- Hook returns entire object, not destructured values

```tsx
// ✅ Correct
const signIn = useSignIn();
return <SignInForm signIn={signIn} />;

// ❌ Wrong  
const { handleSubmit, isLoading } = useSignIn();
return <SignInForm onSubmit={handleSubmit} loading={isLoading} />;
```

### 9. TypeScript

- Never use `any` - use `unknown` if truly unknown
- Use `interface` for object shapes
- Use `type` for unions/primitives

## Quick Verification

After cleanup, confirm:
- [ ] No TODO/FIXME comments remain
- [ ] No placeholder comments (`// ...`)
- [ ] Props not destructured in function signatures
- [ ] Named exports only (no `export default`)
- [ ] No blank lines between JSX siblings
- [ ] Hooks return full objects, not destructured
- [ ] No `any` types
- [ ] Uses `start`/`end` not `left`/`right`
