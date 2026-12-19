import test from "node:test";
import assert from "node:assert/strict";
import { siteSettingsSchema } from "../src/validations/siteSettings.validation.js";

test("site settings accept visual customization and homepage video", () => {
    const result = siteSettingsSchema.validate({
        homeVideoUrl: "https://example.com/home.mp4",
        design: { palette: "teal", typography: "classic", corners: "rounded",
            heroLayout: "centered", sectionOrder: "catalog-first", petals: false,
            showIntroduction: true, showCatalog: true, showClosing: false },
    });
    assert.equal(result.error, undefined);
    assert.equal(result.value.design.petals, false);
});

test("site copy and video can be updated independently", () => {
    const pageCopy = { homeIntro: "Welcome", browseHeading: "Browse",
        loginHeading: "Sign in", registerHeading: "Register", profileLabel: "Library",
        introHeading: "Introduction", catalogHeading: "Catalog", closingHeading: "Explore" };
    assert.equal(siteSettingsSchema.validate({ pageCopy }).error, undefined);
    assert.equal(siteSettingsSchema.validate({ homeVideoUrl: "" }).error, undefined);
});
