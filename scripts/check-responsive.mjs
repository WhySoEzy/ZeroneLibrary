import { verifyFigmaTokens } from '../tests/figma-baseline.mjs';
import assert from 'node:assert/strict';
import { access, lstat, mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { checkComposition } from './check-composition.mjs';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = `
  import { createRoot } from 'react-dom/client';
  import { useState } from 'react';
  import './zerone-tokens.css';
  import { PIN } from './PIN';
  import { Icon } from './Icon';
  import { Dropdown } from './Dropdown';
  import { TextArea } from './TextArea';
  import { DateField } from './DateField';
  import { ComboField } from './ComboField';
  import { SelectionControls } from './SelectionControls';
  import { Sidebar } from './Sidebar';
  import { Chart } from './Chart';
  import { ProgressBar } from './ProgressBar';
  import { Table } from './Table';
  import { ButtonGroup } from './ButtonGroup';
  import { Modal } from './Modal';
  import { Button } from './Button';
  import { Calendar } from './Calendar';
  import { InputStepper } from './InputStepper';
  import { PageControls } from './PageControls';
  import { TextInput } from './TextInput';
  import { Dropzone } from './Dropzone';
  const groups = [{label:'A long workspace heading for a narrow sidebar', items:[
    {value:'one', label:'Assignments'},
    {value:'two', label:'Courses', children:[{value:'three',label:'My courses'}]}
  ]}, {label:'Support', items:[{value:'four', label:'Help'}]}];
  function Navigation() {
    const [theme, setTheme] = useState('light');
    return <Sidebar groups={groups} showFooter theme={theme} onThemeChange={setTheme} />;
  }
  const buttons = <><Button>Close</Button><Button>Complete a lesson with a long title</Button></>;
  createRoot(document.getElementById('root')).render(<>
    <section hidden>
      <Button className="app-override" size="large">Custom</Button>
      <Button tone="neutral" variant="outline" size="medium" className="reference">Reference</Button>
      <Calendar />
      <InputStepper defaultValue={2} />
      <PageControls />
    </section>
    <aside style={{overflow:'auto',width:'fit-content',height:400}}>
      <Navigation />
    </aside>
    <section id="access" style={{background: "var(--bg-surface-primary)"}}>
        <Icon name="Google"/><Icon name="Apple"/><Icon name="Github"/>
        <PIN status="error" helperText="Check PIN"/>
        <Dropdown label="Department" placeholder="Choose a department" options={[]} />
        <Dropdown label="Campus" placeholder="Choose a campus" options={[]} inverse />
        <p id="note">Required</p>
        <TextInput label="Email" status="error" aria-describedby="note" helperText="Check email" />
        <TextArea label="Message" status="error" aria-describedby="note" helperText="Check message" />
        <TextArea label="Disabled outline" outline disabled />
        <DateField label="Deadline" status="error" aria-describedby="note" helperText="Check date" />
        <ComboField label="Phone" status="error" aria-describedby="note" helperText="Check phone" />
        <Dropdown label="Course" clearable status="error" helperText="Pick a course" options={[{value:'a',label:'Algebra'},{value:'b',label:'Biology'}]} />
        <SelectionControls label="Include notes" type="checkbox" />
        <SelectionControls label="Weekly" type="radio" />
        <SelectionControls label="Notifications" type="toggle" />
        <Modal aria-label="Lesson details">Practice</Modal>
    </section>
    <main>
      <ProgressBar value={50}/>
      <TextInput label="Name"/>
      <Dropzone device="mobile"/>
      <Table selectable={false} minTableWidth={540} rows={[]} columns={[{key:'a',title:'Name'}]}/>
      <Chart variant="bar" responsive height={220} maxBarWidth={48} barType="no-value"
        data={[{label:'Tue',value:50}]}/>
      <ButtonGroup fullWidth>{buttons}</ButtonGroup>
      <Modal title="Lesson" footer={<ButtonGroup>{buttons}</ButtonGroup>}/>
      <Modal title="Direct" footer={buttons}/>
    </main>
    <Sidebar itemOnly collapsed showHeader={false} groups={[{items:[groups[0].items[0]]}]} />
  </>);`;

// Probe the binding itself with distinct colors in the test fixture only.
async function checkFieldTokens(scope, edition, theme) {
  const full = edition === '2.0';
  const error = full ? '--component-input-text-error' : '--text-status-error-primary';
  const empty = full ? '--component-input-text-unfill' : '--text-base-secondary';
  const filled = full ? '--component-input-text-filled' : '--text-base-primary';
  const probes = { [error]: 'rgb(31, 32, 33)', [empty]: 'rgb(41, 42, 43)', [filled]: 'rgb(51, 52, 53)' };
  probes['--bg-surface-pure-black'] = 'rgb(61, 62, 63)';
  if (!full) probes['--border-status-disable-primary'] = 'rgb(71, 72, 73)';
  const original = await scope.evaluate((el, colors) => {
    const before = el.style.cssText;
    for (const [key, value] of Object.entries(colors)) el.style.setProperty(key, value);
    return before;
  }, probes);
  try {
    const helpers = scope.locator('p[class*="-help"]');
    assert.equal(await helpers.count(), 6);
    for (const helper of await helpers.all()) {
      assert.equal(await helper.evaluate(n => getComputedStyle(n).color), probes[error], await helper.innerText());
    }
    const hints = scope.locator('.zr-dropdown-trigger[data-placeholder] > span');
    assert.equal(await hints.count(), 3);
    for (const hint of await hints.all()) {
      const token = full && await hint.evaluate(n => !!n.closest('[data-status="error"]')) ? filled : empty;
      assert.equal(await hint.evaluate(n => getComputedStyle(n).color), probes[token], await hint.innerText());
      await hint.hover();
      assert.equal(await hint.evaluate(n => getComputedStyle(n).color), probes[filled], 'Hover ' + await hint.innerText());
    }
    for (const selector of ['.zr-pin input', '.zr-text-input input', 'textarea', '.zr-date-control input', '.zr-combo-control input']) {
      const control = scope.locator(selector).first();
      await control.focus();
      assert.equal(await control.evaluate(n => getComputedStyle(n).caretColor), probes['--bg-surface-pure-black'], selector);
      await control.blur();
    }
    if (!full) {
      const area = scope.locator('.zr-text-area[data-outline][data-disabled] .zr-text-area-control');
      assert.equal(await area.evaluate(n => getComputedStyle(n).outlineColor), probes['--border-status-disable-primary']);
    }
  } finally {
    await scope.evaluate((el, css) => { el.style.cssText = css; }, original);
  }
  console.log('Field bindings', edition, theme, 'passed');
}

async function check(context, edition) {
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const { outputFiles } = await build({
    stdin: { contents: fixture, loader: 'tsx', resolveDir: join(root, 'editions', edition) },
    jsx: 'automatic', bundle: true, write: false, outfile: 'fixture.js',
    define: { 'import.meta.env': '{"DEV":true}' }, external: ['/assets/*'],
  });
  await page.setContent('<!doctype html><div id="root"></div>');
  for (const file of outputFiles) {
    if (file.path.endsWith('.css')) await page.addStyleTag({ content: file.text });
    else await page.addScriptTag({ content: file.text });
  }
  await page.waitForSelector('.zr-sidebar');
  const scope=page.locator('#access');
  for (const name of ['Google', 'Apple', 'Github']) {
    const mark = scope.locator('[data-z-icon="' + name + '"]');
    assert(await mark.evaluate(svg => svg.getBBox().width > 0 && svg.getBBox().height > 0));
  }

  for (const [width,theme] of [[390,'dark'],[1440,'light']]) {
    await page.setViewportSize({width,height:800});
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    await scope.getByRole('dialog',{name:'Lesson details'}).waitFor();
    await page.mouse.move(0,0);
    await checkFieldTokens(scope,edition,theme);
    const trigger=scope.getByRole('button',{name:/Course/});
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await scope.locator('[role="option"]:focus').waitFor();
    await page.keyboard.press('Escape');
    await scope.locator('button[aria-expanded=false]:focus').waitFor();
    await page.keyboard.press('ArrowUp');
    await scope.getByRole('option',{name:'Biology'}).and(page.locator(':focus')).waitFor();
    await page.keyboard.press('Enter');
    await scope.locator('button[aria-expanded=false]:focus').waitFor();
    assert.match(await trigger.innerText(),/Biology/);
    await scope.getByRole('button',{name:'Clear selection'}).click();
    for(const label of ['Include notes','Weekly','Notifications']){
      const control=scope.getByLabel(label);
      const checked=await control.isChecked();
      await control.focus();
      await page.keyboard.press('Space');
      assert.equal(await control.isChecked(),label==='Weekly'||!checked);
    }
    console.log('Interactions',edition,theme,width,'passed');
  }
  await page.evaluate(()=>{delete document.documentElement.dataset.theme;document.getElementById('access').hidden=true});

  await page.addStyleTag({ content: '.app-override { padding: 3px; color: rebeccapurple; }' });
  const controls = await page.evaluate(() => {
    const style = selector => getComputedStyle(document.querySelector(selector));
    const palette = selector => [style(selector).color, style(selector).backgroundColor];
    return {
      custom: [style('.app-override').padding, style('.app-override').color],
      calendar: style('.zr-calendar-nav').padding,
      heading: style('.zr-calendar-heading').padding,
      reference: palette('.reference'),
      stepper: palette('.zr-stepper-button'),
      pager: palette('.zr-page-controls-button'),
    };
  });
  assert.deepEqual(controls.custom, ['3px', 'rgb(102, 51, 153)']);
  assert.equal(controls.calendar, '4px');
  assert.equal(controls.heading, '0px 8px');
  assert.deepEqual(controls.stepper, controls.reference);
  assert.deepEqual(controls.pager, controls.reference);
  const single = page.locator('.zr-sidebar[data-item-only]');
  assert.deepEqual(await single.evaluate(el => [el.offsetWidth, el.offsetHeight, el.scrollWidth]), [40,40,40]);
  const aside = page.locator('aside');
  const checkSidebar = async collapsed => {
    const layout = await aside.locator('.zr-sidebar').evaluate(nav => {
      const root = nav.getBoundingClientRect();
      const box = element => {
        const { x, width, height } = element.getBoundingClientRect();
        return [x - root.x, width, height];
      };
      const toggle = nav.querySelector('.zr-sidebar-footer');
      const [first, second] = [...nav.querySelectorAll('.zr-sidebar-body > section')].map(el => el.getBoundingClientRect());
      return {
        width: root.width,
        groupGap: second.top - first.bottom,
        bodyInset: first.top - nav.querySelector('header').getBoundingClientRect().bottom,
        header: box(nav.querySelector('header')),
        footer: box(toggle.parentElement),
        toggle: box(toggle),
        buttons: [...toggle.children].map(box),
        icons: [...toggle.querySelectorAll('.zr-theme-switcher-icon > span')].map(icon => {
          const style = getComputedStyle(icon);
          if (style.maskImage === 'none') throw new Error('Missing theme icon mask');
          return box(icon);
        }),
        items: [...nav.querySelectorAll('[data-s-sidebar-item]:not([data-child-item])')].map(box),
      };
    });
    assert.equal(layout.width, collapsed ? 96 : 240);
    assert.equal(layout.groupGap, 24);
    assert.equal(layout.bodyInset, 16);
    assert.deepEqual(layout.toggle, collapsed ? [10,76,40] : [20,200,40], 'theme track');
    assert.deepEqual(layout.buttons, collapsed ? [[12,36,36],[48,36,36]] : [[22,98,36],[120,98,36]]);
    if (collapsed) assert.deepEqual(layout.icons, [[20,20,20],[56,20,20]]);
    assert.deepEqual(layout.header, collapsed ? [0,96,108] : [0,240,72]);
    assert.deepEqual(layout.footer, collapsed ? [0,96,72] : [0,240,80]);
    assert.equal(layout.items.length, 3);
    for (const item of layout.items) assert.deepEqual(item, collapsed ? [28,40,40] : [8,224,40]);
  };
  const noOverflow = async () => {
    const sizes = await aside.evaluate(a => [a.scrollWidth, a.clientWidth]);
    assert.equal(sizes[0], sizes[1], 'sidebar horizontal overflow');
    const footer = await aside.locator('.zr-sidebar-footer').evaluate(node =>
      [node.scrollWidth, node.clientWidth, ...Array.from(node.children, button => button.offsetWidth)]);
    assert.equal(footer[0], footer[1], 'theme switcher overflow');
    assert.equal(footer[2], footer[3], 'unequal theme switcher segments');
  };
  const inView = async selector => {
    const node = page.locator(selector);
    await node.waitFor({ state: 'visible' });
    assert.ok(await node.evaluate(el => {
      const b = el.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight && el.contains(hit);
    }), selector + ' must be visible outside the scroll box');
  };
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => scrollTo(0,0));
    await noOverflow();
    await checkSidebar(false);
    const sizes = await page.locator('main').evaluate(el => {
      const table = el.querySelector('.zr-table');
      const plot = el.querySelector('.zr-chart-bar-track');
      const group = el.querySelector('.zr-button-group');
      const footer = [...el.querySelectorAll('.zr-modal-footer')];
      return {
        width: el.clientWidth,
        widths: [...el.children].slice(0,6).map(child => child.offsetWidth),
        heading: document.querySelector('.zr-sidebar-heading').offsetWidth,
        scroll: table.scrollWidth > table.clientWidth,
        plot: [plot.offsetWidth, plot.clientHeight, plot.firstElementChild.offsetHeight],
        gaps: [group, ...footer].map(n => getComputedStyle(n).gap),
        overflow: [group, ...footer].some(n => n.scrollWidth > n.clientWidth),
        pageOverflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert.ok(sizes.widths.every(w => w === sizes.width), JSON.stringify(sizes));
    assert.equal(sizes.heading, 224);
    assert.equal(sizes.scroll, sizes.width < 542);
    assert.equal(sizes.plot[0], 48);
    assert.ok(sizes.plot[1] > 170 && Math.abs(sizes.plot[1] / 2 - sizes.plot[2]) <= 1);
    assert.deepEqual(sizes.gaps,['12px','12px','12px']);
    assert.ok(!sizes.pageOverflow && !sizes.overflow);
    await aside.locator('header button').click();
    await checkSidebar(true);
    for (const mode of ['Dark','Light']) {
      const segment = aside.getByRole('button', { name:mode, exact:true });
      await segment.click();
      assert.equal(await segment.getAttribute('aria-pressed'), 'true');
      await checkSidebar(true);
    }
    const assignments = aside.getByLabel('Assignments', {exact:true});
    await assignments.hover();
    await inView('[role="tooltip"]:not([hidden])');
    await noOverflow();
    await page.mouse.move(260, 10);
    await assignments.focus();
    await inView('[role="tooltip"]:not([hidden])');
    await page.keyboard.press('Escape');
    await page.locator('[role="tooltip"]:not([hidden])').waitFor({state:'hidden'});
    await aside.getByLabel('Courses',{exact:true}).hover();
    await inView('.zr-sidebar-flyout');
    await noOverflow();
    await page.locator('.zr-sidebar-flyout [role="option"]').first().click();
    await page.locator('.zr-sidebar-flyout').waitFor({state:'hidden'});
    await aside.locator('header button').click();
    await checkSidebar(false);
    console.log(edition, width, 'passed');
  }
  assert.deepEqual(errors, []);
  await page.close();
}

const base = resolve(root,'../tmp');
await mkdir(base,{recursive:true});
const parent = await realpath(base);
assert.equal(parent,base);
assert(!(await lstat(base)).isSymbolicLink());
const profile = await mkdtemp(join(parent,'zerone-responsive-'));
console.log('Temporary profile', profile);
let context;
try {
  assert.equal(await realpath(profile),profile);
  context = await chromium.launchPersistentContext(profile, {channel:'chrome',headless:true});
  const captures = new Map();
  for (const edition of ['2.0','2.0-lite']) {
    console.log('Figma snapshot', edition, verifyFigmaTokens(edition), 'tokens verified');
    await checkComposition(context,root,edition,captures);
    await check(context,edition);
  }
} finally {
  await context?.close();
  assert.equal(dirname(await realpath(profile)),parent);
  assert.equal((await lstat(profile)).isSymbolicLink(),false);
  await rm(profile,{recursive:true,maxRetries:5});
  await assert.rejects(access(profile), {code:'ENOENT'});
}
