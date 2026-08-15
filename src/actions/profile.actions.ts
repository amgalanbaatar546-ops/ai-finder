"use server";

import { revalidatePath } from "next/cache";

import { routes } from "@/constants/routes";
import { defineAction } from "@/lib/action";
import { RateLimitPolicy } from "@/lib/rate-limit";
import { userRepository } from "@/repositories/user.repository";
import { updatePreferencesSchema, updateProfileSchema } from "@/validators/profile.schema";

/**
 * Profile actions.
 *
 * The user id comes from `ctx.user`, never from the input. Accepting an id from
 * the client would let anyone edit anyone's profile by changing one field in
 * the request — the schemas above deliberately have no `userId` to supply.
 */
export const updateProfile = defineAction({
  name: "profile.update",
  input: updateProfileSchema,
  auth: "user",
  rateLimit: RateLimitPolicy.MUTATION,
  handler: async ({ input, ctx }) => {
    // Empty → null at the write, so "no name" is one state in the database
    // rather than two the UI has to test for separately.
    const user = await userRepository.updateProfile(ctx.user.id, {
      name: input.name || null,
      phone: input.phone || null,
      locale: input.locale,
    });

    // The header renders the name, and the dashboard shell is server-rendered,
    // so without this the change is invisible until the next full navigation.
    revalidatePath(routes.dashboard);
    revalidatePath(routes.profile);

    return { name: user.name, phone: user.phone, locale: user.locale };
  },
});

export const updatePreferences = defineAction({
  name: "profile.update_preferences",
  input: updatePreferencesSchema,
  auth: "user",
  rateLimit: RateLimitPolicy.MUTATION,
  handler: async ({ input, ctx }) => {
    const preferences = await userRepository.updatePreferences(ctx.user.id, {
      notifyByEmail: input.notifyByEmail,
      notifyInApp: input.notifyInApp,
      marketingOptIn: input.marketingOptIn,
    });

    revalidatePath(routes.profile);

    return preferences;
  },
});
