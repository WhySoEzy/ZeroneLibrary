import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import baseline from '../scripts/zerone-skill-baseline.json' with { type: 'json' };

for (const edition of ['2.0', '2.0-lite']) {
  test(edition + ' App body typography uses App metrics in the stylesheet and Skill', () => {
    const css = readFileSync(new URL('../editions/'+edition+'/zerone-typography.css', import.meta.url), 'utf8').replaceAll('\r\n','\n');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)];
    const appBody = rules.filter(([,selectors,body]) => selectors.includes('.text-app-body-') && body.includes('line-height:'));
    assert.ok(appBody.some(([selectors]) => selectors.includes('.text-app-body-md-allcaps-bold')));
    for (const [,selectors,body] of appBody) {
      const size = selectors.match(/\.text-app-body-([a-z]+)/)[1];
      assert.ok(body.includes('var(--font-line-height-app-body-body-'+size+')'), selectors);
    }
    assert.equal(createHash('sha256').update(css).digest('hex'), baseline.files['assets/'+edition+'/zerone-typography.css']);
  });
}
