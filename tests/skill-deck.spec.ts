import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import type { AxeResults, RunOptions } from 'axe-core';
import sharp from 'sharp';

const axeScript = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const sizes = [[320,568],[375,667],[390,844],[768,1024],[912,700],[1024,768],[1280,720],[1440,900]] as const;

test('Core names and inspection work during loading and after WebGL failure; All is still available', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let externalRequests = 0;
  page.on('request', req => { if (/esm\.sh|jsdelivr\.net/.test(req.url())) externalRequests += 1; });
  await page.route('**/skills/headless-13.glb*', async route => { await gate; await route.abort(); });
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  const rail = skills.locator('[data-skill-rail]');
  await expect(skills.getByRole('button',{name:'Core skills',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-id]')).toHaveCount(10);
  const react = rail.getByRole('button',{name:'React',exact:true});
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-detail]')).toContainText('CRM and campaign interfaces');
  release();
  await expect(skills.getByRole('button',{name:'Retry 3D'})).toBeVisible({timeout:25000});
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(skills.getByRole('button',{name:'Core skills',exact:true})).toHaveAttribute('aria-pressed','true');
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','false');
  expect(externalRequests).toBe(0);
  await skills.getByRole('button',{name:'All skills',exact:true}).click();
  await expect(skills.locator('[data-kit-rail] [data-skill-id]')).toHaveCount(40);
});

