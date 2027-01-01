const { test, expect } = require('@playwright/test');
async function pngFixture(page, width=1200, height=800) {
  const data = await page.evaluate(({width,height}) => {
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const x=c.getContext('2d');x.clearRect(0,0,width,height);
    x.fillStyle='rgba(220,30,50,1)';x.fillRect(100,100,Math.min(180,width-100),Math.min(180,height-100));
    return c.toDataURL('image/png').split(',')[1];
  },{width,height});
  return {name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')};
}
test.beforeEach(async ({page}, testInfo) => {
  await page.goto('/');
  const title=testInfo.title.toLowerCase();
  if (title.includes('homepage') || title.includes('launcher') || title.includes('tool tiles') || title.includes('browser history') || title.includes('business assistant')) return;
  const target = title.includes('finance') ? 'finance-planner' :
    title.includes('pdf') || title.includes('images to pdf') ? 'pdf-studio' :
    title.includes('signature') || title.includes('mobile layout') ? 'signature-studio' :
    title.includes('application') || title.includes('europe') || title.includes('european') ||
    title.includes('visa') || title.includes('asean') || title.includes('australia') ||
    title.includes('disclaimer') ? 'application-guide' : 'photo-resizer';
  await page.locator('.tool-tile').evaluateAll((tiles,id) => {
    const tile=tiles.find(el=>el.getAttribute('href')==='#'+id);
    tile?.click();
  },target);
});
test('homepage presents four workspaces with document tools grouped together', async ({page}) => {
  const docs=page.locator('.tool-category-documents .tool-tile');
  await expect(docs).toHaveCount(4);
  await expect(docs.nth(0)).toHaveAttribute('href','#application-guide');
  await expect(docs.nth(1)).toHaveAttribute('href','#photo-resizer');
  await expect(docs.nth(2)).toHaveAttribute('href','#signature-studio');
  await expect(docs.nth(3)).toHaveAttribute('href','#pdf-studio');
  await expect(page.locator('.tool-category-feature.tile-business')).toHaveAttribute('href','#business-assistant');
  await expect(page.locator('.tool-category-feature.tile-finance')).toHaveAttribute('href','#finance-planner');
  await expect(page.locator('.tool-category-feature.tile-creator')).toHaveAttribute('href','./creator-studio.html');
  await expect(page.locator('.tool-category-feature.tile-creator')).toBeVisible();
  await expect(page.locator('.tool-hub')).toBeVisible();
  const radius=await docs.nth(0).evaluate(el=>getComputedStyle(el).borderRadius);
  expect(radius).not.toBe('0px');
});
test('Europe country photo profiles show country-specific physical requirements', async ({page}) => {
  await page.locator('#application-profile').selectOption('germany-schengen-india');
  await expect(page.locator('#application-details')).toContainText('35 mm wide × 45 mm high');
  await expect(page.locator('#application-details')).toContainText('Chennai');
  await page.locator('#application-profile').selectOption('france-schengen-india');
  await expect(page.locator('#application-details')).toContainText('32–36 mm');
  await expect(page.locator('#application-details')).toContainText('white is not permitted');
  await page.locator('#application-profile').selectOption('netherlands-schengen-india');
  await expect(page.locator('#application-details')).toContainText('35 mm wide × 45 mm high');
  await page.locator('#application-profile').selectOption('belgium-schengen-india');
  await expect(page.locator('#application-details')).toContainText('does not clearly state a fixed height');
});
test('European visa catalogue covers country-specific dimensions and exceptions', async ({page}) => {
  const checks=[
    ['switzerland-schengen-india','35–40 mm in width'],
    ['italy-schengen-india','35 mm wide × 45 mm high'],
    ['croatia-schengen-india','35 mm wide × 45 mm high'],
    ['portugal-schengen-india','35–40 mm in width'],
    ['spain-schengen-india','35 mm wide × 45 mm high'],
    ['greece-schengen-india','3.5 cm wide × 4 cm high'],
    ['austria-schengen-india','35–45 mm in width']
  ];
  for(const [value,expected] of checks){
    await page.locator('#application-profile').selectOption(value);
    await expect(page.locator('#application-details')).toContainText(expected);
  }
});
test('selecting every listed application renders its matching country or authority details', async ({page}) => {
  const select=page.locator('#application-profile');
  const options=await select.locator('option').evaluateAll(os=>os.map(o=>o.value).filter(Boolean));
  for(const value of options){await select.selectOption(value);await expect(page.locator('#application-details')).toBeVisible();await expect(page.locator('#application-details')).not.toContainText('Select an application to view its requirements.');await expect(page.locator('#application-details h2')).not.toBeEmpty();await expect(page.locator('#application-details a')).toContainText('official instructions');}
});
test('dimension labels update when user switches between pixels and physical units', async ({page}) => {
  const widthLabel=page.locator('#width-unit-label');
  const heightLabel=page.locator('#height-unit-label');
  await expect(widthLabel).toContainText('pixels');
  await expect(heightLabel).toContainText('pixels');
  await page.locator('#dimension-unit').selectOption('mm');
  await expect(widthLabel).toContainText('millimetres');
  await expect(heightLabel).toContainText('millimetres');
  await page.locator('#dimension-unit').selectOption('in');
  await expect(widthLabel).toContainText('inches');
  await expect(heightLabel).toContainText('inches');
});
test('application guide shows source-backed UPSC requirements', async ({page}) => {
  await expect(page.locator('#application-details')).toContainText('20 KB');
  await expect(page.locator('#application-details')).toContainText('300 KB');
  await expect(page.locator('#application-details a')).toHaveAttribute('href', /upsconline\.gov\.in/);
  await page.locator('#application-profile').selectOption('ssc-cgl-2026');
  await expect(page.locator('#application-details')).toContainText('Live photo captured');
  await expect(page.locator('#application-details')).toContainText('10–20 KB');
});
test('visa profiles distinguish digital upload from printed photo requirements', async ({page}) => {
  await page.locator('#application-profile').selectOption('us-ds160');
  await expect(page.locator('#application-details')).toContainText('600 × 600 px');
  await expect(page.locator('#application-details')).toContainText('240 KB');
  await page.locator('#application-profile').selectOption('canada-trv');
  await expect(page.locator('#application-details')).toContainText('printed photo');
});
test('custom physical dimensions convert to pixels at selected PPI', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await page.locator('#dimension-unit').selectOption('mm');
  await page.locator('#width').fill('51'); await page.locator('#height').fill('51');
  await page.locator('#dpi').fill('300'); await page.locator('#process').click();
  await expect(page.locator('#dims')).toHaveText('602 × 602 px');
});
test('one entered dimension preserves original aspect ratio', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await expect(page.locator('#process')).toBeEnabled();
  await page.locator('#width').fill('600');
  await page.locator('#height').fill('');
  await page.locator('#process').click();
  await expect(page.locator('#dims')).toHaveText('600 × 400 px');
});
test('transparent PNG converted to JPEG has white background', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await page.locator('#format').selectOption('image/jpeg');
  await page.locator('#process').click();
  await expect(page.locator('#outformat')).toHaveText('JPEG');
  const pixel=await page.locator('#preview').evaluate(img=>{
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const x=c.getContext('2d');x.drawImage(img,0,0);return Array.from(x.getImageData(5,5,1,1).data);
  });
  expect(pixel[0]).toBeGreaterThan(245);expect(pixel[1]).toBeGreaterThan(245);expect(pixel[2]).toBeGreaterThan(245);
});
test('compression respects a feasible maximum size', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page,800,600));
  await page.locator('#width').fill('800');await page.locator('#height').fill('600');
  await page.locator('#format').selectOption('image/jpeg');await page.locator('#maxkb').fill('40');
  await page.locator('#process').click();
  await expect(page.locator('#download')).toBeEnabled();
  const sizeText=await page.locator('#size').innerText();
  const bytes=await page.locator('#preview').evaluate(async img=>{
    const response=await fetch(img.src);return (await response.blob()).size;
  });
  expect(bytes).toBeLessThanOrEqual(40*1024);
  expect(sizeText).toContain('KB');
});
test('excessive output pixel count is rejected before canvas allocation', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await page.locator('#width').fill('12000');await page.locator('#height').fill('12000');
  await page.locator('#process').click();
  await expect(page.locator('#message')).toContainText('maximum 20 megapixels');
  await expect(page.locator('#download')).toBeDisabled();
});
test('invalid size limit is reported without a download', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await page.locator('#maxkb').fill('2');await page.locator('#process').click();
  await expect(page.locator('#message')).toContainText('between 5 and 20,000 KB');
  await expect(page.locator('#download')).toBeDisabled();
});
test('signature can be drawn, trimmed and downloaded', async ({page}) => {
  const pad=page.locator('#signature-pad');
  await pad.scrollIntoViewIfNeeded();
  const box=await pad.boundingBox();
  await page.mouse.move(box.x+box.width*.2,box.y+box.height*.5);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.45,box.y+box.height*.35,{steps:20});
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.55,{steps:20});
  await page.mouse.up();
  await page.locator('#signature-prepare').click();
  await expect(page.locator('#signature-preview')).toBeVisible();
  await expect(page.locator('#signature-download')).toBeEnabled();
  await expect(page.locator('#signature-dims')).toHaveText('600 × 200 px');
});
test('signature studio rejects an empty pad', async ({page}) => {
  await page.locator('#signature-prepare').click();
  await expect(page.locator('#signature-message')).toContainText('Draw or import a signature first');
  await expect(page.locator('#signature-download')).toBeDisabled();
});
test('signature clear resets the drawing pad', async ({page}) => {
  const pad=page.locator('#signature-pad'); await pad.scrollIntoViewIfNeeded(); const box=await pad.boundingBox();
  await page.mouse.move(box.x+40,box.y+40);await page.mouse.down();await page.mouse.move(box.x+100,box.y+80);await page.mouse.up();
  await page.locator('#signature-clear').click();
  await page.locator('#signature-prepare').click();
  await expect(page.locator('#signature-message')).toContainText('Draw or import a signature first');
});

