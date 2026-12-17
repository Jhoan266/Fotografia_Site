import assert from "node:assert/strict";
import { test } from "node:test";
import { parseJourneyInput, journeyState } from "../src/modules/journey/policy";

const form = (overrides: Record<string, string | Blob> = {}) => {
  const data = new FormData();
  for (const [k,v] of Object.entries({ journeyPhase: "PREPARATION", journeyMessage: "", journeyNextStep: "", journeyExpectedDate: "", ...overrides })) data.set(k,v);
  return data;
};
test("sharing is explicit, text is trimmed and empty estimates remain absent", () => {
  assert.deepEqual(parseJourneyInput(form({ journeyMessage: "  Welcome\nLucía  " })), {
    journeyVisible: false, preparationEnabled: false, journeyPhase: "PREPARATION", journeyMessage: "Welcome\nLucía", journeyNextStep: "", journeyExpectedDate: null,
  });
  assert.equal(parseJourneyInput(form({ journeyVisible: "on", journeyPhase: "EDITING" }))?.journeyVisible, true);
});
test("dates reject calendar rollover and out of range values", () => {
  assert.equal(parseJourneyInput(form({journeyExpectedDate:"2028-02-29"}))?.journeyExpectedDate?.toISOString(),"2028-02-29T12:00:00.000Z");
  for (const date of ["2027-02-29","2026-04-31","2026-13-01","2026-1-01","0000-01-01","2101-01-01","<script>"])
    assert.equal(parseJourneyInput(form({journeyExpectedDate:date})),null);
});
test("clients cannot forge delivery stages through the phase input", () => {
  for (const phase of ["GALLERY","CONFIRMED","ARCHIVED","editing",""])
    assert.equal(parseJourneyInput(form({journeyPhase:phase})),null);
});
test("input bounds and control characters are checked before trimming", () => {
  const invalid: Array<Record<string, string | Blob>> = [{journeyMessage:" ".repeat(2001)},{journeyNextStep:"a".repeat(601)},{journeyMessage:"hello\u0000"},{journeyVisible:"true"},{journeyPhase:new Blob(["EDITING"])}];
  for(const input of invalid)
    assert.equal(parseJourneyInput(form(input)),null);
  assert(parseJourneyInput(form({journeyMessage:"a".repeat(2000),journeyNextStep:"b".repeat(600)})));
  const missing=form();missing.delete("journeyMessage");assert.equal(parseJourneyInput(missing),null);
});
test("a draft journey never grants a gallery even if a stale selection exists", () => {
  const project={status:"DRAFT",journeyPhase:"EDITING",selectionConfirmedAt:new Date(),expiresAt:null};
  assert.deepEqual(journeyState(project),{index:2,step:"EDITING",galleryAvailable:false});
  assert.equal(journeyState({...project,journeyPhase:"unknown"}).index,0);
});
test("delivery and confirmed selection determine final stages, expiry blocks access at deadline", () => {
  const now=new Date('2026-12-05T12:00:00Z');
  const p={status:"DELIVERED",journeyPhase:"PREPARATION",selectionConfirmedAt:null,expiresAt:null};
  assert.equal(journeyState(p,now).step,"GALLERY");
  assert.equal(journeyState({...p,selectionConfirmedAt:now},now).step,"CONFIRMED");
  assert.equal(journeyState({...p,expiresAt:now},now).galleryAvailable,false);
  assert.equal(journeyState({...p,status:"ARCHIVED"},now).galleryAvailable,false);
});