test('All skills has 40 named entries and 33 supplementary caps, with persistent filtering and shared inspection', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width:1440,height:900 });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.goto('./#skills');
  const section = page.locator('#skills');
  await section.getByRole('button',{name:'All skills',exact:true}).click();
  const rail = section.locator('[data-kit-rail]');
  const surface = section.locator('[data-kit-surface]');
  const caps = surface.locator('[data-cap-id]');
  await expect(caps).toHaveCount(33);
  await expect(rail.locator('[data-skill-id]')).toHaveCount(40);
  await expect(surface.locator('[data-cap-id][tabindex="-1"]')).toHaveCount(33);
  const capBounds = await caps.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
  for (let i=0;i<capBounds.length;i++) {
    for (let j=i+1;j<capBounds.length;j++) {
      const a=capBounds[i], b=capBounds[j];
      expect(Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1 ||
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1, 'unmoved caps must not overlap').toBe(true);
    }
  }
  const genAI = rail.getByRole('button',{name:'Gen AI',exact:true});
  await genAI.hover();
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(7);
  await expect(rail.locator('[data-skill-id]')).toHaveCount(40);
  await genAI.click();
  await page.mouse.move(10,10);
  await expect(genAI).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-id]')).toHaveCount(8);
  await expect(surface.locator('[data-dimmed=true]')).toHaveCount(26);
  const sdk = rail.getByRole('button',{name:'Vercel AI SDK',exact:true});
  await sdk.click();
  await expect(sdk).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-detail]')).toContainText('Better DEV');
  await expect(surface.locator('[data-selected=true]')).toHaveCount(0);

  // Selecting a currently unmatched cap reveals its real group without editing typed text.
  await surface.locator('[data-cap-id=react]').click();
  await expect(rail.getByRole('button',{name:'Frontend',exact:true})).toHaveAttribute('aria-pressed','true');
  const react = rail.getByRole('button',{name:'React',exact:true});
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(section.locator('[data-keycap-kit] [data-skill-detail]')).toContainText('CRM and campaign interfaces');
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','false');

  await rail.getByRole('button',{name:'All',exact:true}).click();
  // No global key capture; only the dedicated focusable keycap surface presses keycaps.
  await rail.getByRole('button',{name:'React',exact:true}).focus();
  await page.keyboard.press('w');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await surface.focus();
  await page.keyboard.down('w');
  await page.keyboard.down('7');
  await expect(surface.locator('[data-cap-id=tailwind-css]')).toHaveAttribute('data-pressed','true');
  await expect(surface.locator('[data-cap-id=mcp]')).toHaveAttribute('data-pressed','true');
  await expect(rail.locator('[data-skill-id=tailwind-css]')).toHaveAttribute('data-pressed','true');
  await page.keyboard.up('w'); await page.keyboard.up('7');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await expect(rail.locator('[data-skill-id][aria-pressed=true]')).toHaveCount(0);

  // Changing modifiers before release must not leave a physical key held.
  await surface.focus();
  await page.keyboard.down('Shift');
  await page.keyboard.down('Digit7');
  await expect(surface.locator('[data-cap-id=mcp]')).toHaveAttribute('data-pressed','true');
  await page.keyboard.up('Shift');
  await page.keyboard.up('Digit7');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.down('w');
  await page.keyboard.press('Escape');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.up('w');

  // Deliberate drag is not a click, and reset restores the deterministic placement.
  const cap = surface.locator('[data-cap-id=github-actions]');
  await cap.scrollIntoViewIfNeeded();
  const initial = (await cap.boundingBox())!;
  const bounds = (await surface.boundingBox())!;
  await page.mouse.move(initial.x+initial.width/2,initial.y+initial.height/2);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width-35,bounds.y+35,{steps:12});
  await page.mouse.up();
  const moved = (await cap.boundingBox())!;
  expect(Math.hypot(moved.x-initial.x,moved.y-initial.y)).toBeGreaterThan(25);
  await expect(rail.locator('[data-skill-id][aria-pressed=true]')).toHaveCount(0);
  await section.getByRole('button',{name:'Reset layout',exact:true}).click();
  await section.getByRole('button',{name:'Tidy',exact:true}).click();
  await expect(surface).toHaveAttribute('data-tidy','true');
  // Tidy caps cannot drag. A gesture leaving a cap must not inspect it or leave it pressed.
  const tidyCap=surface.locator('[data-cap-id=react]');
  const tidyBounds=(await tidyCap.boundingBox())!;
  await page.mouse.move(tidyBounds.x+tidyBounds.width/2,tidyBounds.y+tidyBounds.height/2);
  await page.mouse.down();
  await page.mouse.move(tidyBounds.x-25,tidyBounds.y+tidyBounds.height/2,{steps:5});
  await page.mouse.up();
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await expect(rail.locator('[data-skill-id][aria-pressed=true]')).toHaveCount(0);
  await expect(section.getByRole('button',{name:'Reset layout',exact:true})).toHaveCount(0);
  await rail.getByRole('button',{name:'Tooling',exact:true}).click();
  await section.getByRole('button',{name:'Core skills',exact:true}).click();
  await section.getByRole('button',{name:'All skills',exact:true}).click();
  await expect(surface).toHaveAttribute('data-tidy','true');
  await expect(rail.getByRole('button',{name:'Tooling',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('Tech Stack height, category tabs and skill usage stay stable across category changes', async ({page}) => {
  await page.route('**/skills/headless-13.glb*', route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const theme of ['dark','light']) {
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    for (const [width,height] of [[320,568],[1440,900]]) {
      await page.setViewportSize({width,height});
      await section.getByRole('button',{name:'Core skills',exact:true}).click();
      const coreHeight=(await section.locator('[data-skill-rail]').boundingBox())!.height;
      await section.getByRole('button',{name:'All skills',exact:true}).click();
      const rail=section.locator('[data-kit-rail]');
      const categories=rail.getByRole('group',{name:'Filter technical skills'}).getByRole('button');
      const initial=(await rail.boundingBox())!;
      const dimensions=await categories.evaluateAll(els=>els.map(el=>[el.clientWidth,el.clientHeight]));
      expect(initial.height).toBeCloseTo(coreHeight,0);
      for (const name of ['Frontend','Backend & Data','Gen AI','Tooling','All']) {
        await rail.getByRole('button',{name,exact:true}).click();
        expect((await rail.boundingBox())!.height).toBeCloseTo(initial.height,0);
        expect(await categories.evaluateAll(els=>els.map(el=>[el.clientWidth,el.clientHeight]))).toEqual(dimensions);
        await expect(rail.getByText('Working knowledge',{exact:true})).toHaveCount(0);
      }
      const list=rail.locator('[data-stack-list]');
      expect(await list.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
      await rail.getByRole('button',{name:'Python',exact:true}).click();
      await expect(rail.locator('[data-skill-detail]')).toContainText('Python');
      expect((await rail.boundingBox())!.height).toBeCloseTo(initial.height,0);
    }
  }
});

test('Keycap category preview lifts matching caps without reflow and clears on hover All', async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('**/skills/headless-13.glb*',route=>route.abort());
  await page.goto('./#skills');
  const section=page.locator('#skills');
  await section.getByRole('button',{name:'All skills',exact:true}).click();
  const rail=section.locator('[data-kit-rail]');
  const surface=section.locator('[data-kit-surface]');
  const rag=surface.locator('[data-cap-id=rag]');
  const react=surface.locator('[data-cap-id=react]');
  const scale=(cap:typeof rag)=>cap.evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).a);
  const genAI=rail.getByRole('button',{name:'Gen AI',exact:true});
  await genAI.hover();
  await expect.poll(()=>scale(rag)).toBeCloseTo(1.1,1);
  await expect.poll(()=>scale(react)).toBeCloseTo(.93,1);
  await genAI.click();
  await page.mouse.move(10,10);
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(7);
  await rail.getByRole('button',{name:'All',exact:true}).hover();
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(0);
  await expect.poll(()=>scale(rag)).toBeCloseTo(1,1);
  await page.mouse.move(10,10);
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(7);
});

for (const theme of ['dark','light']) {
  test(`responsive matrix: both Skills views in ${theme} mode`, async ({ page }) => {
    await page.emulateMedia({colorScheme:theme as 'dark'|'light',reducedMotion:'reduce'});
    await page.route('**/skills/headless-13.glb*',route=>route.abort());
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      await section.getByRole('button',{name:'Core skills',exact:true}).click();
      await page.evaluate(() => document.querySelector('#skills')?.scrollIntoView({behavior:'instant',block:'start'}));
      const core=section.locator('[data-skill-rail]');
      await expect(core.locator('[data-skill-id]')).toHaveCount(10);
      const card=(await core.boundingBox())!;
      const artwork=(await section.locator('[data-skill-art]').boundingBox())!;
      if (width<1024) expect(card.y+card.height).toBeLessThanOrEqual(artwork.y+1);
      else expect(artwork.x+artwork.width).toBeLessThanOrEqual(card.x+1);
      if (width<400) {
        const visible = await core.locator('[data-skill-id]').evaluateAll(elements=>elements.filter(el=>{
          const r=el.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight;
        }).map(el=>el.getAttribute('data-skill-id')));
        for(const name of ['react','typescript','node-js','mongodb']) expect(visible).toContain(name);
      }
      await section.getByRole('button',{name:'All skills',exact:true}).click();
      const rail=section.locator('[data-kit-rail]');
      const surface=section.locator('[data-kit-surface]');
      await expect(rail.locator('[data-skill-id]')).toHaveCount(40);
      await expect(surface).toHaveAttribute('data-tidy','false');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      expect(await rail.locator('[data-skill-id]').evaluateAll(elements=>elements.every(el=>el.scrollWidth<=el.clientWidth+1))).toBe(true);
    }
  });
}