test('mobile layout fits viewport and signature canvas remains touch-ready', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'Mobile Chrome');
  await page.goto('/');
  await page.locator('.tool-tile.tile-signature').click();
  const layout = await page.evaluate(() => {
    const pad = document.querySelector('#signature-pad');
    const panel = document.querySelector('#signature-studio .signature-grid');
    return {
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      padWidth: pad.getBoundingClientRect().width,
      touchAction: getComputedStyle(pad).touchAction,
      columns: getComputedStyle(panel).gridTemplateColumns
    };
  });
  expect(layout.document).toBeLessThanOrEqual(layout.viewport + 1);
  expect(layout.padWidth).toBeGreaterThan(250);
  expect(layout.touchAction).toBe('none');
  expect(layout.columns.trim().split(/\\s+/)).toHaveLength(1);
});

test('document preparation disclaimer is visible and non-certifying', async ({page}) => {
  await expect(page.locator('#document-disclaimer')).toContainText('does not guarantee acceptance');
  await expect(page.locator('#document-disclaimer')).toContainText('not affiliated');
  await expect(page.locator('#document-disclaimer')).toContainText('processed locally');
});

test('changing photo output settings invalidates the previous download', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await page.locator('#process').click();
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#format').selectOption('image/jpeg');
  await expect(page.locator('#download')).toBeDisabled();
  await expect(page.locator('#preview')).toBeHidden();
});

test('changing signature output settings invalidates the previous download', async ({page}) => {
  const pad=page.locator('#signature-pad');
  await pad.scrollIntoViewIfNeeded();
  const box=await pad.boundingBox();
  await page.mouse.move(box.x+box.width*.2,box.y+box.height*.5);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.4,{steps:8});
  await page.mouse.up();
  await page.locator('#signature-prepare').click();
  await expect(page.locator('#signature-download')).toBeEnabled();
  await page.locator('#signature-width').fill('700');
  await expect(page.locator('#signature-download')).toBeDisabled();
  await expect(page.locator('#signature-preview')).toBeHidden();
});

test('Europe guidance avoids claiming one universal Schengen digital specification', async ({page}) => {
  await page.locator('#application-profile').selectOption('schengen-general');
  await expect(page.locator('#application-details')).toContainText('ICAO standards');
  await expect(page.locator('#application-details')).toContainText('no single Schengen photo-upload preset');
  await page.locator('#application-profile').selectOption('netherlands-schengen-india');
  await expect(page.locator('#application-details')).toContainText('35 × 45 mm');
  await expect(page.locator('#application-details a')).toHaveAttribute('href', /netherlandsworldwide\.nl/);
});

test('ASEAN profiles display official requirements without invented upload limits', async ({page}) => {
  const profiles = [
    ['singapore-visa','400 × 514 pixels'],
    ['malaysia-evisa','35 mm wide × 50 mm high'],
    ['thailand-evisa','maximum 3 MB'],
    ['vietnam-evisa','look straight ahead without glasses'],
    ['myanmar-evisa','4.6 cm × 3.8 cm']
  ];
  for (const [id,expected] of profiles) {
    await page.locator('#application-profile').selectOption(id);
    await expect(page.locator('#application-details')).toContainText(expected);
    await expect(page.locator('#application-details a')).toBeVisible();
  }
});

test('Australia visa guidance warns against digitally altering evidence photos', async ({page}) => {
  await page.locator('#application-profile').selectOption('australia-visa');
  await expect(page.locator('#application-details')).toContainText('unaltered');
  await expect(page.locator('#application-details')).toContainText('Do not use this Studio to resize');
  await expect(page.locator('#application-details a')).toHaveAttribute('href', /immi\.homeaffairs\.gov\.au/);
});

