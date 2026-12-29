import { expect } from "chai";
import { buildUserRecord } from "./utils";
import { fakeSnapshot } from "./testing";

describe("Utils Tests", () => {
    it("should default to doc id as identifier", () => {
        const attrs = { "one": "two", "three": "four" };
        const result = buildUserRecord("fake", fakeSnapshot({ attributes: attrs }));

        expect(result.value?.identifier).to.deep.equal({ type: "id", value: "fake" });
        expect(result.value?.attributes).to.deep.equal(attrs);
    });

    it("should use id if given", () => {
        const attrs = { "one": "two", "three": "four" };
        const result = buildUserRecord("fake", fakeSnapshot({ identifiers: { id: "the-id" }, attributes: { ...attrs } }));

        expect(result.value?.identifier).to.deep.equal({ type: "id", value: "the-id" });
        expect(result.value?.attributes).to.deep.equal(attrs);
    });

    it("should use email if given and default attribute id to the doc id", () => {
        const email = "someone@customer.io";
        const result = buildUserRecord("fake", fakeSnapshot({ identifiers: { email }, attributes: { "one": "two" } }));

        expect(result.value?.identifier).to.deep.equal({ type: "email", value: email });
        expect(result.value?.attributes).to.deep.equal({ "one": "two", "id": "fake" });
    });

    it("should preserve attrs id if present", () => {
        const attrs = { "one": "two", "three": 4, "id": "an-attr-id" };
        const result = buildUserRecord("fake", fakeSnapshot({ identifiers: { email: "someone@customer.io" }, attributes: { ...attrs } }));

        expect(result.value?.attributes).to.deep.equal(attrs);
    });
});
