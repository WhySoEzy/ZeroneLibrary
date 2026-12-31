import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { customizeTheme } from './zerone-theme.mjs';

const fixture = `
import './zerone-tokens.css';
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Accordion, AccordionGroup } from './Accordion';
import { Button } from './Button';
import { ButtonGroup } from './ButtonGroup';
import { SelectionGroup, SelectionControls } from './SelectionControls';
import { Chart } from './Chart';
import { Modal } from './Modal';
import { Sidebar } from './Sidebar';
import { Dropdown } from './Dropdown';
import { DatePicker } from './DatePicker';
import { ComboField } from './ComboField';
import { SearchBar } from './SearchBar';
import { TextInput } from './TextInput';
import { Tag } from './Tag';
import { ZeroneLabelsProvider } from './ZeroneLabels';

const data = [{label:'A',value:-3},{label:'B',value:8},{label:'C',value:4}];
const options = Array.from({length:8},(_,i)=>({label:'Option '+i,value:String(i)}));
function Demo() {
  const [host,setHost] = useState(null);
  const [theme,setTheme] = useState('light');
  return <ZeroneLabelsProvider labels={{light:'Sáng',dark:'Tối',collapseSidebar:'Thu gọn',
    closeModal:'Đóng',openCalendar:'Mở lịch',search:'Tìm kiếm',clearSearch:'Xóa'}}>
    <div id="faq-card">
      <AccordionGroup id="faq" expandHitArea>
        <Accordion title="First">Text</Accordion>
        <Accordion title="Second">
          <AccordionGroup multiple id="nested">
            <Accordion title="A">One</Accordion>
            <Accordion title="B">Two</Accordion>
          </AccordionGroup>
        </Accordion>
        <Accordion title="Locked" readOnly>Hidden</Accordion>
      </AccordionGroup>
    </div>
    <div id="choices">
      <SelectionGroup legend="Delivery">
        <SelectionControls label="Express" value="a" />
        <SelectionControls label="Standard" value="b" />
      </SelectionGroup>
      <SelectionGroup legend="Extras">
        <SelectionControls type="checkbox" label="Gift wrap" value="c" />
        <SelectionControls type="checkbox" label="Receipt" value="d" />
      </SelectionGroup>
      <ButtonGroup><Button>Back</Button><Button>Next</Button></ButtonGroup>
    </div>
    <div id="ungrouped"><Accordion title="Bad one"/><Accordion title="Bad two"/></div>
    <SearchBar />
    <SearchBar placeholder="Custom search" />
    <div id="labels">
      <TextInput aria-label="Shipment ID" />
      <span id="external">Tracking number</span>
      <TextInput aria-labelledby="external" />
      <TextInput label="Destination" />
    </div>
    <Sidebar groups={[{label:'Work',items:[{value:'a',label:'Home'}]}]} showFooter theme={theme} onThemeChange={setTheme}/>
    <div id="buttons">
      {['solid','outline','ghost','tonal'].map(variant =>
        <Button key={variant} variant={variant} startIcon="+" endIcon="-" size="medium">Save</Button>)}
      <Button className="custom" variant="outline" iconColor="inherit" startIcon="+">Custom</Button>
      <Button disabled startIcon="+" size="medium">Disabled</Button>
      <Button inverse variant="solid" startIcon="+" size="medium">Inverse</Button>
    </div>
    <div id="master-colors">
      <Button variant="solid" tone="neutral" size="medium">Dashboard</Button>
      {['positive','warning','info'].map(tone=><Tag key={tone} tone={tone}>{tone}</Tag>)}
    </div>
    <Chart variant="bar" max={3} responsive data={[{label:'Mon',value:1}]}/>
    <Chart variant="bar" max={3} responsive valueFormat="raw" data={[{label:'Tue',value:1}]}/>
    <Chart variant="line" data={data} aria-label="Line"/>
    <Chart variant="area" data={data} aria-label="Area"/>
    <dialog id="example">
      <div ref={setHost} id="host"/>
      <Modal title="Checkout" onClose={()=>document.getElementById('example').close()}
        footer={<Button size="medium">Confirm</Button>}>
        <DatePicker label="Deadline" year={2026} month={5}/>
        <ComboField label="Amount" prefix="USD" prefixLabel="Currency"
          prefixOptions={['USD','EUR'].map(value=>({value,label:value}))}/>
        <Dropdown label="" triggerLabel="Portal" portalContainer={host} options={options}/>
        <Dropdown label="" triggerLabel="Method" options={options}/>
      </Modal>
    </dialog>
  </ZeroneLabelsProvider>
}
createRoot(document.getElementById('root')).render(<Demo/>);`;

