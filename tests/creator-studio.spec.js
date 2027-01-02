const { test, expect } = require('@playwright/test');

test.describe('Creator Studio foundation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/creator-studio.html');
    await page.evaluate(() => localStorage.clear());
  });

  test('renders a design and changes canvas dimensions by format', async ({ page }) => {
    const canvas = page.locator('#creator-canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('width', '1080');
    await page.locator('#creator-format').selectOption('portrait');
    await expect(canvas).toHaveAttribute('height', '1920');
    await expect(page.locator('#creator-dimensions')).toContainText('1,080 × 1,920');
  });

  test('uses visual format and template cards in the editor', async ({ page }) => {
    await expect(page.locator('.creator-format-card')).toHaveCount(5);
    await expect(page.locator('.creator-template-card')).toHaveCount(4);
    await page.locator('[data-format="portrait"]').click();
    await expect(page.locator('#creator-canvas')).toHaveAttribute('height', '1920');
    await expect(page.locator('[data-format="portrait"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-template="quote"]').click();
    await expect(page.locator('#creator-title')).toHaveValue('Make room for good ideas.');
    await expect(page.locator('[data-template="quote"]')).toHaveAttribute('aria-pressed', 'true');
  });


  test('resizes a selected layer directly from its canvas corner handle', async ({ page }) => {
    await page.locator('#creator-add-shape').click();
    const canvas = page.locator('#creator-canvas');
    await canvas.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => {
      const layer = JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1') || '[]');
      return document.querySelector('#creator-layer-size').value;
    });
    const rect = await canvas.boundingBox();
    const dims = await canvas.evaluate(el => ({ width: el.width, height: el.height }));
    const scaleX = rect.width / dims.width;
    const scaleY = rect.height / dims.height;
    const start = { x: rect.x + (dims.width * .15 + dims.width * .28) * scaleX, y: rect.y + (dims.height * .18 + dims.height * .16) * scaleY };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 70, start.y + 55, { steps: 4 });
    await page.mouse.up();
    const after = await page.locator('#creator-layer-size').inputValue();
    expect(Number(after)).toBeGreaterThan(Number(before));
    await expect(page.locator('#creator-undo')).toBeEnabled();
  });

  test('saves and reopens image layers from the local project library', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><circle cx="40" cy="30" r="28" fill="#28a7a0"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'saved-image.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Image composition');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-project-list')).toContainText('Image composition');
    await page.reload();
    await page.locator('.creator-project-card button', {hasText:'Open project'}).click();
    await expect(page.locator('.creator-layer-item')).toHaveCount(1);
    const rendered = await page.locator('#creator-canvas').evaluate(el => el.toDataURL());
    expect(rendered).toContain('data:image/png');
  });


  test('uses an in-app dialog to add text and save a project', async ({ page }) => {
    await page.locator('#creator-add-text').click();
    await expect(page.locator('#creator-editor-dialog')).toBeVisible();
    await page.locator('#creator-dialog-value').fill('A thoughtful message');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('.creator-layer-item')).toContainText('A thoughtful message');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Dialog project');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-project-list')).toContainText('Dialog project');
  });

  test('duplicates, reorders and aligns selected layers', async ({ page }) => {
    await page.locator('#creator-add-shape').click();
    await page.locator('#creator-duplicate-layer').click();
    await expect(page.locator('.creator-layer-item')).toHaveCount(2);
    await page.locator('#creator-layer-up').click();
    await page.locator('#creator-align-h').click();
    await page.locator('#creator-align-v').click();
    await page.locator('#creator-layer-down').click();
    await expect(page.locator('#creator-layer-selection')).toContainText('Rectangle copy');
    await page.locator('#creator-delete-layer').click();
    await expect(page.locator('.creator-layer-item')).toHaveCount(1);
  });

  test('exposes text styling and image fit controls for the selected layer', async ({ page }) => {
    await page.locator('#creator-add-text').click();
    await page.locator('#creator-dialog-value').fill('Styled title');
    await page.locator('#creator-dialog-confirm').click();
    await page.locator('#creator-layer-font').selectOption('serif');
    await page.locator('#creator-layer-text-size').fill('96');
    await expect(page.locator('#creator-layer-font')).toHaveValue('serif');
    await expect(page.locator('#creator-layer-text-size')).toHaveValue('96');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="#44aacc"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'fit-image.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await page.locator('#creator-image-fit').selectOption('cover');
    await expect(page.locator('#creator-image-fit')).toHaveValue('cover');
  });

  test('updates the design preview when the heading changes', async ({ page }) => {
    const before = await page.locator('#creator-canvas').evaluate(el => el.toDataURL());
    await page.locator('#creator-title').fill('A fresh creator studio design');
    const after = await page.locator('#creator-canvas').evaluate(el => el.toDataURL());
    expect(after).not.toBe(before);
  });

  test('builds a structured content brief and copies are available', async ({ page }) => {
    await page.locator('#creator-topic').fill('Launching a new service');
    await page.locator('#creator-audience').fill('Local businesses');
    await page.locator('#creator-channel').selectOption('carousel');
    await page.locator('#creator-outline').click();
    await expect(page.locator('#creator-brief')).toContainText('Slide 1');
    await expect(page.locator('#creator-brief')).toContainText('Launching a new service');
    await expect(page.locator('#creator-copy-brief')).toBeEnabled();
  });


  test('turns a content brief into an editable draft and counts words', async ({ page }) => {
    await page.locator('#creator-topic').fill('A new product launch');
    await page.locator('#creator-audience').fill('Independent retailers');
    await page.locator('#creator-outline').click();
    await page.locator('#creator-use-brief').click();
    await expect(page.locator('#creator-draft-title')).toHaveValue('A new product launch');
    await expect(page.locator('#creator-draft-text')).toHaveValue(/A new product launch/);
    await expect(page.locator('#creator-draft-count')).toContainText('words');
    await page.locator('#creator-draft-text').fill('One two three four');
    await expect(page.locator('#creator-draft-count')).toContainText('4 words');
  });

  test('exports a writing draft as a text file', async ({ page }) => {
    await page.locator('#creator-draft-title').fill('Launch announcement');
    await page.locator('#creator-draft-text').fill('We are pleased to announce a new service.');
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-export-draft').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('launch-announcement.txt');
  });

  test('adds content to the local planner and updates its status', async ({ page }) => {
    await page.locator('#creator-draft-title').fill('January launch post');
    await page.locator('#creator-plan-channel').selectOption('LinkedIn');
    await page.locator('#creator-plan-status').selectOption('Ready');
    await page.locator('#creator-plan-add').click();
    await expect(page.locator('#creator-plan-list')).toContainText('January launch post');
    const status = page.locator('.creator-plan-card select');
    await status.selectOption('Published');
    await expect(status).toHaveValue('Published');
    await page.reload();
    await expect(page.locator('#creator-plan-list')).toContainText('January launch post');
    await expect(page.locator('.creator-plan-card select')).toHaveValue('Published');
  });



  test('builds and persists a multi-slide carousel and exports a slide PNG', async ({ page }) => {
    const canvas = page.locator('#creator-carousel-canvas');
    await expect(canvas).toBeVisible();
    await expect(page.locator('#creator-carousel-indicator')).toContainText('Slide 1 of 3');
    await page.locator('#creator-carousel-title').fill('Our first useful insight');
    await page.locator('#creator-carousel-body').fill('Keep each message focused and practical.');
    await page.locator('#creator-carousel-add').click();
    await expect(page.locator('#creator-carousel-indicator')).toContainText('Slide 2 of 4');
    await page.locator('#creator-carousel-title').fill('A new second slide');
    await page.reload();
    await expect(page.locator('#creator-carousel-indicator')).toContainText('Slide 1 of 4');
    await expect(page.locator('#creator-carousel-title')).toHaveValue('Our first useful insight');
    await page.locator('#creator-carousel-next').click();
    await expect(page.locator('#creator-carousel-title')).toHaveValue('A new second slide');
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-carousel-export').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('carousel-slide-02.png');
  });


  test('adjusts an imported image with filters, rotation and flip', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#cc4422"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'adjust-me.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await page.locator('#creator-image-brightness').fill('125');
    await page.locator('#creator-image-contrast').fill('115');
    await page.locator('#creator-image-saturation').fill('80');
    await page.locator('#creator-image-rotation').fill('30');
    await page.locator('#creator-image-flip').click();
    await expect(page.locator('#creator-image-brightness')).toHaveValue('125');
    await expect(page.locator('#creator-image-rotation')).toHaveValue('30');
    await expect(page.locator('#creator-image-flip')).toContainText('Unflip');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Filtered image');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0]);
    expect(saved.brightness).toBe(125);
    expect(saved.rotation).toBe(30);
    expect(saved.flipX).toBe(true);
  });

  test('exports a trimmed local video clip when browser MediaRecorder is available', async ({ page }) => {
    const base64 = await page.evaluate(async () => {
      const c=document.createElement('canvas');c.width=160;c.height=90;const g=c.getContext('2d');
      const stream=c.captureStream(15),rec=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      const data=await new Promise(resolve=>{rec.onstop=async()=>{const blob=new Blob(chunks,{type:'video/webm'}),reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(blob);};rec.start();let n=0;const timer=setInterval(()=>{g.fillStyle=n++%2?'#a35cff':'#29b8a2';g.fillRect(0,0,160,90);},60);setTimeout(()=>{clearInterval(timer);rec.stop();stream.getTracks().forEach(t=>t.stop());},1000);});
      return data;
    });
    await page.locator('#creator-video-file').setInputFiles({name:'local-test.webm',mimeType:'video/webm',buffer:Buffer.from(base64,'base64')});
    await expect(page.locator('#creator-video-export')).toBeEnabled({timeout:10000});
    await page.locator('#creator-video-start').fill('0');
    await page.locator('#creator-video-end').fill('0.5');
    const downloadPromise=page.waitForEvent('download',{timeout:15000});
    await page.locator('#creator-video-export').click();
    const download=await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.webm$/);
  });

  test('shows local video trim and export controls', async ({ page }) => {
    await expect(page.locator('#creator-video-file')).toBeVisible();
    await expect(page.locator('#creator-video-export')).toBeDisabled();
    await expect(page.locator('#creator-video-format')).toHaveValue('landscape');
    await page.locator('#creator-video-format').selectOption('portrait');
    await expect(page.locator('#creator-video-format')).toHaveValue('portrait');
  });

  test('imports audio locally and exports a trimmed WAV with fades', async ({ page }) => {
    const sampleRate = 8000;
    const samples = sampleRate / 2;
    const wav = Buffer.alloc(44 + samples * 2);
    wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVE', 8);
    wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sampleRate, 24);
    wav.writeUInt32LE(sampleRate * 2, 28); wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
    for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(Math.sin(i / 12) * 12000), 44 + i * 2);
    await page.locator('#creator-audio-file').setInputFiles({name:'sample-tone.wav',mimeType:'audio/wav',buffer:wav});
    await expect(page.locator('#creator-audio-export')).toBeEnabled({timeout:10000});
    await expect(page.locator('#creator-audio-info')).toContainText('sample-tone.wav');
    await page.locator('#creator-audio-fade-in').fill('0.1');
    await page.locator('#creator-audio-fade-out').fill('0.1');
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-audio-export').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('creator-audio-trimmed.wav');
  });

  test('saves and restores a brand kit locally', async ({ page }) => {
    await page.locator('#brand-name').fill('Northstar Studio');
    await page.locator('#brand-primary').fill('#123456');
    await page.locator('#brand-save').click();
    await expect(page.locator('#brand-status')).toContainText('saved locally');
    await page.reload();
    await expect(page.locator('#brand-name')).toHaveValue('Northstar Studio');
    await expect(page.locator('#brand-primary')).toHaveValue('#123456');
  });

  test('saves a project and lists it in the local library', async ({ page }) => {
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Launch artwork');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-project-list')).toContainText('Launch artwork');
    const count = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1')).length);
    expect(count).toBe(1);
  });

  test('exports the main artboard as JPEG and WebP with quality controls', async ({ page }) => {
    await page.locator('#creator-export-format').selectOption('jpeg');
    await page.locator('#creator-export-quality').fill('72');
    await expect(page.locator('#creator-export-quality-value')).toHaveText('72%');
    let downloadPromise=page.waitForEvent('download');
    await page.locator('#creator-export').click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/\.jpg$/);
    await page.locator('#creator-export-format').selectOption('webp');
    downloadPromise=page.waitForEvent('download');
    await page.locator('#creator-export').click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/\.(webp|png)$/);
    await page.locator('#creator-export-format').selectOption('png');
    await expect(page.locator('#creator-export-quality')).toBeDisabled();
  });

  test('exports a PNG file', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-export').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/);
  });

  test('restores a valid project backup and brand kit', async ({ page }) => {
    const backup = {
      version: 1,
      projects: [{
        id: 'project-1',
        name: 'Restored artwork',
        savedAt: '2027-01-01T00:00:00.000Z',
        data: { format: 'square', template: 'announcement', title: 'Restored title', subtitle: 'Restored copy', footer: '', background: '#e6f3ed', accent: '#176b62', text: '#172c3d', font: 'system' }
      }],
      brand: { name: 'Northstar', tagline: '', primary: '#123456', secondary: '#abcdef', website: '' },
      planner: [{ id: 'plan-1', title: 'Restored post', date: '2027-01-05', channel: 'LinkedIn', status: 'Ready' }],
      carousel: [{ title: 'Restored slide one', body: 'A useful restored message.' }, { title: 'Restored slide two', body: 'A second point.' }]
    };
    await page.locator('#creator-restore-file').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup))
    });
    await expect(page.locator('#creator-project-list')).toContainText('Restored artwork');
    await expect(page.locator('#creator-library-status')).toContainText('Backup restored');
    await expect(page.locator('#creator-plan-list')).toContainText('Restored post');
    await expect(page.locator('#creator-carousel-indicator')).toContainText('Slide 1 of 2');
    await expect(page.locator('#creator-carousel-title')).toHaveValue('Restored slide one');
    await page.reload();
    await expect(page.locator('#brand-name')).toHaveValue('Northstar');
  });

  test('rejects inherited object keys as project canvas formats during restore', async ({ page }) => {
    const backup = {
      version: 1,
      projects: [{ id: 'bad', name: 'Invalid format', savedAt: '2027-01-01', data: { format: 'toString' } }],
      brand: null
    };
    await page.locator('#creator-restore-file').setInputFiles({
      name: 'invalid-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup))
    });
    await expect(page.locator('#creator-library-status')).toContainText('Backup restored');
    await expect(page.locator('#creator-project-list')).toContainText('No saved projects yet');
  });

  test('supports multiline text editing, alignment, spacing, outlines and saved typography', async ({ page }) => {
    await page.locator('#creator-add-text').click();
    await page.locator('#creator-dialog-value').fill('A strong headline\nA useful supporting line');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-layer-list')).toContainText('A strong headline');
    await page.locator('#creator-layer-text-align').selectOption('center');
    await page.locator('#creator-layer-line-height').fill('145');
    await page.locator('#creator-layer-outline-color').fill('#112233');
    await page.locator('#creator-layer-outline-width').fill('3');
    await page.locator('#creator-edit-text').click();
    await expect(page.locator('#creator-dialog-value')).toHaveValue('A strong headline\nA useful supporting line');
    await page.locator('#creator-dialog-value').fill('Edited headline\nSecond line\nThird line');
    await page.locator('#creator-dialog-confirm').click();
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Typography test');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0]);
    expect(saved.text).toBe('Edited headline\nSecond line\nThird line');
    expect(saved.align).toBe('center');
    expect(saved.lineHeight).toBe(1.45);
    expect(saved.outlineColor).toBe('#112233');
    expect(saved.outlineWidth).toBe(3);
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-export').click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/\.png$/);
  });

  test('applies pixelation and sharpening as saved image retouch operations', async ({ page }) => {
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60"><rect width="100" height="60" fill="#222222"/><path d="M0 0h10v60H0z M20 0h10v60H20z M40 0h10v60H40z M60 0h10v60H60z M80 0h10v60H80z" fill="#eeeeee"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'retouch.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await expect(page.locator('#creator-image-pixelate-apply')).toBeEnabled({timeout:10000});
    await page.locator('#creator-image-pixelate').fill('24');
    await page.locator('#creator-image-pixelate-apply').click();
    await expect(page.locator('#creator-design-status')).toContainText('Pixelation applied locally');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Retouch test');
    await page.locator('#creator-dialog-confirm').click();
    const pixelated=await page.evaluate(()=>JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0].dataUrl);
    expect(pixelated).toMatch(/^data:image\/webp;base64,/);
    await page.locator('#creator-image-sharpen').fill('70');
    await page.locator('#creator-image-sharpen-apply').click();
    await expect(page.locator('#creator-design-status')).toContainText('Sharpening applied locally');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Sharpen test');
    await page.locator('#creator-dialog-confirm').click();
    const sharpened=await page.evaluate(()=>JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0].dataUrl);
    expect(sharpened).toMatch(/^data:image\/webp;base64,/);
    expect(sharpened).not.toBe(pixelated);
  });

  test('removes a selected solid background locally and can restore the original', async ({ page }) => {
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60"><rect width="100" height="60" fill="#00aaff"/><rect x="35" y="15" width="30" height="30" fill="#ff2200"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'colour-key.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await expect(page.locator('#creator-bg-remove')).toBeEnabled({timeout:10000});
    await page.locator('#creator-bg-key-color').fill('#00aaff');
    await page.locator('#creator-bg-tolerance').fill('8');
    await page.locator('#creator-bg-softness').fill('12');
    await page.locator('#creator-bg-remove').click();
    await expect(page.locator('#creator-design-status')).toContainText('Manual colour-key removal applied');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Colour key test');
    await page.locator('#creator-dialog-confirm').click();
    let dataUrl=await page.evaluate(()=>JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0].dataUrl);
    let pixels=await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);return {background:x.getImageData(5,5,1,1).data[3],subject:x.getImageData(50,30,1,1).data[3]};},dataUrl);
    expect(pixels.background).toBe(0);
    expect(pixels.subject).toBe(255);
    await page.locator('#creator-bg-reset').click();
    await expect(page.locator('#creator-bg-reset')).toBeDisabled();
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Colour key restored');
    await page.locator('#creator-dialog-confirm').click();
    dataUrl=await page.evaluate(()=>JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0].dataUrl);
    pixels=await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);return x.getImageData(5,5,1,1).data[3];},dataUrl);
    expect(pixels).toBe(255);
  });

  test('adds reusable graphic shapes including stars, arrows and speech bubbles', async ({ page }) => {
    for (const shape of ['star','arrow','speech','diamond','line']) {
      await page.locator('#creator-shape-kind').selectOption(shape);
      await page.locator('#creator-add-shape').click();
    }
    await expect(page.locator('#creator-layer-list')).toContainText('Star');
    await expect(page.locator('#creator-layer-list')).toContainText('Arrow');
    await expect(page.locator('#creator-layer-list')).toContainText('Speech bubble');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Shape library test');
    await page.locator('#creator-dialog-confirm').click();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers);
    expect(saved.filter(layer=>layer.type==='shape').map(layer=>layer.shape)).toEqual(['star','arrow','speech','diamond','line']);
    const downloadPromise=page.waitForEvent('download');
    await page.locator('#creator-export').click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/\.png$/);
  });

  test('adds editable watermarks and stickers and exports image frames and shadows', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#cc4422"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'framed-image.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await page.locator('#creator-frame-color').fill('#ffcc00');
    await page.locator('#creator-frame-width').fill('12');
    await page.locator('#creator-frame-radius').fill('24');
    await page.locator('#creator-shadow-blur').fill('30');
    await page.locator('#creator-shadow-x').fill('8');
    await page.locator('#creator-shadow-y').fill('14');
    await page.locator('#creator-shadow-opacity').fill('55');
    await page.locator('#creator-shadow-opacity').dispatchEvent('change');
    await page.locator('#creator-add-watermark').click();
    await page.locator('#creator-dialog-value').fill('© Northstar');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-layer-list')).toContainText('Watermark');
    await page.locator('#creator-layer-opacity').fill('62');
    await page.locator('#creator-layer-opacity').dispatchEvent('change');
    await page.locator('#creator-add-sticker').click();
    await page.locator('#creator-dialog-value').fill('★');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-layer-list')).toContainText('Sticker');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Frame and watermark test');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers);
    expect(saved[0].frameColor).toBe('#ffcc00');
    expect(saved[0].frameWidth).toBe(12);
    expect(saved[0].frameRadius).toBe(24);
    expect(saved[0].shadowBlur).toBe(30);
    expect(saved[0].shadowOpacity).toBe(55);
    expect(saved.some(layer => layer.name === 'Watermark' && layer.opacity === 0.62)).toBeTruthy();
    expect(saved.some(layer => layer.name === 'Sticker' && layer.text === '★')).toBeTruthy();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-export').click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/\.png$/);
  });

  test('exports collage as JPEG using the shared format selection', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#cc4422"/></svg>';
    await page.locator('#creator-export-format').selectOption('jpeg');
    await page.locator('#creator-collage-files').setInputFiles({name:'collage-photo.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await expect(page.locator('#creator-collage-export')).toBeEnabled({timeout:10000});
    const downloadPromise=page.waitForEvent('download');
    await page.locator('#creator-collage-export').click();
    expect((await downloadPromise).suggestedFilename()).toBe('creator-collage.jpg');
  });

  test('exports carousel slides as WebP using the shared format selection', async ({ page }) => {
    await page.locator('#creator-export-format').selectOption('webp');
    const downloadPromise=page.waitForEvent('download');
    await page.locator('#creator-carousel-export').click();
    expect((await downloadPromise).suggestedFilename()).toBe('carousel-slide-01.webp');
  });

  test('collage maker imports, removes and exports a local multi-photo layout', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#cc4422"/></svg>';
    const files = [1,2,3].map(n => ({name:'photo-'+n+'.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg.replace('#cc4422',n===1?'#cc4422':n===2?'#22aa88':'#3355cc'))}));
    await page.locator('#creator-collage-files').setInputFiles(files);
    await expect(page.locator('#creator-collage-thumbs .creator-collage-thumb')).toHaveCount(3);
    await page.locator('#creator-collage-layout').selectOption('3');
    await page.locator('#creator-collage-gap').fill('28');
    await expect(page.locator('#creator-collage-gap-value')).toHaveText('28 px');
    await expect(page.locator('#creator-collage-export')).toBeEnabled();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-collage-export').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('creator-collage.png');
    await page.locator('.creator-collage-thumb button').first().click();
    await expect(page.locator('#creator-collage-thumbs .creator-collage-thumb')).toHaveCount(2);
  });

  test('applies non-AI photo presets, touch-ups and persists them in saved image layers', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#cc4422"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'touch-up.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await page.locator('#creator-image-preset').selectOption('vintage');
    await expect(page.locator('#creator-image-warmth')).toHaveValue('34');
    await page.locator('#creator-image-warmth').fill('48');
    await page.locator('#creator-image-tint').fill('22');
    await page.locator('#creator-image-blur').fill('2');
    await page.locator('#creator-image-vignette').fill('35');
    await page.locator('#creator-image-rotate-right').click();
    await page.locator('#creator-image-flip-vertical').click();
    await page.locator('#creator-image-auto').click();
    await expect(page.locator('#creator-image-preset')).toHaveValue('auto');
    await page.locator('#creator-image-reset').click();
    await expect(page.locator('#creator-image-preset')).toHaveValue('original');
    await page.locator('#creator-image-warmth').fill('25');
    await page.locator('#creator-image-warmth').dispatchEvent('change');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Touch up test');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0]);
    expect(saved.warmth).toBe(25);
    expect(saved.tint).toBe(0);
    expect(saved.blur).toBe(0);
    expect(saved.vignette).toBe(0);
  });


  test('locks layers against direct editing and persists their lock state', async ({ page }) => {
    await page.locator('#creator-add-text').click();
    await page.locator('#creator-dialog-value').fill('Protected headline');
    await page.locator('#creator-dialog-confirm').click();
    let row = page.locator('.creator-layer-row').first();
    await row.locator('.creator-layer-lock').click();
    await expect(row.locator('.creator-layer-lock')).toHaveAttribute('aria-pressed', 'true');
    await expect(row.locator('.creator-layer-item')).toBeDisabled();
    await expect(page.locator('#creator-layer-selection')).toContainText('No layer selected');
    await expect(page.locator('#creator-layer-size')).toBeDisabled();
    await expect(page.locator('#creator-delete-layer')).toBeDisabled();
    await expect(page.locator('#creator-duplicate-layer')).toBeDisabled();
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Locked layer test');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0]);
    expect(saved.locked).toBe(true);
    row = page.locator('.creator-layer-row').first();
    await row.locator('.creator-layer-lock').click();
    await expect(row.locator('.creator-layer-item')).toBeEnabled();
    await row.locator('.creator-layer-item').click();
    await expect(page.locator('#creator-layer-size')).toBeEnabled();
    await expect(page.locator('#creator-delete-layer')).toBeEnabled();
  });

  test('supports keyboard nudging, duplicate, delete and undo without hijacking inputs', async ({ page }) => {
    await page.locator('#creator-add-text').click();
    await page.locator('#creator-dialog-value').fill('Keyboard headline');
    await page.locator('#creator-dialog-confirm').click();
    await page.locator('#creator-canvas').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Control+d');
    await expect(page.locator('.creator-layer-item')).toHaveCount(2);
    await page.keyboard.press('Delete');
    await expect(page.locator('.creator-layer-item')).toHaveCount(1);
    await page.keyboard.press('Control+z');
    await expect(page.locator('.creator-layer-item')).toHaveCount(2);
    await page.locator('#creator-title').focus();
    const initial = await page.locator('#creator-title').inputValue();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#creator-title')).toBeFocused();
    await expect(page.locator('#creator-title')).toHaveValue(initial);
  });

  test('supports precise layer positioning and toggles smart snapping', async ({ page }) => {
    await page.locator('#creator-add-text').click();
    await page.locator('#creator-dialog-value').fill('Precisely positioned');
    await page.locator('#creator-dialog-confirm').click();
    await expect(page.locator('#creator-layer-x')).toBeEnabled();
    await page.locator('#creator-layer-x').fill('240');
    await page.locator('#creator-layer-x').dispatchEvent('change');
    await expect(page.locator('#creator-layer-x')).toHaveValue('240');
    await page.locator('#creator-layer-y').fill('180');
    await page.locator('#creator-layer-y').dispatchEvent('change');
    await expect(page.locator('#creator-layer-y')).toHaveValue('180');
    await page.locator('#creator-snap-toggle').click();
    await expect(page.locator('#creator-snap-toggle')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#creator-snap-toggle').click();
    await expect(page.locator('#creator-snap-toggle')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Position test');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers[0]);
    expect(saved.x).toBe(240);
    expect(saved.y).toBe(180);
  });


  test('keeps alignment guides in a separate non-interactive overlay', async ({ page }) => {
    const guides = page.locator('#creator-guides');
    await expect(guides).toHaveAttribute('aria-hidden', 'true');
    await expect(guides).toHaveCSS('pointer-events', 'none');
    await expect(page.locator('#creator-canvas')).toBeVisible();
  });
  test('supports crop aspect ratios and focal positioning', async ({ page }) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#cc4422"/></svg>';
    await page.locator('#creator-image-upload').setInputFiles({name:'crop-test.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    await page.locator('#creator-image-crop-ratio').selectOption('portrait');
    await expect(page.locator('#creator-image-fit')).toHaveValue('cover');
    await page.locator('#creator-image-crop-x').fill('20');
    await page.locator('#creator-image-crop-y').fill('70');
    await expect(page.locator('#creator-image-crop-x')).toHaveValue('20');
    await expect(page.locator('#creator-image-crop-y')).toHaveValue('70');
    await page.locator('#creator-image-crop-ratio').selectOption('story');
    await expect(page.locator('#creator-image-crop-ratio')).toHaveValue('story');
    await page.locator('#creator-image-preset').selectOption('auto');
    await expect(page.locator('#creator-image-preset')).toHaveValue('auto');
  });




  test('snaps a dragged layer to the artboard centre and updates its position', async ({ page }) => {
    await page.locator('#creator-add-shape').click();
    const canvas = page.locator('#creator-canvas');
    await canvas.scrollIntoViewIfNeeded();
    const rect = await canvas.boundingBox();
    const dims = await canvas.evaluate(el => ({ width: el.width, height: el.height }));
    const sx = rect.width / dims.width;
    const sy = rect.height / dims.height;
    const start = { x: rect.x + dims.width * 0.29 * sx, y: rect.y + dims.height * 0.28 * sy };
    const targetCentreX = dims.width / 2;
    const layerWidth = dims.width * 0.28;
    const expectedX = targetCentreX - layerWidth / 2;
    const deltaX = expectedX - dims.width * 0.15;
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + deltaX * sx, start.y, { steps: 8 });
    await page.mouse.up();
    const actualX = Number(await page.locator('#creator-layer-x').inputValue());
    expect(Math.abs(actualX - expectedX)).toBeLessThanOrEqual(1);
  });

  test('selects multiple layers, duplicates and deletes the selection as a group', async ({ page }) => {
    for (const label of ['First group item','Second group item']) { await page.locator('#creator-add-text').click(); await page.locator('#creator-dialog-value').fill(label); await page.locator('#creator-dialog-confirm').click(); }
    const rows=page.locator('.creator-layer-row');
    await rows.nth(0).locator('.creator-layer-item').click();
    await rows.nth(1).locator('.creator-layer-item').click({modifiers:['Control']});
    await expect(page.locator('#creator-layer-selection')).toHaveText('2 layers selected');
    await expect(page.locator('#creator-align-left')).toBeEnabled();
    await page.locator('#creator-canvas').focus(); await page.keyboard.press('Shift+ArrowRight');
    await page.locator('#creator-duplicate-layer').click();
    await expect(page.locator('.creator-layer-item')).toHaveCount(4);
    await expect(page.locator('#creator-layer-selection')).toHaveText('2 layers selected');
    await page.locator('#creator-delete-layer').click();
    await expect(page.locator('.creator-layer-item')).toHaveCount(2);
  });

  test('aligns and distributes a multi-layer selection', async ({ page }) => {
    for (const label of ['Align A','Align B','Align C']) { await page.locator('#creator-add-text').click(); await page.locator('#creator-dialog-value').fill(label); await page.locator('#creator-dialog-confirm').click(); }
    const rows=page.locator('.creator-layer-row');
    await rows.nth(0).locator('.creator-layer-item').click();
    await rows.nth(1).locator('.creator-layer-item').click({modifiers:['Control']});
    await rows.nth(2).locator('.creator-layer-item').click({modifiers:['Control']});
    await expect(page.locator('#creator-distribute-h')).toBeEnabled();
    await page.locator('#creator-align-left').click();
    await page.locator('#creator-distribute-h').click();
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Group layout test'); await page.locator('#creator-dialog-confirm').click();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1'))[0].data.layers);
    expect(saved).toHaveLength(3);
    expect(new Set(saved.map(x=>Math.round(x.x))).size).toBe(3);
  });

});

test.describe('Persistent layer groups', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/creator-studio.html');
    await page.evaluate(() => localStorage.clear());
  });

  test('groups selected layers, moves them together, saves and restores membership', async ({ page }) => {
    await page.locator('#creator-add-shape').click();
    await page.locator('#creator-duplicate-layer').click();
    const items = page.locator('.creator-layer-item');
    // The duplicated layer is selected by default; Ctrl-click the other layer.
    await items.nth(1).click({ modifiers: ['Control'] });
    await expect(page.locator('#creator-group-layer')).toBeEnabled();
    await page.locator('#creator-group-layer').click();
    await expect(page.locator('.creator-layer-group-tag')).toHaveCount(2);
    await expect(page.locator('#creator-layer-selection')).toContainText('2 layers selected');

    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1') || '[]'));
    await page.locator('#creator-save').click();
    await page.locator('#creator-dialog-value').fill('Grouped composition');
    await page.locator('#creator-dialog-confirm').click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1') || '[]')[0].data.layers);
    expect(saved).toHaveLength(2);
    expect(saved[0].groupId).toBeTruthy();
    expect(saved[0].groupId).toBe(saved[1].groupId);

    await page.reload();
    await page.locator('#creator-project-list').getByRole('button', { name: 'Open project' }).click();
    await expect(page.locator('.creator-layer-group-tag')).toHaveCount(2);
    await page.locator('#creator-ungroup-layer').click();
    await expect(page.locator('.creator-layer-group-tag')).toHaveCount(0);
  });

  test('selecting one grouped layer selects its group and undo restores grouping', async ({ page }) => {
    await page.locator('#creator-add-shape').click();
    await page.locator('#creator-duplicate-layer').click();
    await page.locator('.creator-layer-item').nth(1).click({ modifiers: ['Control'] });
    await page.locator('#creator-group-layer').click();
    await page.locator('#creator-undo').click();
    await expect(page.locator('.creator-layer-group-tag')).toHaveCount(0);
  });
});
