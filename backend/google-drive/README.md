# Google Drive contribution backend

Status (November 24, 2026): authorized and published with Anyone page access, executing as jimmy.jim.hi@gmail.com. Uploads are enabled but require private invite tokens; no active invites remain after the test. The collection stays private. The live storage smoke test passed; its temporary token was revoked. Version 2 was deployed on November 24, 2026 with a direct POST endpoint for extension 0.10.0.

This is a small Apps Script contribution portal for synthetic or verified de-identified examples. It is NOT a HIPAA-approved PHI backend. A contributor checkbox is not de-identification or patient authorization. Do not upload real reports when unsure about remaining identifiers. From version 0.14.1, automatic sharing of isolated numeric crops is checked by default and preserves existing opt-outs. A first-use source confirmation and browser permission are still required before sharing. The full screenshot stays local. Automatic OCR samples carry machine readings, which require verification before use as reference values.

## Deploy in your account

1. Sign into **jimmy.jim.hi@gmail.com** at https://script.google.com/ and create a new standalone project named Barrett recognition contributions.
2. Replace Code.gs with this directory's Code.gs. Add an HTML file named Index and paste Index.html.
3. Under Project Settings, enable the appsscript.json manifest and replace its contents with this directory's appsscript.json. The script requests Drive access to create and manage its private collection and userinfo.email to verify ownership. Apps Script DriveApp uses a broad Drive scope; only authorize this reviewed code in your own project.
4. Run initializeOwner from the editor. Authorize as the intended account. The script creates a private folder and prints its link to the owner execution log. The setup is deliberately non-repeatable so it cannot silently replace the folder.
5. In Project Settings > Script Properties, add INVITE_LABEL with a non-patient alias such as tester-01. Run issueOwnerInvite. Copy the generated token from your private execution log and give it privately to that contributor. Each token expires in 90 days; never put tokens in GitHub, a shared extension build, or a URL. A token permits uploads only, not access to your Drive.
6. Deploy > New deployment > Web app. Choose Execute as **Me**, and access **Anyone**. The web page is reachable publicly, but upload requests require a valid invite. The Drive folder itself must remain private. Google account or organizational policy may restrict these deployment choices.
7. Copy the /exec deployment URL. Set Script Property ENABLED to true when ready for a synthetic test. Upload a synthetic PNG and verify measurement.png and reference.json appear in the private folder. Test invalid-token rejection too.
8. For automatic enrollment in extension 0.11.0, deploy the current Code.gs and set the script property AUTO_ENROLL to true. Anyone who can call the public endpoint can obtain an upload credential. New registrations are capped at 10 per UTC day. Set AUTO_ENROLL to false to stop new registrations. In extension 0.11.1 the contribution option is checked by default. Users can uncheck it at any time. The first automatic source confirmation or manual Contribute measurement crop click starts the connection. The backend assigns a random alias and stores reviewed crops in the same private folder. For manual enrollment, expand Recognition improvements > Contribute measurement crops, enter the private invite code before connecting. After importing an image, select Contribute measurement crop, choose and preview the measurement area, and click Send reviewed crop. Optional AL/K references help diagnose failures. Each manual send confirms that the image is synthetic or verified de-identified. For automatic uploads, the contributor makes that commitment during setup and can opt out at any time. Both paths use the same endpoint and quotas. The separate /exec portal also remains available for manual file selection. If deploying a separate owner instance, update `contributionURL` in `extension/barrett/contributions.js` and rebuild; codes are never bundled.

## Operations

- Disable all uploads by setting ENABLED to false.
- Revoke a contributor by deleting their INVITE_<hash> property. The JSON value contains their alias. Issue a replacement token through the editor.
- Maximum PNG size after browser re-encoding: 2 MiB. Portal inputs are limited to 10 MB and 16 million pixels; the extension contribution view limits decoded sources to 16 million pixels and sends only a selected crop.
- Limits: 10 uploads/contributor/day, 50 total/day and 200 MiB cumulative screenshot bytes. Repeated submissions of the same request return the same receipt. Limits do not bypass Google execution/storage quotas, and invalid-token traffic can still consume execution quota.
- Folder sharing is checked on each request. Do not share the folder or individual files. Invite tokens do not identify or authenticate a clinician; treat a lost token as compromised and revoke it.
- Original filenames, visible identity fields from the extension, arbitrary metadata and tokens are not stored with images. The browser re-encodes the selected image to PNG to remove source metadata, but does not censor visible content. The API trusts the contributor's attestation; it cannot guarantee de-identification.
- No automatic retention/deletion task is installed. Review the collection periodically and delete unwanted files through Drive, including Trash when appropriate. TOTAL_BYTES is a conservative cumulative intake cap, not a live Drive usage meter; only reset it manually after reviewing/deleting stored material. Google Drive storage is shared with the account's other data.
- Contributors get only a receipt, not a file link or listing. Reviewer access stays with the owner.
- To publish code changes, create a new version under Manage deployments > Edit. Saving source alone does not update an existing versioned deployment.

## Verification

Run `node --test tests/drive-backend.test.js` and `node scripts/drive-portal-test.mjs` from the repository root. Tests use mocked Apps Script services and synthetic images; they do not deploy to Google or verify a live Google account. On November 24, 2026, `smokeTestOwner` ran against the real owner Drive and passed invalid-token rejection, synthetic PNG upload, duplicate prevention, and byte/measurement readback. Receipt: `c617c69e4448704972fea93054410ee5`. Its temporary invite and token property were removed in the test cleanup. The live browser upload is still unverified: the in-app browser file chooser did not open, and Chrome encountered a Google multi-account error. The local portal browser test passed with mocked Apps Script transport.

References:
- https://developers.google.com/apps-script/guides/web
- https://developers.google.com/apps-script/guides/services/quotas
- https://knowledge.workspace.google.com/admin/compliance/hipaa-compliance-with-google-workspace-and-cloud-identity

Owner project (created November 24, 2026): https://script.google.com/home/projects/1000vx146DFkGU1QOwbIUrVkwde_IMfnkk_7MC3z8dMniT7V4DZb1w0NT/edit

Published contribution page: https://script.google.com/macros/s/AKfycbwGRd-d5_bIdTaNFZX4MUFMcp77_JznqMDEdeT8mIlI_db2TCY_q-JoXqlbPRFcsAlRcg/exec

Private collection: https://drive.google.com/drive/folders/1AzQFqeGgf2o_ETm_Bezb_4ksGXVJKqee

Optional live storage test: add `SmokeTest.gs` to the owner project, set `TEMP_TEST_TOKEN` to a dedicated temporary invite, enable uploads, and run `smokeTestOwner` from the editor. It uses only a synthetic 1x1 PNG and dummy values, verifies storage readback, and revokes the test invite and deletes its temporary token property in `finally`. It does not verify the browser file picker or web-app transport. Leave the synthetic receipt for audit or trash it manually. Never use a real contributor token for this test.

Direct API verification: live version-2 POST with an invalid token and no image returned `{ "ok": false, "error": "Invalid or expired contributor token." }` after the ContentService redirect. Unit tests verify POST reuses all portal authorization checks. Synthetic browser tests mock transport and permission prompts; a fresh valid-token extension-to-Drive upload is still not verified.