async function pdfFixture(page, labels=['Page one','Page two']) {
  const base64=await page.evaluate(async labels=>{
    const doc=await PDFLib.PDFDocument.create();
    for(const label of labels){const p=doc.addPage([300,400]);p.drawText(label,{x:30,y:350});}
    const bytes=await doc.save();let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return btoa(binary);
  },labels);
  return {name:'fixture.pdf',mimeType:'application/pdf',buffer:Buffer.from(base64,'base64')};
}
test('PDF Studio library loads and merge combines multiple PDFs locally', async ({page}) => {
  await expect.poll(()=>page.evaluate(()=>!!window.PDFLib)).toBe(true);
  await page.locator('#pdf-merge-files').setInputFiles([
    await pdfFixture(page,['First']),
    {...await pdfFixture(page,['Second','Third']),name:'second.pdf'}
  ]);
  await expect(page.locator('#pdf-merge-run')).toBeEnabled();
  await page.locator('#pdf-merge-run').click();
  await expect(page.locator('#pdf-merge-status')).toContainText('3 pages');
  await expect(page.locator('#pdf-merge-status')).toContainText('Download started');
});
test('PDF page extraction validates ranges and exports selected pages', async ({page}) => {
  await page.locator('#pdf-edit-file').setInputFiles(await pdfFixture(page,['One','Two','Three']));
  await expect(page.locator('#pdf-edit-meta')).toContainText('3 pages');
  await page.locator('#pdf-page-range').fill('1, 3');
  await page.locator('#pdf-extract-run').click();
  await expect(page.locator('#pdf-edit-status')).toContainText('Extracted 2 page(s)');
  await page.locator('#pdf-page-range').fill('1-9');
  await page.locator('#pdf-extract-run').click();
  await expect(page.locator('#pdf-edit-status')).toContainText('between 1 and 3');
});
test('PDF rotate applies requested rotation to every page', async ({page}) => {
  await page.locator('#pdf-edit-file').setInputFiles(await pdfFixture(page,['One','Two']));
  await page.locator('#pdf-rotate-angle').selectOption('90');
  await page.locator('#pdf-rotate-run').click();
  await expect(page.locator('#pdf-edit-status')).toContainText('Rotated all 2 pages by 90°');
});
test('images to PDF creates one page per image', async ({page}) => {
  const img=await pngFixture(page,200,100);
  await page.locator('#pdf-image-files').setInputFiles([{...img,name:'one.png'},{...img,name:'two.png'}]);
  await expect(page.locator('#pdf-images-run')).toBeEnabled();
  await page.locator('#pdf-images-run').click();
  await expect(page.locator('#pdf-image-status')).toContainText('Created a 2-page PDF');
});

test('images to PDF enforces a combined decoded-pixel safety limit', async ({page}) => {
  await page.locator('#pdf-image-files').setInputFiles([
    await pngFixture(page,200,100),
    {...await pngFixture(page,200,100),name:'second.png'}
  ]);
  await page.evaluate(() => {
    let index=0;
    window.createImageBitmap=async()=>({width:index++===0?4000:3000,height:10000,close(){}});
  });
  await page.locator('#pdf-images-run').click();
  await expect(page.locator('#pdf-image-status')).toContainText('60-megapixel combined safety limit');
});

test('PDF re-save reports the actual size and does not promise compression', async ({page}) => {
  await page.locator('#pdf-opt-file').setInputFiles(await pdfFixture(page,['A small test PDF']));
  await expect(page.locator('#pdf-opt-meta')).toContainText('1 pages');
  await page.locator('#pdf-opt-run').click();
  await expect(page.locator('#pdf-opt-status')).toContainText('Embedded images are not recompressed');
  await expect(page.locator('#pdf-opt-status')).toContainText('Output');
});
test('PDF Studio enforces per-file size limit before parsing', async ({page}) => {
  await page.locator('#pdf-edit-file').setInputFiles({name:'large.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(26*1024*1024)});
  await expect(page.locator('#pdf-edit-status')).toContainText('no larger than 25 MB');
  await expect(page.locator('#pdf-extract-run')).toBeDisabled();
});

test('PDF raster compression requires informed consent and reports actual size', async ({page}) => {
  await expect.poll(()=>page.evaluate(()=>!!window.pdfjsLib)).toBe(true);
  await page.locator('#pdf-compress-file').setInputFiles(await pdfFixture(page,['Searchable source text','Second page']));
  await expect(page.locator('#pdf-compress-run')).toBeDisabled();
  await page.locator('#pdf-compress-confirm').check();
  await expect(page.locator('#pdf-compress-run')).toBeEnabled();
  await page.locator('#pdf-compress-run').click();
  await expect(page.locator('#pdf-compress-status')).toContainText('Created 2 rasterised pages', {timeout:15000});
  await expect(page.locator('#pdf-compress-status')).toContainText('Original:');
  await expect(page.locator('#pdf-compress-status')).toContainText('searchable text');
  const statusText=await page.locator('#pdf-compress-status').innerText();
  if(statusText.includes('not downloaded because it is not smaller')) await expect(page.locator('#pdf-compress-status')).toContainText('Try a lower resolution');
  else await expect(page.locator('#pdf-compress-status')).toContainText('Download started');
});

test('tool tiles open focused views and Back returns home', async ({page}) => {
  await page.locator('.tool-tile.tile-photo').click();
  await expect(page.locator('#photo-resizer')).toBeVisible();
  await expect(page.locator('#signature-studio')).toBeHidden();
  await expect(page.locator('#workspace-back')).toBeVisible();
  await page.locator('#workspace-back').click();
  await expect(page.locator('.tool-hub')).toBeVisible();
  await expect(page.locator('#photo-resizer')).toBeHidden();
});
test('browser history back returns from a tool view to the tile launcher', async ({page}) => {
  await page.locator('.tool-tile.tile-pdf').click();
  await expect(page.locator('#pdf-studio')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.tool-hub')).toBeVisible();
  await expect(page.locator('#pdf-studio')).toBeHidden();
});

test('Business Assistant adds invoice items and calculates intra-state GST', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-seller').fill('Example Services');
  await page.locator('#biz-customer').fill('Customer One');
  await page.locator('#biz-items input[data-field="description"]').first().fill('Consulting');
  await page.locator('#biz-items input[data-field="quantity"]').first().fill('2');
  await page.locator('#biz-items input[data-field="rate"]').first().fill('1000');
  await page.locator('#biz-items input[data-field="gst"]').first().fill('18');
  await expect(page.locator('#biz-subtotal')).toHaveText('₹2,000.00');
  await expect(page.locator('#biz-cgst')).toHaveText('₹180.00');
  await expect(page.locator('#biz-sgst')).toHaveText('₹180.00');
  await expect(page.locator('#biz-total')).toHaveText('₹2,360.00');
});
test('Business Assistant calculates interstate IGST and discount', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-items input[data-field="rate"]').first().fill('1000');
  await page.locator('#biz-items input[data-field="gst"]').first().fill('18');
  await page.locator('#biz-discount').fill('10');
  await page.locator('#biz-tax-mode').selectOption('inter');
  await expect(page.locator('#biz-taxable')).toHaveText('₹900.00');
  await expect(page.locator('#biz-igst')).toHaveText('₹162.00');
  await expect(page.locator('#biz-total')).toHaveText('₹1,062.00');
  await expect(page.locator('#biz-cgst-row')).toBeHidden();
});
test('Business Assistant supports adding and removing line items', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-add-item').click();
  await expect(page.locator('#biz-items .business-item')).toHaveCount(2);
  await expect(page.locator('#biz-items .business-item')).toHaveCount(2);
  await expect(page.locator('#biz-items .business-remove')).toHaveCount(2);
  const removeButton = page.locator('#biz-items .business-remove').nth(1);
  await removeButton.scrollIntoViewIfNeeded();
  const removeDebug = await removeButton.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
      scroll: { x: window.scrollX, y: window.scrollY },
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      visible: rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden',
      style: { display: style.display, visibility: style.visibility, pointerEvents: style.pointerEvents, position: style.position, zIndex: style.zIndex },
      hitTarget: hit ? { tag: hit.tagName, id: hit.id, className: String(hit.className), ariaLabel: hit.getAttribute('aria-label') } : null,
      ancestors: (() => { const out=[]; let node=button; for(let i=0;node&&i<7;i++,node=node.parentElement){const r=node.getBoundingClientRect(),s=getComputedStyle(node);out.push({tag:node.tagName,id:node.id,className:String(node.className),x:r.x,width:r.width,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,display:s.display,minWidth:s.minWidth,widthStyle:s.width,gridTemplateColumns:s.gridTemplateColumns});} return out; })()
    };
  });
  console.log('[business-remove-mobile-diagnostic]', JSON.stringify(removeDebug));
  expect(removeDebug.rect.x).toBeGreaterThanOrEqual(0);
  expect(removeDebug.rect.x + removeDebug.rect.width).toBeLessThanOrEqual(removeDebug.viewport.width + 1);
  await removeButton.click();
  await expect(page.locator('#biz-items .business-item')).toHaveCount(1);
});
test('Business Assistant validates required parties and prevents invalid numbers', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-print').click();
  await expect(page.locator('#biz-status')).toContainText('Enter your business name and customer name');
  await page.locator('#biz-seller').fill('Example');
  await page.locator('#biz-customer').fill('Customer');
  await page.locator('#biz-items input[data-field="quantity"]').first().fill('-2');
  await page.locator('#biz-print').click();
  await expect(page.locator('#biz-status')).toContainText('valid quantity, unit price and GST rate');
});

