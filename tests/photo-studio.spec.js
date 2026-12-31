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
test.beforeEach(async ({page}) => { await page.goto('/'); });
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
test('invalid size limit is reported without a download', async ({page}) => {
  await page.locator('#file').setInputFiles(await pngFixture(page));
  await page.locator('#maxkb').fill('2');await page.locator('#process').click();
  await expect(page.locator('#message')).toContainText('between 5 and 20,000 KB');
  await expect(page.locator('#download')).toBeDisabled();
});
test('signature can be drawn, trimmed and downloaded', async ({page}) => {
  const pad=page.locator('#signature-pad');
  const box=await pad.boundingBox();
  await page.mouse.move(box.x+box.width*.2,box.y+box.height*.5);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.45,box.y+box.height*.35,{steps:8});
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.55,{steps:8});
  await page.mouse.up();
  const ink = await pad.evaluate(c => { const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>0)n++; return {width:c.width,height:c.height,nonTransparentPixels:n}; });
  console.log('Signature canvas diagnostic:', JSON.stringify(ink));
  await page.locator('#signature-prepare').click();
  console.log('Signature prepare message:', await page.locator('#signature-message').innerText());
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
  const pad=page.locator('#signature-pad'),box=await pad.boundingBox();
  await page.mouse.move(box.x+40,box.y+40);await page.mouse.down();await page.mouse.move(box.x+100,box.y+80);await page.mouse.up();
  await page.locator('#signature-clear').click();
  await page.locator('#signature-prepare').click();
  await expect(page.locator('#signature-message')).toContainText('Draw or import a signature first');
});
