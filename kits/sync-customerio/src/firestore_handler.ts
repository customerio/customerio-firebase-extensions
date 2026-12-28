import { onDocumentWritten, type DocumentSnapshot } from "firebase-functions/v2/firestore";
import { expr } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { Context } from "./context";
import { buildUserRecord } from "./utils";
import { UserRecord } from "./types";
import { API_KEY, LOCATION, UNCONFIGURED_COLLECTION, USERS_COLLECTION } from "./params";

function readUserRecord(version: "before" | "after", documentId: string, snapshot: DocumentSnapshot): UserRecord | null {
  if ( !snapshot.exists ) {
    return null;
  }
  const result = buildUserRecord(documentId, snapshot);
  if ( result.error ) {
    logger.error(`error building ${version} user record`, {
      data: snapshot.data(),
      error: result.error,
    });
  }
  return result.value;
}

export const firestoreOnWrite = onDocumentWritten({
  // Deploying a Firestore trigger fails in projects that have no Firestore database.
  omit: USERS_COLLECTION.equals(UNCONFIGURED_COLLECTION),
  document: expr`${USERS_COLLECTION}/{id}`,
  region: LOCATION,
  secrets: [API_KEY],
}, async (event): Promise<void> => {
  const change = event.data;
  if ( !change ) {
    return;
  }

  const ctx = Context.get();
  const documentId: string = event.params.id;
  logger.info("starting sync", {document_id: documentId});

  // An invalid previous version only loses the removed-attribute diff; it must not block
  // a write that fixes the document.
  const prev = readUserRecord("before", documentId, change.before);

  if ( !change.after.exists ) {
    if ( !prev ) {
      logger.error("skipping profile delete: no valid identifier on the deleted document", {document_id: documentId});
      return;
    }
    try {
      await ctx.client.destroy(prev.identifier.value);
      logger.info("deleted profile", {profile: prev});
    } catch (err) {
      logger.error("error deleting profile", Context.describeError(err));
    }
    return;
  }

  const next = readUserRecord("after", documentId, change.after);
  if ( !next ) {
    return;
  }

  logger.info("checking for changes", {
    before: prev,
    after: next,
    is_new: !change.before.exists,
  });

  // Attributes removed from the document are cleared in Customer.io by sending them as "".
  // Customer.io rejects the whole request if that blanks the identifier it's addressed by.
  if ( prev ) {
    Object.keys(prev.attributes).forEach((key) => {
      if ( key !== next.identifier.type && !next.attributes.hasOwnProperty(key) ) {
        next.attributes[key] = "";
      }
    });
  }

  if ( !change.before.exists && !next.attributes.hasOwnProperty("created_at") ) {
    next.attributes["created_at"] = Math.trunc(Date.now() / 1000);
  }

  try {
    await ctx.client.identify(next.identifier.value, next.attributes);
    logger.info("synced profile", {profile: next});
  } catch (err) {
    logger.error("error syncing profile", Context.describeError(err));
  }
});