test('Business Assistant supports mixed GST rates and HSN/SAC details', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-items input[data-field="description"]').first().fill('Consulting');
  await page.locator('#biz-items input[data-field="hsn"]').first().fill('9983');
  await page.locator('#biz-items input[data-field="rate"]').first().fill('1000');
  await page.locator('#biz-items input[data-field="gst"]').first().fill('18');
  await page.locator('#biz-add-item').click();
  const second=page.locator('#biz-items .business-item').nth(1);
  await second.locator('[data-field="description"]').fill('Printed material');
  await second.locator('[data-field="hsn"]').fill('4901');
  await second.locator('[data-field="rate"]').fill('500');
  await second.locator('[data-field="gst"]').fill('5');
  await expect(page.locator('#biz-tax-total')).toHaveText('₹205.00');
  await expect(page.locator('#biz-preview-rows')).toContainText('₹1,000.00');
  await expect(page.locator('#biz-preview-rows')).toContainText('₹180.00');
  await expect(page.locator('#biz-preview-rows')).toContainText('₹1,180.00');
  await expect(page.locator('#biz-total')).toHaveText('₹1,705.00');
  await expect(page.locator('#biz-preview-rows')).toContainText('9983');
  await expect(page.locator('#biz-preview-rows')).toContainText('4901');
});

test('Business Assistant quotation preview uses quotation title and valid-until date', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-document-type').selectOption('Quotation');
  await page.locator('#biz-document-number').fill('QT-2026-014');
  await page.locator('#biz-due-date').fill('2027-01-15');
  await expect(page.locator('#biz-preview-type')).toHaveText('QUOTATION');
  await expect(page.locator('#biz-preview-number')).toHaveText('QT-2026-014');
  await expect(page.locator('#biz-preview-due')).toContainText('Valid until: 2027-01-15');
});
test('Business Assistant supports no-GST treatment without adding tax', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-items input[data-field="rate"]').first().fill('1250');
  await page.locator('#biz-tax-mode').selectOption('none');
  await expect(page.locator('#biz-tax-total')).toHaveText('₹0.00');
  await expect(page.locator('#biz-total')).toHaveText('₹1,250.00');
  await expect(page.locator('#biz-cgst-row')).toBeHidden();
  await expect(page.locator('#biz-sgst-row')).toBeHidden();
  await expect(page.locator('#biz-igst-row')).toBeHidden();
});

