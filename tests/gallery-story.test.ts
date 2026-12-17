import assert from "node:assert/strict";
import {test} from "node:test";
import {parseStoryInput,readStoryItems,availableStoryItems} from "../src/modules/projects/story-policy";
const valid={enabled:true,title:"  A story  ",intro:" A personal introduction ",items:[{photoId:"a",caption:" A moment "}],version:0};
test("story is explicit and requires an introduction and at least one photo",()=>{
 assert.deepEqual(parseStoryInput(valid),{storyEnabled:true,storyTitle:"A story",storyIntro:"A personal introduction",items:[{photoId:"a",caption:"A moment"}],version:0});
 for(const patch of [{enabled:"true"},{intro:" "},{items:[]},{version:-1},{version:1.5},{version:"0"}])assert.equal(parseStoryInput({...valid,...patch}),null);
 assert(parseStoryInput({...valid,enabled:false,intro:"",items:[]}));
});
test("texts and image references are bounded before trimming",()=>{
 for(const patch of [{title:" ".repeat(141)},{intro:"a".repeat(2001)},{intro:"bad\u0000"},{items:[{photoId:"a",caption:"a".repeat(241)}]},{items:[{photoId:"a".repeat(129),caption:""}]}])assert.equal(parseStoryInput({...valid,...patch}),null);
 assert(parseStoryInput({...valid,intro:"<script>plain text</script>"}));
});
test("story selection rejects duplicates, malformed entries and more than eight photos",()=>{
 assert.equal(readStoryItems([{photoId:"a",caption:""},{photoId:"a",caption:"duplicate"}]),null);
 for(const items of [null,{},[null],[{photoId:1,caption:""}],[{photoId:"a"}],Array.from({length:9},(_,i)=>({photoId:String(i),caption:""}))])assert.equal(readStoryItems(items),null);
});
test("rendering preserves curated order but drops all inaccessible photo references",()=>{
 const items=[{photoId:"b",caption:"Second"},{photoId:"foreign",caption:"Private"},{photoId:"a",caption:"First"}];
 assert.deepEqual(availableStoryItems(items,new Set(["a","b"])),[items[0],items[2]]);
 assert.deepEqual(availableStoryItems(items,new Set()),[]);
 assert.deepEqual(availableStoryItems({corrupt:true},new Set(["a"])),[]);
});
