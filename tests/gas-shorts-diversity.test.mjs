import test from 'node:test';
import assert from 'node:assert/strict';
import {diversifyShorts, orderHomeShorts} from '../src/lib/shortsShelfOrder.mjs';

test('short recommendations favor unseen videos and vary nearby creators without losing clips', () => {
  const clips = ['A','A','B','C','A','B'].map((author,i) => ({videoId:String(i),author}));
  const ordered = orderHomeShorts([...clips,clips[0]], ['0'], '1');
  assert.deepEqual(ordered.map(v => v.videoId), ['2','1','3','5','4','0']);
  assert.equal(diversifyShorts(clips.slice(1),[clips[0]])[0].author, 'B');
  assert.deepEqual(orderHomeShorts([], [], ''), []);
});