test('Personal Finance Planner records update dashboard totals and persist locally', async ({page}) => {
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await expect(page.locator('#finance-planner')).toBeVisible();
  await expect(page.locator('#finance-net-worth')).toContainText('₹0');
  const add=async(type,name,amount)=>{
    await page.locator('#finance-type').selectOption(type);
    await page.locator('#finance-name').fill(name);
    await page.locator('#finance-amount').fill(String(amount));
    await page.locator('#finance-record-form button[type="submit"]').click();
  };
  await add('income','Salary',100000);
  await add('expense','Monthly expenses',40000);
  await add('asset','Savings',500000);
  await add('liability','Loan balance',100000);
  await expect(page.locator('#finance-net-worth')).toContainText('₹4,00,000');
  await expect(page.locator('#finance-income')).toContainText('₹1,00,000');
  await expect(page.locator('#finance-expenses')).toContainText('₹40,000');
  await expect(page.locator('#finance-surplus')).toContainText('₹60,000');
  await expect(page.locator('#finance-savings-rate')).toContainText('60.0%');
  await page.reload();
  await expect(page.locator('#finance-record-count')).toContainText('4 records');
  await expect(page.locator('#finance-net-worth')).toContainText('₹4,00,000');
});
test('Finance Planner stores genuine net-worth snapshots and round-trips them in v5 backup', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await page.locator('#finance-type').selectOption('asset');
  await page.locator('#finance-name').fill('Savings account');
  await page.locator('#finance-amount').fill('250000');
  await page.locator('#finance-record-form button[type="submit"]').click();
  await page.locator('.finance-nav a[href="#finance-overview"]').click();
  await page.locator('#finance-save-snapshot').click();
  await expect(page.locator('#finance-snapshot-count')).toHaveText('1 saved snapshots');
  await expect(page.locator('#finance-snapshot-list')).toContainText('₹2,50,000');
  const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('everyday-utility-finance-v1')));
  expect(saved.version).toBe(6);
  expect(saved.snapshots).toHaveLength(1);
  await page.locator('.finance-nav a[href="#finance-data"]').click();
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#finance-export').click();
  const download=await downloadPromise;
  const path=await download.path();
  const fs=require('fs');
  const backup=JSON.parse(fs.readFileSync(path,'utf8'));
  expect(backup.snapshots).toHaveLength(1);
  await page.reload();
  await expect(page.locator('#finance-snapshot-count')).toHaveText('1 saved snapshots');
});
test('Finance Planner edits recurring cash-flow records in place', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await page.locator('#finance-name').fill('Salary');
  await page.locator('#finance-amount').fill('90000');
  await page.locator('#finance-repeat').selectOption('monthly');
  await page.locator('#finance-record-form button[type="submit"]').click();
  await page.getByRole('button',{name:'Edit record Salary'}).click();
  await page.locator('#finance-amount').fill('95000');
  await page.locator('#finance-record-submit').click();
  await expect(page.locator('#finance-record-count')).toHaveText('1 records');
  await expect(page.locator('#finance-income')).toContainText('₹95,000');
  await expect(page.locator('#finance-record-list')).toContainText('monthly');
  await page.reload();
  await expect(page.locator('#finance-record-list')).toContainText('₹95,000');
});
test('Finance Planner can edit investment holding valuations and property details without duplicating entries', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('Index fund');
  await page.locator('#holding-invested').fill('100000');
  await page.locator('#holding-current').fill('110000');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await page.getByRole('button',{name:'Edit holding Index fund'}).click();
  await page.locator('#holding-current').fill('125000');
  await page.locator('#holding-submit').click();
  await expect(page.locator('#finance-holding-count')).toHaveText('1 holdings');
  await expect(page.locator('#finance-holding-list')).toContainText('₹1,25,000');
  await expect(page.locator('#finance-net-worth')).toContainText('₹1,25,000');
  await page.locator('.finance-nav a[href="#finance-properties"]').click();
  await page.locator('#property-name').fill('Rental home');
  await page.locator('#property-cost').fill('4000000');
  await page.locator('#property-value').fill('4500000');
  await page.locator('#property-rent').fill('20000');
  await page.locator('#finance-property-form button[type="submit"]').click();
  await page.getByRole('button',{name:'Edit property Rental home'}).click();
  await page.locator('#property-value').fill('4800000');
  await page.locator('#property-rent').fill('22000');
  await page.locator('#property-submit').click();
  await expect(page.locator('#finance-property-count')).toHaveText('1 properties');
  await expect(page.locator('#finance-property-list')).toContainText('₹48,00,000');
  await expect(page.locator('#finance-income')).toContainText('₹22,000');
  await page.reload();
  await expect(page.locator('#finance-property-list')).toContainText('₹48,00,000');
  await expect(page.locator('#finance-holding-list')).toContainText('₹1,25,000');
});
test('Finance Planner includes property rent and owner expenses in monthly cash flow without changing property net worth', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-properties"]').click();
  await page.locator('#property-name').fill('Rental apartment');
  await page.locator('#property-cost').fill('5000000');
  await page.locator('#property-value').fill('6000000');
  await page.locator('#property-rent').fill('25000');
  await page.locator('#property-expenses').fill('5000');
  await page.locator('#property-outstanding').fill('1000000');
  await page.locator('#finance-property-form button[type="submit"]').click();
  await expect(page.locator('#finance-income')).toContainText('₹25,000');
  await expect(page.locator('#finance-expenses')).toContainText('₹5,000');
  await expect(page.locator('#finance-surplus')).toContainText('₹20,000');
  await expect(page.locator('#finance-net-worth')).toContainText('₹50,00,000');
  await expect(page.locator('#finance-breakdown')).toContainText('Rental income');
  await expect(page.locator('#finance-breakdown')).toContainText('Property operating expenses');
});
test('Personal Finance Planner simulator responds to changed assumptions', async ({page}) => {
  await page.locator('.finance-nav a[href="#finance-simulator"]').click();
  const result=page.locator('#finance-future-value');
  const initial=await result.textContent();
  await page.locator('#finance-years').fill('15');
  await expect(result).not.toHaveText(initial);
  await expect(page.locator('#finance-projection-note')).toContainText('15 years');
});
test('Personal Finance Planner remains within a mobile viewport', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'Mobile Chrome');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
  expect(overflow).toBe(false);
});

test('Personal Finance Planner includes recurring monthly income in the current cash-flow summary', async ({page}) => {
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);
  const startDate=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  await page.locator('#finance-type').selectOption('income');
  await page.locator('#finance-name').fill('Salary');
  await page.locator('#finance-amount').fill('80000');
  await page.locator('#finance-date').fill(startDate);
  await page.locator('#finance-repeat').selectOption('monthly');
  await page.locator('#finance-record-form button[type="submit"]').click();
  await expect(page.locator('#finance-income')).toContainText('₹80,000');
  await expect(page.locator('#finance-record-list')).toContainText('monthly');
});

test('Business Assistant saves and restores a draft locally', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-draft-name').fill('April service quotation');
  await page.locator('#biz-document-type').selectOption('Quotation');
  await page.locator('#biz-document-number').fill('QT-APR-01');
  await page.locator('#biz-seller').fill('Example Studio');
  await page.locator('#biz-customer').fill('Customer A');
  await page.locator('#biz-items input[data-field="description"]').first().fill('Design service');
  await page.locator('#biz-items input[data-field="rate"]').first().fill('2500');
  await page.locator('#biz-save-draft').click();
  await expect(page.locator('#biz-status')).toContainText('Draft saved on this device');
  await page.goto('/');
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-saved-drafts').selectOption({index:1});
  await page.locator('#biz-load-draft').click();
  await expect(page.locator('#biz-document-type')).toHaveValue('Quotation');
  await expect(page.locator('#biz-document-number')).toHaveValue('QT-APR-01');
  await expect(page.locator('#biz-seller')).toHaveValue('Example Studio');
  await expect(page.locator('#biz-customer')).toHaveValue('Customer A');
  await expect(page.locator('#biz-items input[data-field="description"]').first()).toHaveValue('Design service');
  await expect(page.locator('#biz-total')).toHaveText('₹2,950.00');
});
test('Business Assistant saves and reuses a business profile locally', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-seller').fill('Example Studio Pvt Ltd');
  await page.locator('#biz-seller-address').fill('Pune, Maharashtra');
  await page.locator('#biz-seller-gstin').fill('27ABCDE1234F1Z5');
  await page.locator('#biz-place').fill('Maharashtra');
  await page.locator('#biz-profile-save').click();
  await expect(page.locator('#biz-status')).toContainText('Business profile saved locally');
  await page.locator('#biz-seller').fill('');
  await page.locator('#biz-seller-address').fill('');
  await page.locator('#biz-seller-gstin').fill('');
  await page.locator('#biz-place').fill('');
  await page.locator('#biz-profile-apply').click();
  await expect(page.locator('#biz-seller')).toHaveValue('Example Studio Pvt Ltd');
  await expect(page.locator('#biz-seller-address')).toHaveValue('Pune, Maharashtra');
  await expect(page.locator('#biz-seller-gstin')).toHaveValue('27ABCDE1234F1Z5');
  await expect(page.locator('#biz-place')).toHaveValue('Maharashtra');
});

