import { RegionUS, RegionEU } from "customerio-node";
import { Config } from "./types";
import { API_KEY, REGION, SITE_ID, USERS_COLLECTION } from "./params";

// Must only be called at runtime: secret params can't be read during deploy.
export function loadConfig(): Config {
  return {
    site_id: SITE_ID.value(),
    // defineSecret has no input validation, so a pasted key can carry a trailing newline.
    api_key: API_KEY.value().trim(),
    region: REGION.value() == "eu" ? RegionEU : RegionUS,
    collection: USERS_COLLECTION.value(),
  };
};
