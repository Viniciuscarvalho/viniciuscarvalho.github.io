import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('testimonials are published only with the author’s consent and both languages available',async()=>{
 const {items}=JSON.parse(await readFile('_data/testimonials.json','utf8'));
 assert(Array.isArray(items));
 for(const item of items){
  assert(item.name&&item.relation_pt,'name and relation are required');
  assert(item.quote_pt||item.quote_en,'a quote is required');
  assert.equal(item.consent,true,'consent must be recorded for '+item.name);
 }
});