test('homepage groups document utilities, Business Assistant, Finance Planner and Creator Studio into four workspaces', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('.tool-category')).toHaveCount(1);
  await expect(page.locator('.tool-category-documents .tool-tile')).toHaveCount(4);
  await expect(page.locator('.tool-category-feature.tile-business')).toBeVisible();
  await expect(page.locator('.tool-category-feature.tile-finance')).toBeVisible();
  await expect(page.locator('.tool-category-feature.tile-creator')).toBeVisible();
  await expect(page.locator('#documents-category-title')).toHaveText('Documents, Photos & PDF Studio');
  const firstToolHeight = await page.locator('.tool-category-documents .tool-tile').first().evaluate(el => el.getBoundingClientRect().height);
  expect(firstToolHeight).toBeLessThan(300);
});
test('Finance Planner internal navigation stays inside the planner and supports browser history', async ({page}) => {
  await page.goto('/#finance-planner');
  await expect(page.locator('#finance-planner')).toBeVisible();
  await expect(page.locator('#finance-overview')).toBeVisible();
  await expect(page.locator('[data-finance-mode="basic"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#finance-investments')).toBeHidden();
  await page.locator('[data-finance-mode="enhanced"]').click();
  await expect(page.locator('[data-finance-mode="enhanced"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.finance-nav a[href="#finance-investments"]')).toBeVisible();
  await page.locator('[data-finance-mode="basic"]').click();
  await expect(page.locator('#finance-investments')).toBeHidden();
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await expect(page).toHaveURL(/#finance-records$/);
  await expect(page.locator('#finance-records')).toBeVisible();
  await expect(page.locator('#finance-overview')).toBeHidden();
  await page.locator('.finance-nav a[href="#finance-simulator"]').click();
  await expect(page).toHaveURL(/#finance-simulator$/);
  await expect(page.locator('#finance-simulator')).toBeInViewport();
  await expect(page.locator('#finance-properties')).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/#finance-records$/);
  await expect(page.locator('#finance-records')).toBeVisible();
  await expect(page.locator('#finance-overview')).toBeHidden();
});

test('Finance Planner Basic quick entry updates dashboard and remains available in Enhanced records', async ({page}) => {
  await page.goto('/#finance-planner');
  await expect(page.locator('[data-basic-only="true"]')).toBeVisible();
  await page.locator('#finance-basic-type').selectOption('income');
  await page.locator('#finance-basic-name').fill('Monthly salary');
  await page.locator('#finance-basic-amount').fill('85000');
  await page.locator('#finance-basic-repeat').selectOption('monthly');
  await page.locator('#finance-basic-form button[type="submit"]').click();
  await expect(page.locator('#finance-income')).toContainText('₹85,000');
  await expect(page.locator('#finance-basic-status')).toContainText('Added to your overview');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await expect(page.locator('[data-basic-only="true"]')).toBeHidden();
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await expect(page.locator('#finance-record-list')).toContainText('Monthly salary');
  await expect(page.locator('#finance-record-list')).toContainText('monthly');
});

test('Finance Planner transaction ledger persists and version 4 backup restores editable data', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('Balanced Fund');
  await page.locator('#holding-invested').fill('50000');
  await page.locator('#holding-current').fill('54000');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await page.locator('#transaction-holding').selectOption({label:'Balanced Fund'});
  await page.locator('#transaction-type').selectOption('purchase');
  const today = await page.evaluate(() => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'); });
  await page.locator('#transaction-date').fill(today);
  await page.locator('#transaction-amount').fill('5000');
  await page.locator('#transaction-units').fill('25');
  await page.locator('#transaction-nav').fill('200');
  await page.locator('#transaction-notes').fill('Monthly SIP');
  await page.locator('#finance-transaction-form button[type="submit"]').click();
  await expect(page.locator('#finance-transaction-list')).toContainText('Monthly SIP');
  await expect(page.locator('#finance-investment-activity .finance-activity-purchase')).toHaveCount(6);
  await expect(page.locator('#finance-investment-activity')).not.toContainText('No dated investment activity');
  await page.reload();
  await expect(page.locator('#finance-transaction-list')).toContainText('Monthly SIP');
  const backup=await page.evaluate(()=>localStorage.getItem('everyday-utility-finance-v1'));
  const parsed=JSON.parse(backup);
  expect(parsed.version).toBe(6);
  expect(parsed.transactions).toHaveLength(1);
  expect(parsed.transactions[0].amountPaise).toBe(500000);
  await page.locator('.finance-nav a[href="#finance-data"]').click();
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#finance-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/finance-planner-backup-.*\.json$/);
  page.once('dialog',dialog=>dialog.accept());
  await page.evaluate(()=>localStorage.removeItem('everyday-utility-finance-v1'));
  await page.reload();
  await expect(page.locator('#finance-transaction-list')).not.toContainText('Monthly SIP');
  await page.locator('.finance-nav a[href="#finance-data"]').click();
  await page.locator('#finance-import-file').setInputFiles({name:'finance-backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await expect(page.locator('#finance-data-status')).toContainText('Backup restored successfully');
  await expect(page.locator('#finance-transaction-list')).toContainText('Monthly SIP');
  await page.reload();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await expect(page.locator('#finance-transaction-list')).toContainText('Monthly SIP');
  await expect(page.locator('#finance-holding-list')).toContainText('Balanced Fund');
  await page.locator('.finance-nav a[href="#finance-data"]').click();
  const secondDownload=page.waitForEvent('download');
  await page.locator('#finance-export').click();
  expect((await secondDownload).suggestedFilename()).toMatch(/finance-planner-backup-.*\.json$/);
});

test('Finance Planner transaction can be edited and removed without losing other ledger entries', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('Edit Test Fund');
  await page.locator('#holding-type').selectOption({label:'Mutual funds'});
  await page.locator('#holding-invested').fill('10000');
  await page.locator('#holding-current').fill('10500');
  await page.locator('#holding-date').fill('2026-05-01');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await page.locator('#transaction-holding').selectOption({label:'Edit Test Fund'});
  await page.locator('#transaction-date').fill('2026-05-10');
  await page.locator('#transaction-amount').fill('1000');
  await page.locator('#transaction-notes').fill('Original SIP');
  await page.locator('#finance-transaction-form button[type="submit"]').click();
  const row=page.locator('#finance-transaction-list tr').filter({hasText:'Original SIP'});
  await row.getByRole('button',{name:/Edit transaction/}).click();
  await page.locator('#transaction-amount').fill('1250');
  await page.locator('#transaction-notes').fill('Corrected SIP');
  await page.locator('#transaction-submit').click();
  await expect(page.locator('#finance-transaction-list')).toContainText('Corrected SIP');
  await expect(page.locator('#finance-transaction-list')).not.toContainText('Original SIP');
  await page.reload();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await expect(page.locator('#finance-transaction-list')).toContainText('Corrected SIP');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#finance-transaction-list tr').filter({hasText:'Corrected SIP'}).getByRole('button',{name:/Remove/}).click();
  await expect(page.locator('#finance-transaction-list')).not.toContainText('Corrected SIP');
});
test('Finance Planner V2 adds investment holdings and calculates portfolio gains and allocation', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('Index Fund');
  await page.locator('#holding-invested').fill('100000');
  await page.locator('#holding-current').fill('125000');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await expect(page.locator('#finance-holding-count')).toContainText('1 holdings');
  await expect(page.locator('#finance-invested-total')).toContainText('₹1,00,000');
  await expect(page.locator('#finance-current-total')).toContainText('₹1,25,000');
  await expect(page.locator('#finance-gain-total')).toContainText('₹25,000');
  await expect(page.locator('#finance-return-total')).toHaveText('25.00%');
  await expect(page.locator('#finance-allocation')).toContainText('Mutual funds');
  await expect(page.locator('#finance-allocation')).toContainText('₹1,25,000 · 100.0%');
  await expect(page.locator('#finance-donut svg circle')).toHaveCount(1);
  await expect(page.locator('#finance-investment-activity')).toContainText('No dated investment activity');
  await expect(page.locator('.finance-quick-actions a')).toHaveCount(4);
});
test('Finance Planner V2 tracks property value, rental yield and outstanding payment', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-properties"]').click();
  await page.locator('#property-name').fill('Rental flat');
  await page.locator('#property-cost').fill('20000000');
  await page.locator('#property-value').fill('25000000');
  await page.locator('#property-rent').fill('100000');
  await page.locator('#property-expenses').fill('10000');
  await page.locator('#property-outstanding').fill('500000');
  await page.locator('#finance-property-form button[type="submit"]').click();
  await expect(page.locator('#finance-property-value')).toContainText('₹2,50,00,000');
  await expect(page.locator('#finance-net-worth')).toContainText('₹2,45,00,000');
  await expect(page.locator('#finance-property-list')).toContainText('4.80%');
  await expect(page.locator('#finance-property-list')).toContainText('₹90,000');
});
test('Finance Planner V2 saves goals and insurance policies locally and restores V2 backup', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-goals"]').click();
  await page.locator('#goal-name').fill('Home purchase');
  await page.locator('#goal-target').fill('30000000');
  await page.locator('#goal-current').fill('5000000');
  await page.locator('#goal-monthly').fill('100000');
  await page.locator('#finance-goal-form button[type="submit"]').click();
  await expect(page.locator('#finance-goal-list')).toContainText('16.7%');
  await page.locator('.finance-nav a[href="#finance-protection"]').click();
  await page.locator('#policy-name').fill('Family health cover');
  await page.locator('#policy-cover').fill('2500000');
  await page.locator('#policy-premium').fill('30000');
  await page.locator('#finance-policy-form button[type="submit"]').click();
  await expect(page.locator('#finance-policy-count')).toContainText('1 policies');
  await expect(page.locator('#finance-policy-list')).toContainText('Family health cover');
  await page.reload();
  await expect(page.locator('#finance-goal-list')).toContainText('Home purchase');
  await expect(page.locator('#finance-policy-list')).toContainText('Family health cover');
});
test('Finance Planner V2 migrates existing V1 records without losing data', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('everyday-utility-finance-v1', JSON.stringify({version:1,records:[{id:'old-1',type:'asset',name:'Old savings',category:'Cash & deposits',amountPaise:12500000,date:'2026-12-01',recurrence:'once'}]})));
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await page.reload();
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await expect(page.locator('#finance-record-count')).toContainText('1 records');
  await expect(page.locator('#finance-net-worth')).toContainText('₹1,25,000');
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('New fund');
  await page.locator('#holding-invested').fill('10000');
  await page.locator('#holding-current').fill('11000');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await expect(page.locator('#finance-net-worth')).toContainText('₹1,36,000');
});

