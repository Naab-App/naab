export declare const submit: import("convex/server").RegisteredMutation<"public", {
    firstName?: string | undefined;
    lastName?: string | undefined;
    email: string;
}, Promise<{
    success: true;
    data: {
        received: true;
    };
    timestamp: string;
}>>;