async function hitTest(layer) {
  await layer.waitFor({ state: 'visible' });
  const result = await layer.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      inside: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1,
      hit: el.contains(hit),
      height: r.height,
      side: el.dataset.side,
      scroll: el.scrollHeight > el.clientHeight,
    };
  });
  assert(result.inside && result.hit, JSON.stringify(result));
  return result;
}

async function checkAccordion(page) {
  const first = page.locator('#faq > details').first();
  const header = first.locator('summary');
  const locked = page.locator('#faq > details[data-readonly]');
  const card = page.locator('#faq-card');
  await card.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const color = () => header.evaluate((el) => getComputedStyle(el).color);
  const initial = await color();
  const bounds = await card.boundingBox();
  const { y, height } = await first.boundingBox();
  assert.equal(height, 44);
  assert.deepEqual(await header.boundingBox(), { x: bounds.x + 20, y, width: bounds.width - 40, height });
  const inlineBox = el => {
    const css = getComputedStyle(el);
    return [css.paddingInlineStart, css.paddingInlineEnd, css.marginInlineStart, css.marginInlineEnd];
  };
  assert.deepEqual(await header.evaluate(inlineBox), ['0px', '0px', '0px', '0px']);
  assert.equal(await card.evaluate(el => el.scrollWidth), await card.evaluate(el => el.clientWidth));
  const plain = page.locator('#ungrouped summary').first();
  assert.deepEqual(await plain.evaluate(inlineBox), ['0px', '0px', '0px', '0px']);
  const icon = await header.locator('.zr-accordion-icon').boundingBox();
  assert.equal(icon.x + icon.width, bounds.x + bounds.width - 20);
  const left = bounds.x + 2;
  const right = bounds.x + bounds.width - 2;
  await page.mouse.move(left, y + height - 2);
  assert.equal(await header.evaluate((el) => getComputedStyle(el).cursor), 'pointer');
  assert.notEqual(await color(), initial);
  await page.mouse.click(left, y + height - 2);
  assert.equal(await first.evaluate((el) => el.open), true);
  const content = first.locator('.zr-accordion-content');
  assert.deepEqual(await content.evaluate(inlineBox), ['0px', '0px', '0px', '0px']);
  assert.equal((await header.boundingBox()).height, 40);
  assert.equal(await content.evaluate((el) => getComputedStyle(el).paddingBottom), '16px');
  await content.click();
  assert.equal(await first.evaluate((el) => el.open), true);
  assert.equal(await color(), initial);
  await page.mouse.click(right, y + 2);
  assert.equal(await first.evaluate((el) => el.open), false);
  await page.mouse.click(left, y + height + 8);
  assert.equal(await page.locator('#faq > details[open]').count(), 0);
  await header.press('Enter');
  assert.equal(await first.evaluate((el) => el.open), true);
  assert.equal(await header.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid');
  await header.press('Space');
  assert.equal(await first.evaluate((el) => el.open), false);
  await locked.locator('summary').click();
  assert.equal(await locked.evaluate((el) => el.open), false);
  assert.equal(await locked.locator('summary').evaluate((el) => getComputedStyle(el).cursor), 'default');
}

async function checkDialog(page) {
  const dialog = page.locator('dialog');
  await dialog.evaluate((d) => d.showModal());
  const button = (name) => dialog.getByRole('button', { name, exact: true });
  const popup = dialog.locator('.zr-dropdown-options:visible');
  const anchor = button('Method');
  await anchor.click();
  const menu = await hitTest(popup);
  assert(menu.scroll && menu.height <= 217 && menu.side === 'top', JSON.stringify(menu));
  await page.keyboard.press('Escape');
  await popup.waitFor({ state: 'hidden' });
  assert(await dialog.isVisible());
  await anchor.click();
  await dialog.getByRole('option', { name: 'Option 7' }).click();
  assert.match(await anchor.innerText(), /Option 7/);
  await button('Portal').click();
  await hitTest(dialog.locator('#host .zr-dropdown-options'));
  await page.keyboard.press('Escape');
  await button('Currency').click();
  await hitTest(popup);
  await dialog.getByRole('option', { name: 'EUR' }).click();
  assert.match(await button('Currency').innerText(), /EUR/);
  const openCalendar = button('Mở lịch');
  const calendarIcon = openCalendar.locator('svg[data-lucide-name="Calendar"]');
  assert.equal(await calendarIcon.getAttribute('width'), '20');
  assert.equal(await calendarIcon.getAttribute('stroke-width'), '1.5');
  await openCalendar.click();
  await hitTest(dialog.locator('.zr-date-picker-popup'));
  await dialog.locator('[data-date="2026-05-14"]').click();
  assert.equal(await dialog.locator('.zr-date-control input').first().inputValue(), '14/05/2026');
  await button('Đóng').click();
  await dialog.waitFor({ state: 'hidden' });
}

async function checkButtons(page, edition) {
  const buttons = page.locator('#buttons button');
  for (const button of await buttons.all()) {
    const compare = async () =>
      assert(
        await button.evaluate((el, version) => {
          const css = getComputedStyle(el);
          // Lite's outline hover binds Text/brand/primary and Icon/brand/secondary.
          const liteOutlineHover =
            version === '2.0-lite' &&
            el.dataset.variant === 'outline' &&
            !el.dataset.iconColor &&
            el.matches(':hover:not(:active)');
          const probe = document.createElement('i');
          probe.style.color = liteOutlineHover ? 'var(--icon-brand-secondary)' : 'currentColor';
          el.append(probe);
          const expected = getComputedStyle(probe).color;
          probe.remove();
          return (
            el.children.length > 0 &&
            [...el.children].every((icon) => getComputedStyle(icon).color === expected) &&
            (!el.dataset.iconColor || css.color === 'rgb(102, 51, 153)')
          );
        }, edition),
        await button.evaluate((el) => el.outerHTML),
      );
    await compare();
    if (await button.isDisabled()) continue;
    await button.hover();
    await compare();
    await page.mouse.down();
    try {
      await compare();
    } finally {
      await page.mouse.up();
    }
  }
}

export async function checkComposition(context, root, edition, captures) {
  const { outputFiles } = await build({
    stdin: {
      contents: fixture,
      loader: 'tsx',
      resolveDir: join(root, 'editions', edition),
    },
    jsx: 'automatic',
    define: { 'import.meta.env': '{"DEV":true}' },
    bundle: true,
    write: false,
    outfile: 'composition.js',
    external: ['/assets/*'],
  });
  const page = await context.newPage();
  const errors = [];
  const warnings = [];
  page.on('console', (msg) => {
    if (msg.type() === 'warning' && msg.text().includes('[Zerone] Adjacent')) warnings.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(3500);
  await page.setContent('<!doctype html><div id="root"></div>');
  for (const file of outputFiles.sort(
    (a, b) => Number(b.path.endsWith('.css')) - Number(a.path.endsWith('.css')),
  )) {
    if (file.path.endsWith('.css')) await page.addStyleTag({ content: file.text });
    else await page.addScriptTag({ content: file.text });
  }
  await page.addStyleTag({
    content: `
    nav {display:flex; align-items:center; gap:44px; padding:12px}
    header {height:80px; position:sticky; padding:20px}
    summary {margin:20px; padding:30px; color:red}
    #faq-card, #ungrouped {padding-inline:var(--space-inset-20)}
    #example {padding:0;border:0;max-width:95vw;top:auto;bottom:12px}
    #example .zr-modal-body {display:grid;gap:12px;max-height:170px}
    .custom {color:rebeccapurple}
    @media(prefers-reduced-motion:reduce){*{transition:none!important}}
  `,
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const radios = page.locator('#choices input[type=radio]');
  for (const radio of await radios.all()) await radio.check({ force: true });
  assert.equal(await radios.first().isChecked(), false);
  assert.equal(await radios.last().isChecked(), true);
  for (const box of await page.locator('#choices input[type=checkbox]').all())
    await box.check({ force: true });
  assert.equal(await page.locator('#choices input:checked').count(), 3);
  // Compare the default layout. Checked marks have different token bindings per edition.
  for (const box of await page.locator('#choices input[type=checkbox]').all())
    await box.uncheck({ force: true });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /AccordionGroup/);
  const labels = page.locator('#labels');
  assert.deepEqual(await labels.locator('label').allTextContents(), ['Destination']);
  for (const name of ['Shipment ID', 'Tracking number', 'Destination']) {
    assert.equal(await labels.getByRole('textbox', { name, exact: true }).count(), 1);
  }
  const summaries = page.locator('#faq > details > summary');
  await summaries.first().click();
  await summaries.nth(1).click();
  await page.locator('#faq > details[open]').first().waitFor();
  for (const item of await page.locator('#nested summary').all()) await item.click();
  assert.equal(await page.locator('#faq > details[open]').count(), 1);
  assert.equal(await page.locator('#nested details[open]').count(), 2);
  const nested = page.locator('#nested summary').first();
  assert.equal(await nested.evaluate(el => getComputedStyle(el).paddingInlineStart), '0px');
  assert.equal((await nested.boundingBox()).x, (await page.locator('#faq').boundingBox()).x);
  assert.equal((await nested.boundingBox()).width, (await page.locator('#nested').boundingBox()).width);
  await summaries.nth(1).click();
  assert.equal(await page.getByPlaceholder('Tìm kiếm').count(), 1);
  assert.equal(await page.getByPlaceholder('Custom search').count(), 1);
  assert.deepEqual(await page.locator('.zr-chart-bar-value').allTextContents(), ['33%', '1']);
  for (const label of ['Line', 'Area']) {
    const trend = page.getByRole('slider', { name: label });
    await trend.focus();
    await trend.press('Home');
    await trend.press('ArrowRight');
    assert.equal(await trend.getAttribute('aria-valuetext'), 'B: 8');
    await trend.press('End');
    assert.equal(await trend.getAttribute('aria-valuenow'), '3');
    await trend.press('Escape');
    assert.equal(await trend.locator('.zr-chart-hover-tooltip').count(), 0);
  }
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    // Button 2691:1797 and Tag 1181:6797/6796/6794 have edition-specific Dark bindings.
    const fills = theme === 'light'
      ? ['rgb(18, 18, 20)', 'rgb(220, 245, 232)', 'rgb(255, 245, 209)', 'rgb(235, 240, 255)']
      : edition === '2.0'
        ? ['rgb(9, 9, 10)', 'rgb(0, 64, 32)', 'rgb(64, 49, 0)', 'rgb(25, 38, 77)']
        : ['rgb(18, 18, 20)', 'rgb(26, 64, 45)', 'rgb(64, 55, 26)', 'rgb(36, 51, 89)'];
    await page.mouse.move(0, 0);
    await page.waitForFunction(expected => [...document.querySelectorAll('#master-colors > *')]
      .map(e => getComputedStyle(e).backgroundColor).join('|') === expected.join('|'), fills);
    const box = page.locator('#choices input[type=checkbox]').first();
    await box.check({ force: true });
    const mark = page.locator('#choices input:checked[type=checkbox] ~ .zr-selection-on');
    const colors = await mark.evaluate((el, version) => {
      const probe = document.createElement('span');
      probe.style.color = version === '2.0'
        ? 'var(--component-checkbox-background-default)'
        : 'var(--icon-base-inverse-primary)';
      el.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      const css = getComputedStyle(el);
      return { expected, actual: css.color, background: css.backgroundColor, opacity: css.opacity };
    }, edition);
    assert.equal(colors.actual, colors.expected);
    assert.notEqual(colors.actual, colors.background);
    assert.equal(colors.opacity, '1');
    console.log('Checkbox mark', edition, theme, colors.actual);
    await box.uncheck({ force: true });
    await checkButtons(page, edition);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 650 });
      await checkAccordion(page);
      assert(
        await page.locator('nav.zr-sidebar').evaluate((nav) => {
          const body = nav.querySelector('.zr-sidebar-body');
          return (
            nav.clientWidth === body.clientWidth &&
            nav.scrollWidth === nav.clientWidth &&
            nav.querySelector('header').offsetHeight === 72 &&
            getComputedStyle(nav).gap === '0px'
          );
        }),
      );
      assert.equal(await page.getByRole('button', { name: 'Thu gọn' }).count(), 1);
      assert.equal(await page.getByRole('button', { name: 'Sáng' }).count(), 1);
      assert.equal(await page.getByRole('button', { name: 'Tối' }).count(), 1);
      assert.equal(
        await page
          .locator('#faq > details')
          .evaluateAll(([a, b]) => b.getBoundingClientRect().top - a.getBoundingClientRect().bottom),
        16,
        'Gap between FAQ items, excluding the internal padding of the first item',
      );
      const choices = page.locator('#choices');
      assert.deepEqual(
        await choices.evaluate((el) => {
          const [a, b] = el.querySelectorAll('.zr-selection-group:first-child .zr-selection');
          const [back, next] = el.querySelectorAll('.zr-button-group button');
          return [
            b.getBoundingClientRect().top - a.getBoundingClientRect().bottom,
            next.getBoundingClientRect().left - back.getBoundingClientRect().right,
            el.scrollWidth <= el.clientWidth,
          ];
        }),
        [12, 12, true],
      );
      await page.mouse.move(0, 0);
      const key = theme + '-' + width;
      const image = await choices.screenshot({ animations: 'disabled' });
      if (captures.has(key)) assert(image.equals(captures.get(key)), 'Group visual mismatch ' + key);
      else captures.set(key, image);
      await checkDialog(page);
      console.log('Composition', edition, theme, width, 'passed');
    }
  }
  // Change only the global swatches in this isolated fixture. The real button
  // must follow the existing Light and Dark aliases without app-level CSS.
  await page.mouse.move(1, 1);
  await page.evaluate(() => {
    const palette = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .find((rule) => rule.style?.getPropertyValue('--color-primary-700'));
    palette.style.setProperty('--color-primary-700', '#006b5f');
    palette.style.setProperty('--color-primary-600', '#008272');
  });
  const solid = page.locator('#buttons [data-variant="solid"]:enabled').first();
  const checkInverse = (color) => page.waitForFunction(expected => {
    const button = document.querySelector('#buttons [data-inverse]');
    return getComputedStyle(button).color === expected &&
      getComputedStyle(button.firstElementChild).color === expected;
  }, color, {timeout: 3000});
  for (const [theme, expected] of [
    ['light', 'rgb(0, 107, 95)'],
    ['dark', 'rgb(0, 130, 114)'],
  ]) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    assert.equal(
      await solid.evaluate((el) => getComputedStyle(el).backgroundColor),
      expected,
      edition + ' custom palette in ' + theme,
    );
    await checkInverse(expected);
  }
  console.log('Brand palette', edition, 'light and dark passed');
  const source = await readFile(join(root, 'editions', edition, 'zerone-tokens.css'), 'utf8');
  const themed = customizeTheme(source, {color:'#006B5F'});
  await page.addStyleTag({content: themed});
  await page.emulateMedia({colorScheme:'dark'});
  for (const mode of ['dark', 'system', 'light']) {
    await page.evaluate(value => {
      if (value === 'system') delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = value;
    }, mode);
    const expected = mode === 'light' ? 'rgb(0, 107, 95)' : 'rgb(26, 122, 111)';
    await page.waitForFunction(color =>
      getComputedStyle(document.querySelector('#buttons [data-variant="ghost"]')).color === color, expected);
    // The CLI seed produces #1A7A6F at 600, replacing the manual swatch above.
    await checkInverse(expected);
  }
  assert.deepEqual(errors, []);
  await page.close();
}
