import { expect } from "chai";
import { USERS_COLLECTION } from "./params";

describe("Params Tests", () => {
    const pattern = new RegExp((USERS_COLLECTION.options.input as { text: { validationRegex: string } }).text.validationRegex);

    it("should accept collection paths", () => {
        for (const path of ["users", "_unconfigured_", "teams/acme/users"]) {
            expect(pattern.test(path), path).to.equal(true);
        }
    });

    it("should reject document paths and stray slashes", () => {
        for (const path of ["/users", "users/", "users//x", "teams/acme", ""]) {
            expect(pattern.test(path), path).to.equal(false);
        }
    });
});