test('Finance Planner SIP schedules stay separate from actual transactions and survive v4 backup restore', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('SIP Test Fund');
  await page.locator('#holding-invested').fill('20000');
  await page.locator('#holding-current').fill('21000');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await page.locator('#sip-holding').selectOption({label:'SIP Test Fund'});
  await page.locator('#sip-amount').fill('5000');
  await page.locator('#sip-frequency').selectOption('monthly');
  await page.locator('#sip-start').fill('2026-10-05');
  await page.locator('#sip-day').fill('5');
  await page.locator('#finance-sip-form button[type="submit"]').click();
  await expect(page.locator('#finance-sip-list')).toContainText('SIP Test Fund');
  await expect(page.locator('#finance-sip-list')).toContainText('due');
  await expect(page.locator('#finance-transaction-count')).toContainText('0 transactions');
  const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('everyday-utility-finance-v1')));
  expect(saved.version).toBe(6);
  expect(saved.sipSchedules).toHaveLength(1);
  await page.reload();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await expect(page.locator('#finance-sip-list')).toContainText('SIP Test Fund');
});

test('Finance Planner calculates XIRR only from dated ledger cash flows and current valuation', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('XIRR Test Fund');
  await page.locator('#holding-invested').fill('10000');
  await page.locator('#holding-current').fill('12000');
  await page.locator('#holding-date').fill('2025-01-01');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await page.locator('#transaction-holding').selectOption({label:'XIRR Test Fund'});
  await page.locator('#transaction-type').selectOption('purchase');
  await page.locator('#transaction-date').fill('2025-01-01');
  await page.locator('#transaction-amount').fill('10000');
  await page.locator('#finance-transaction-form button[type="submit"]').click();
  await expect(page.locator('#finance-xirr-total')).toContainText('% p.a.');
  await expect(page.locator('#finance-xirr-total')).not.toContainText('Not enough');
});

test('Finance Planner dashboard keeps net worth prominent and KPI cards responsive', async ({page}) => {
  await page.goto('/#finance-planner');
  await expect(page.locator('#finance-net-worth')).toBeVisible();
  const primary=page.locator('#finance-net-worth').locator('xpath=ancestor::article');
  await expect(primary).toHaveClass(/finance-primary/);
  await expect(page.locator('#finance-xirr-total')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#finance-net-worth')).toBeVisible();
  const span=await primary.evaluate(el=>getComputedStyle(el).gridColumnStart);
  expect(span).toBe('span 2');
});

test('Finance Planner SIP recorded count ignores purchases outside scheduled due dates', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-investments"]').click();
  await page.locator('#holding-name').fill('Quarterly SIP Fund');
  await page.locator('#holding-invested').fill('15000');
  await page.locator('#holding-current').fill('15000');
  await page.locator('#finance-holding-form button[type="submit"]').click();
  await page.locator('#sip-holding').selectOption({label:'Quarterly SIP Fund'});
  await page.locator('#sip-amount').fill('5000');
  await page.locator('#sip-frequency').selectOption('quarterly');
  await page.locator('#sip-start').fill('2026-10-05');
  await page.locator('#sip-day').fill('5');
  await page.locator('#finance-sip-form button[type="submit"]').click();
  await page.locator('#transaction-holding').selectOption({label:'Quarterly SIP Fund'});
  await page.locator('#transaction-type').selectOption('purchase');
  await page.locator('#transaction-date').fill('2026-11-05');
  await page.locator('#transaction-amount').fill('5000');
  await page.locator('#finance-transaction-form button[type="submit"]').click();
  await expect(page.locator('#finance-sip-list')).toContainText('1 due · 0 recorded');
});

