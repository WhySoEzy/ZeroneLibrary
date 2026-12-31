import test from 'node:test';
import assert from 'node:assert/strict';
import { planRelease } from '../scripts/publish-stable.mjs';

const first = { releases: [], tags: [], root: true };
const stable = { releases: [{}], latest: {tag_name:'v1.1.1'}, tags:['v1.1.1'], sha:'new', latestSha:'old' };
test('initial publication requires an empty release list, no tags and a root commit', () => {
  assert.equal(planRelease(first), 'v1.1.1');
  assert.throws(() => planRelease({...first, root:false}));
  assert.throws(() => planRelease({...first, tags:['v1.1.1']}));
  assert.throws(() => planRelease({...first, releases:[{}]}));
});
test('stable publication is idempotent and skips occupied tags', () => {
  assert.equal(planRelease(stable), 'v1.1.2');
  assert.equal(planRelease({...stable, latestSha:'new'}), null);
  assert.equal(planRelease({...stable, tags:[...stable.tags,'v1.1.2']}), 'v1.1.3');
});
test('never promote a rolling, malformed, draft or prerelease build', () => {
  for (const fields of [{body:'<!-- zerone-test:abc -->'}, {tag_name:'V1.1.1'}, {draft:true}, {prerelease:true}])
    assert.throws(() => planRelease({...stable, latest:{...stable.latest,...fields}}));
});

import { publishMissingVersion, verifyDistribution } from '../scripts/verify-distribution.mjs';
const candidate = { mode:'stable', release:{tag_name:'v1.2.3'}, version:'1.2.3', head:'abc',commit:'abc',zipMatches:true,
  registry:{name:'@zeronelibrary/cli',version:'1.2.3',dist:{integrity:'sha512-test'}}, integrity:'sha512-test' };
test('partial releases hold Dev until the package and ZIP match',()=>{
  for(const changes of [{registry:null},{commit:'def'},{version:'1.2.4'},{integrity:'wrong'},{zipMatches:false},{mode:'test'},{release:{...candidate.release,draft:true}}])
    assert.throws(()=>verifyDistribution({...candidate,...changes}));
  verifyDistribution(candidate);
  assert.throws(()=>verifyDistribution({...candidate,mode:'test',registry:null,release:{...candidate.release,body:'<!-- zerone-test:abc -->'}}));
});

const context = {
  repo: 'WhySoEzy/ZeroneLibrary', ref: 'refs/heads/main', event: 'push',
  main: candidate.head, visibility: 'public', enabled: 'true',
};

test('private, stale and unapproved builds cannot reach the npm publisher', async () => {
  let calls = 0;
  const lookup = () => { calls++; return { status: 404 }; };
  const publish = () => { calls++; };
  for (const change of [
    {visibility:'private'}, {enabled:undefined}, {enabled:'false'}, {main:'stale'},
    {repo:'someone/fork'}, {ref:'refs/heads/other'}, {event:'pull_request'},
  ]) {
    await assert.rejects(publishMissingVersion(candidate, {...context,...change}, lookup, publish));
  }
  for (const change of [
    {mode:'test',release:{...candidate.release,body:'<!-- zerone-test:abc -->'}},
    {release:{...candidate.release,body:'<!-- zerone-test:abc -->'}},
    {commit:'old'}, {zipMatches:false}, {integrity:null},
  ]) {
    await assert.rejects(publishMissingVersion({...candidate,...change}, context, lookup, publish));
  }
  assert.equal(calls,0);
});

test('trusted publication only submits missing versions and checks integrity on retries', async () => {
  let attempts = 0;
  const run = (status, registry) => publishMissingVersion(candidate, context,
    async version => {
      assert.equal(version, candidate.version);
      return {status, json: async () => registry};
    },
    () => { attempts++; });
  for (const code of [401,403,429,500]) await assert.rejects(run(code));
  await assert.rejects(run(200,{...candidate.registry,dist:{integrity:'wrong'}}));
  await run(200,candidate.registry);
  assert.equal(attempts,0);
  await run(404);
  assert.equal(attempts,1);
});