test.describe('without JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  test('Core names and complete static disclosure remain readable',async({page})=>{
    await page.goto('./#skills');
    const section=page.locator('#skills');
    await expect(section.locator('[data-skill-rail] [data-skill-id]')).toHaveCount(10);
    await section.locator('summary').click();
    await expect(section.locator('noscript details li')).toHaveCount(40);
    await expect(section.locator('noscript details')).toHaveAttribute('open','');
  });
});

test('keyboard focus and contrast pass axe in Skills in both themes and views', async({page,browserName})=>{
  test.skip(browserName!=='chromium','Run axe once on Chromium');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/skills/headless-13.glb*',route=>route.abort());
  for (const theme of ['dark','light']) {
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    await page.addScriptTag({path:axeScript});
    for (const view of ['Core skills','All skills']) {
      await section.getByRole('button',{name:view,exact:true}).click();
      const rail=section.locator(view==='Core skills'?'[data-skill-rail]':'[data-kit-rail]');
      await rail.getByRole('button',{name:'React',exact:true}).click();
      const violations=await page.evaluate(async()=>{
        const axe=(window as Window & {axe?:{run:(context:string,options:RunOptions)=>Promise<AxeResults>}}).axe!;
        return (await axe.run('#skills',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));
      });
      expect(violations,`${theme} ${view}`).toEqual([]);
    }
  }
});

