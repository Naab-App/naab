export declare const updateCurrentUser: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    image?: string | null | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"users">;
    _creationTime: number;
    name: string | undefined;
    image: string | undefined;
    email: string | undefined;
    emailVerificationTime: number | undefined;
    phone: string | undefined;
    phoneVerificationTime: number | undefined;
    isAnonymous: boolean | undefined;
    firstName: string | undefined;
    lastName: string | undefined;
}>>;
export declare const updateClinicProfile: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    logo?: string | null | undefined;
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    id: import("convex/values").GenericId<"clinics">;
    name: string;
    slug: string;
    logo: string | null;
    role: string | null;
}>>;
