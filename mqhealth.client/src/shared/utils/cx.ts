type ClassValue = string | false | null | undefined;

/**
 * Builds a `cx` function bound to a component's CSS modules.
 *
 * Each class token resolves to its scoped name in every given module that
 * defines it, plus the plain token. The plain token keeps global classes
 * (App.css / index.css, e.g. `primary-button`) working, and lets a class be
 * handed to a child component, whose own `cx` passes unknown tokens through.
 *
 *   const cx = moduleClasses(styles);
 *   <div className={cx("card", isActive && "active")} />
 */
export function moduleClasses(
    ...modules: ReadonlyArray<Readonly<Record<string, string>>>
) {
    const cache = new Map<string, string>();

    function resolve(token: string): string {
        let resolved = cache.get(token);

        if (resolved === undefined) {
            const scoped = modules
                .map((module) => module[token])
                .filter((name): name is string => Boolean(name));

            resolved = scoped.length > 0
                ? `${scoped.join(" ")} ${token}`
                : token;

            cache.set(token, resolved);
        }

        return resolved;
    }

    return function cx(...inputs: ClassValue[]): string {
        let result = "";

        for (const input of inputs) {
            if (!input) {
                continue;
            }

            for (const token of input.split(/\s+/)) {
                if (token) {
                    result += result ? ` ${resolve(token)}` : resolve(token);
                }
            }
        }

        return result;
    };
}
