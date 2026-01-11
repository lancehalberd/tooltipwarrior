
function computedIsFunction<S, T, U>(computed: Computed<S, T, U>): computed is (state: S, object: U) => T {
    return (typeof computed === 'function');
}

export function computeValue<S, T, U>(state: S, object: U, computed: Computed<S, T, U>|undefined, defaultValue: T): T {
    if (computedIsFunction(computed)) {
        return computed(state, object);
    }
    return computed ?? defaultValue;
}
