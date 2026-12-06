import assert from "node:assert/strict";
import {test} from "node:test";
import {parsePreparation,preparationEditable} from "../src/modules/journey/preparation-policy";
const form=(values:Record<string,string|Blob>={})=>{const f=new FormData();for(const[k,v]of Object.entries({expectations:"  Natural portraits  ",moments:"",styleNotes:"",questions:"",version:"0",...values}))f.set(k,v);return f;};
test("preparation accepts trimmed plain text, including markup as inert content",()=>{
 assert.deepEqual(parsePreparation(form({moments:"  <script>plain</script>\n "})),{answers:{expectations:"Natural portraits",moments:"<script>plain</script>",styleNotes:"",questions:""},version:0});
});
test("required answer, field limits and control characters are validated",()=>{
 const invalid:Array<Record<string,string|Blob>>=[{expectations:" "},{expectations:" ".repeat(1201)},{questions:"a".repeat(1201)},{moments:"bad\u0000"},{styleNotes:new Blob(["not text"])}];
 for(const v of invalid)assert.equal(parsePreparation(form(v)),null);
 const missing=form();missing.delete("questions");assert.equal(parsePreparation(missing),null);
 assert(parsePreparation(form({questions:"a".repeat(1200)})));
});
test("concurrency revision is a canonical bounded integer",()=>{
 for(const version of ["-1","01","1.0","1e2","","9999999999","NaN"])assert.equal(parsePreparation(form({version})),null);
 assert.equal(parsePreparation(form({version:"12"}))?.version,12);
});
test("editing requires explicitly shared and enabled draft before editing, expiry is exact",()=>{
 const now=new Date('2026-12-06T12:00:00Z');
 const p={journeyVisible:true,preparationEnabled:true,status:"DRAFT",journeyPhase:"PREPARATION",expiresAt:null};
 assert(preparationEditable(p,now));assert(preparationEditable({...p,journeyPhase:"SESSION"},now));
 for(const patch of [{journeyVisible:false},{preparationEnabled:false},{status:"DELIVERED"},{status:"ARCHIVED"},{journeyPhase:"EDITING"},{journeyPhase:"unknown"},{expiresAt:now}])assert(!preparationEditable({...p,...patch},now));
});
