import { onUserCreated, onUserDeleted } from "firebase-functions/v2/identity";
import { logger } from "firebase-functions";
import { Context } from "./context";
import { API_KEY, LOCATION } from "./params";

const options = { region: LOCATION, secrets: [API_KEY] };

// 2nd gen events can omit lastSignInTime for users who haven't signed in; NaN would be sent as null.
function unixSeconds(time?: string): number | undefined {
  const ms = Date.parse(time ?? "");
  return Number.isNaN(ms) ? undefined : Math.trunc(ms / 1000);
}

export const authOnCreate = onUserCreated(options, async (event) => {
  const user = event.data;
  const ctx = Context.get();
  logger.info("starting sync", {uid: user.uid});

  const attributes = {
    email: user.email,
    phone: user.phoneNumber,
    email_verified: user.emailVerified,
    display_name: user.displayName,
    photo_url: user.photoURL,
    disabled: user.disabled,
    created_at: unixSeconds(user.metadata.creationTime),
    last_sign_in: unixSeconds(user.metadata.lastSignInTime),
  };

  try {
    await ctx.client.identify(user.uid, attributes);
    logger.info("created profile", {customer_id: user.uid, attributes});
  } catch (err) {
    logger.error("error creating profile", Context.describeError(err));
  }
});

export const authOnDelete = onUserDeleted(options, async (event) => {
  const user = event.data;
  const ctx = Context.get();
  logger.info("starting sync", {uid: user.uid});

  try {
    await ctx.client.destroy(user.uid);
    logger.info("deleted profile", {customer_id: user.uid});
  } catch (err) {
    logger.error("error deleting profile", Context.describeError(err));
  }
});