test('Skills uses local focus cues instead of nested or full-surface outlines', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/skills/headless-13.glb*',route=>route.abort());
  for (const theme of ['dark','light'] as const) {
    await page.emulateMedia({colorScheme:theme});
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    const core=section.locator('[data-skill-rail]');
    await expect(core).toHaveCSS('border-top-width','0px');
    const react=core.getByRole('button',{name:'React',exact:true});
    await react.click();
    await expect(react).toHaveAttribute('aria-pressed','true');
    await expect(react).toHaveCSS('border-left-width','0px');
    expect(await react.evaluate(el=>getComputedStyle(el,'::before').content)).toBe('none');
    // Keyboard focus uses a compact solid dot and fill, without a perimeter or underline.
    const next=core.getByRole('button',{name:'Next.js',exact:true});
    await next.focus();
    await next.press('Space');
    await expect(next).toBeFocused();
    await expect(next).toHaveCSS('box-shadow','none');
    expect(await next.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('""');

    await section.getByRole('button',{name:'All skills',exact:true}).click();
    const rail=section.locator('[data-kit-rail]');
    const surface=section.locator('[data-kit-surface]');
    await expect(rail).toHaveCSS('border-top-width','0px');
    await rail.getByRole('button',{name:'Gen AI',exact:true}).click();
    const rag=surface.locator('[data-cap-id=rag]');
    await rag.click();
    await expect(rag).toHaveAttribute('aria-pressed','true');
    await expect(rag).toHaveCSS('outline-style','none');
    const face=rag.locator('[data-cap-face]');
    const shell=rag.locator('[data-cap-shell]');
    const light=rag.locator('[data-cap-underlight]');
    expect(await face.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none');
    await expect(face).toHaveCSS('border-top-width','0px');
    await expect(light).toHaveCSS('z-index','0');
    await expect(shell).toHaveCSS('z-index','1');
    const lightPlacement=await rag.evaluate(el=>{
      const diffuser=el.querySelector<HTMLElement>('[data-cap-underlight]')!;
      const skirt=el.querySelector<HTMLElement>('[data-cap-shell]')!;
      return {
        topInset:diffuser.offsetTop-skirt.offsetTop,
        bottomExtension:diffuser.offsetTop+diffuser.offsetHeight-skirt.offsetTop-skirt.offsetHeight,
      };
    });
    expect(lightPlacement.topInset).toBeGreaterThan(0);
    expect(lightPlacement.bottomExtension).toBeGreaterThan(2);
    await page.mouse.move(10,10);
    await expect(light).toHaveCSS('opacity','0.84');
    await expect(rag).toHaveCSS('outline-style','none');
    await expect(section.getByRole('button',{name:'Reset layout',exact:true})).toHaveCount(0);
    await rail.getByRole('button',{name:'RAG',exact:true}).click();
    await page.mouse.move(10,10);
    await expect(rag).toHaveAttribute('aria-pressed','false');
    await expect(light).toHaveCSS('opacity','0');

    await surface.press('3');
    await expect(surface).toBeFocused();
    await expect(surface).toHaveCSS('outline-style','none');
    await expect(section.locator('[data-keycap-kit] [data-surface-focus]')).toHaveCount(0);
    await rail.getByRole('button',{name:'Gen AI',exact:true}).click();
    await expect(section.locator('[data-keycap-kit] [data-surface-focus]')).toHaveCount(0);
  }
});

test('live MacBook preserves hardware, cache, direct inspection, typing, tilt and failure recovery', async ({page})=>{
  test.skip(process.env.TEST_SKILLS_WEBGL!=='1','Requires WebGL2 support');
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:900});
  let fetches=0;
  page.on('request',req=>{if(/skills\/headless-13\.glb/.test(req.url())) fetches+=1;});
  await page.addInitScript(()=>{
    const battery=Object.assign(new EventTarget(),{charging:false,level:.62});
    (window as Window & {__setBattery?:(c:boolean,l:number)=>void}).__setBattery=(c,l)=>{
      battery.charging=c; battery.level=l;
      battery.dispatchEvent(new Event('chargingchange'));
      battery.dispatchEvent(new Event('levelchange'));
    };
    Object.defineProperty(navigator,'getBattery',{configurable:true,value:()=>Promise.resolve(battery)});
  });
  await page.goto('./#skills');
  const skills=page.locator('#skills');
  const rail=skills.locator('[data-skill-rail]');
  const canvas=skills.locator('canvas');
  const stage=skills.locator('[data-skill-stage]');
  await expect(skills.locator('[data-ready=true] canvas')).toBeVisible({timeout:25000});
  const beforeSwitch=fetches;
  await skills.getByRole('button',{name:'All skills',exact:true}).click();
  await skills.getByRole('button',{name:'Core skills',exact:true}).click();
  await expect(canvas).toBeVisible();
  expect(fetches).toBe(beforeSwitch);

  await expect(stage).toHaveAttribute('data-magsafe','off');
  const setBattery=(c:boolean,l:number)=>page.evaluate(([charging,level])=>{
    (window as Window & {__setBattery?:(c:boolean,l:number)=>void}).__setBattery?.(Boolean(charging),Number(level));
  },[c,l]);
  await setBattery(true,.62);
  await expect(stage).toHaveAttribute('data-magsafe','charging');
  await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'CapsLock',key:'CapsLock',modifierCapsLock:true})));
  await expect(stage).toHaveAttribute('data-caps-lock','true');
  await setBattery(true,1);
  await expect(stage).toHaveAttribute('data-magsafe','charged');
  await setBattery(false,.5);
  await expect(stage).toHaveAttribute('data-magsafe','off');
  await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'CapsLock',key:'CapsLock',modifierCapsLock:false})));
  await expect(stage).toHaveAttribute('data-caps-lock','false');

  const react=rail.getByRole('button',{name:'React',exact:true});
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);
  const pinned=await canvas.screenshot();
  await react.click();
  await page.mouse.move(10,10);
  const unpinned=await canvas.screenshot();
  expect(pinned.equals(unpinned)).toBe(false);

  // Locate a physically mounted key via the linked hover state, then click the same coordinate.
  await canvas.scrollIntoViewIfNeeded();
  const bounds=(await canvas.boundingBox())!;
  let hit:string|null=null;
  for (const y of [.31,.35,.40,.45]) {
    for (const x of [.4,.44,.48,.52,.56,.60]) {
      await page.mouse.move(bounds.x+bounds.width*x,bounds.y+bounds.height*y);
      hit=await rail.locator('[data-skill-id][data-active=true]').first().getAttribute('data-skill-id',{timeout:300}).catch(()=>null);
      if(hit) break;
    }
    if(hit) break;
  }
  expect(hit,'a branded physical key must be raycastable').toBeTruthy();
  await page.mouse.down(); await page.mouse.up();
  await expect(rail.locator(`[data-skill-id="${hit}"]`)).toHaveAttribute('aria-pressed','true');
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);

  await skills.getByRole('button',{name:'Try typing',exact:true}).click();
  await expect(canvas).toHaveCSS('outline-style','none');
  await expect(skills.locator('[data-sky-typed]')).toHaveCSS('border-top-width','1px');
  await expect(skills.getByRole('button',{name:'Close typing',exact:true})).toBeVisible();
  await page.keyboard.type('headless');
  await expect(skills.locator('[data-sky-typed]')).toHaveText('headless');
  await page.keyboard.press('Enter');
  await expect(skills.locator('[data-sky-sent]')).toContainText('0% screen');
  await page.keyboard.type('hello');
  await page.keyboard.press('Enter');
  await expect(skills.locator('[data-sky-sent]')).toHaveCount(1);
  await expect(skills.locator('[data-sky-sent]')).toHaveText('hello');
  await expect(skills.locator('[data-sky-departing]')).toHaveCount(0);
  await skills.getByRole('button',{name:'Close typing',exact:true}).click();
  await expect(skills.locator('[data-sky-hud]')).toHaveCount(0);
  await skills.getByRole('button',{name:'Try typing',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);
  await expect(skills.getByRole('button',{name:'Try typing',exact:true})).toBeFocused();
  await expect(skills.getByRole('button',{name:'Try typing',exact:true})).toHaveCSS('box-shadow','none');
  await expect(rail.locator(`[data-skill-id="${hit}"]`)).toHaveAttribute('aria-pressed','true');
  await canvas.focus();
  const beforeTilt=await canvas.screenshot();
  await canvas.press('ArrowRight');
  await expect(canvas).toHaveCSS('outline-style','none');
  await expect(skills.locator('[data-skill-art] [data-surface-focus]')).toHaveCount(0);
  await expect(skills.getByRole('button',{name:'Reset view',exact:true})).toBeVisible();
  const tilted=await canvas.screenshot();
  expect(tilted.equals(beforeTilt)).toBe(false);
  const pixels=await sharp(tilted).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height,channels}=pixels.info;
  const pixel=(x:number,y:number)=>[...pixels.data.subarray((y*width+x)*channels,(y*width+x)*channels+3)];
  const corner=pixel(0,0);
  let delta=0;
  for(let x=0;x<width;x+=2) for(const y of [0,height-1]) delta=Math.max(delta,...pixel(x,y).map((v,i)=>Math.abs(v-corner[i])));
  for(let y=0;y<height;y+=2) for(const x of [0,width-1]) delta=Math.max(delta,...pixel(x,y).map((v,i)=>Math.abs(v-corner[i])));
  expect(delta,'tilted model remains inside the canvas').toBeLessThan(12);
  await skills.getByRole('button',{name:'Reset view',exact:true}).click();
  await expect(rail.locator(`[data-skill-id="${hit}"]`)).toHaveAttribute('aria-pressed','true');
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await expect.poll(async()=> (await canvas.screenshot()).equals(beforeTilt)).toBe(false);
  await canvas.dispatchEvent('webglcontextlost');
  await expect(skills.getByRole('button',{name:'Retry 3D'})).toBeVisible();
  await expect(rail.locator('[data-skill-id]')).toHaveCount(10);
});