test('Finance Planner monthly budget keeps planned amounts separate from actual cash flow and restores v6 backup', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-budget"]').click();
  await page.locator('#budget-type').selectOption('expense');
  await page.locator('#budget-category').selectOption('Food');
  await page.locator('#budget-amount').fill('15000');
  await page.locator('#finance-budget-form button[type="submit"]').click();
  await expect(page.locator('#finance-budget-list')).toContainText('₹15,000');
  await page.locator('.finance-nav a[href="#finance-records"]').click();
  await page.locator('#finance-type').selectOption('expense');
  await page.locator('#finance-name').fill('Groceries');
  await page.locator('#finance-category').selectOption('Food');
  await page.locator('#finance-amount').fill('5000');
  await page.locator('#finance-repeat').selectOption('monthly');
  await page.locator('#finance-record-form button[type="submit"]').click();
  await page.locator('.finance-nav a[href="#finance-budget"]').click();
  await expect(page.locator('#finance-budget-list')).toContainText('₹5,000');
  const backup=await page.evaluate(()=>localStorage.getItem('everyday-utility-finance-v1'));
  const saved=JSON.parse(backup);
  expect(saved.version).toBe(6);
  expect(saved.budgets).toHaveLength(1);
  page.once('dialog',dialog=>dialog.accept());
  await page.evaluate(()=>localStorage.removeItem('everyday-utility-finance-v1'));
  await page.reload();
  await page.locator('.finance-nav a[href="#finance-data"]').click();
  await page.locator('#finance-import-file').setInputFiles({name:'finance-backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await expect(page.locator('#finance-data-status')).toContainText('Backup restored successfully');
  await page.locator('.finance-nav a[href="#finance-budget"]').click();
  await expect(page.locator('#finance-budget-list')).toContainText('Food');
  await expect(page.locator('#finance-budget-list')).toContainText('₹15,000');
});

test('Finance Planner salary build-up and capital deployment scenarios calculate from entered assumptions', async ({page}) => {
  await page.goto('/#finance-planner');
  await page.locator('[data-finance-mode="enhanced"]').click();
  await page.locator('.finance-nav a[href="#finance-simulator"]').click();
  await page.locator('#salary-current').fill('100000');
  await page.locator('#salary-increment').fill('10');
  await page.locator('#salary-years').fill('2');
  await page.locator('#salary-bonus').fill('50000');
  await expect(page.locator('#salary-projected-monthly')).toContainText('₹1,21,000');
  await expect(page.locator('#salary-projected-annual')).toContainText('₹15,02,000');
  await page.locator('#capital-available').fill('1000000');
  await page.locator('#capital-cash').fill('20');
  await page.locator('#capital-equity').fill('40');
  await page.locator('#capital-debt').fill('30');
  await page.locator('#capital-property').fill('10');
  await expect(page.locator('#capital-total-percent')).toHaveText('100.0%');
  await expect(page.locator('#capital-allocation-breakdown')).toContainText('₹4,00,000');
  await page.locator('#capital-equity').fill('50');
  await expect(page.locator('#capital-total-percent')).toHaveText('110.0%');
  await expect(page.locator('#capital-plan-note')).toContainText('exceeds');
});


test('Business Assistant rejects GST rates above 100 percent before printing', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-seller').fill('Example Services');
  await page.locator('#biz-customer').fill('Customer One');
  await page.locator('#biz-seller-gstin').fill('27ABCDE1234F1Z5');
  await page.locator('#biz-items input[data-field="gst"]').first().fill('101');
  await page.locator('#biz-print').click();
  await expect(page.locator('#biz-status')).toContainText('GST rate (0–100%)');
});

test('Business Assistant validates entered GSTIN format before printing', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-seller').fill('Example Services');
  await page.locator('#biz-customer').fill('Customer One');
  await page.locator('#biz-seller-gstin').fill('123');
  await page.locator('#biz-print').click();
  await expect(page.locator('#biz-status')).toContainText('supplier GSTIN format appears invalid');
});

test('Business Assistant requires place-of-supply state and code for interstate GST printing', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-seller').fill('Example Services');
  await page.locator('#biz-customer').fill('Customer One');
  await page.locator('#biz-seller-gstin').fill('27ABCDE1234F1Z5');
  await page.locator('#biz-tax-mode').selectOption('inter');
  await page.locator('#biz-print').click();
  await expect(page.locator('#biz-status')).toContainText('place-of-supply state name and its two-digit state code');
  await page.locator('#biz-place').fill('Tamil Nadu');
  await page.locator('#biz-place-code').fill('33');
  await expect(page.locator('#biz-preview-place')).toContainText('Tamil Nadu (33)');
  await page.locator('#biz-reverse-charge').selectOption('yes');
  await expect(page.locator('#biz-preview-reverse-charge')).toHaveText('Reverse charge: Yes');
});

test('Business Assistant converts a quotation into a fresh invoice draft without losing line items', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-document-type').selectOption('Quotation');
  await page.locator('#biz-document-number').fill('QT-2027-001');
  await page.locator('#biz-seller').fill('Example Services');
  await page.locator('#biz-customer').fill('Customer One');
  await page.locator('#biz-items input[data-field="description"]').first().fill('Consulting');
  await page.locator('#biz-items input[data-field="rate"]').first().fill('2500');
  await page.locator('#biz-convert-quotation').click();
  await expect(page.locator('#biz-document-type')).toHaveValue('Invoice');
  await expect(page.locator('#biz-document-number')).toHaveValue('');
  await expect(page.locator('#biz-items input[data-field="description"]').first()).toHaveValue('Consulting');
  await expect(page.locator('#biz-items input[data-field="rate"]').first()).toHaveValue('2500');
  await expect(page.locator('#biz-status')).toContainText('Enter a new invoice number');
});

test('Business Assistant rejects a due date earlier than the issue date', async ({page}) => {
  await page.locator('.tool-tile.tile-business').click();
  await page.locator('#biz-seller').fill('Example Services');
  await page.locator('#biz-customer').fill('Customer One');
  await page.locator('#biz-seller-gstin').fill('27ABCDE1234F1Z5');
  await page.locator('#biz-date').fill('2027-01-10');
  await page.locator('#biz-due-date').fill('2027-01-09');
  await page.locator('#biz-print').click();
  await expect(page.locator('#biz-status')).toContainText('cannot be earlier than the document date');
});


test('Business Assistant uses the browser local calendar date for new documents and quote conversion', async ({page}) => {
  await page.goto('/');
  const startUrl=page.url();
  const browser=page.context().browser();
  const context=await browser.newContext({timezoneId:'Asia/Kolkata'});
  const localPage=await context.newPage();
  await localPage.clock.install({time:new Date('2027-01-01T01:00:00+05:30')});
  await localPage.goto(startUrl);
  await localPage.locator('.tool-tile.tile-business').click();
  await expect(localPage.locator('#biz-date')).toHaveValue('2027-01-01');
  await localPage.locator('#biz-document-type').selectOption('Quotation');
  await localPage.locator('#biz-convert-quotation').click();
  await expect(localPage.locator('#biz-date')).toHaveValue('2027-01-01');
  await context.close();
});

test('Business Assistant script URL is versioned after the validation release', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('script[src*="business-assistant.js"]')).toHaveAttribute('src', /20270101-3/);
});


test('service worker cache version is advanced with the Business Assistant release', async ({page}) => {
  await page.goto('/');
  const response=await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toContain("everyday-utility-studio-v7");
  await expect(page.locator('script[src*="business-assistant.js"]')).toHaveAttribute('src', /20270101-3/);
});
