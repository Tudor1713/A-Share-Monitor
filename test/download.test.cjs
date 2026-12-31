const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');const crypto=require('node:crypto');
const {readLimited,downloadVerified}=require('../src/download.cjs');
const repo='Tudor1713/A-Share-Monitor',name='FuPanTai-Setup-2.0.0-x64.exe';const url=`https://github.com/${repo}/releases/download/v2.0.0/${name}`;
const payload=Buffer.from('MZ verified installer fixture');const sha=crypto.createHash('sha256').update(payload).digest('hex');
const release={asset:{name,url,size:payload.length},checksum:{name:'SHA256SUMS.txt',url:`https://github.com/${repo}/releases/download/v2.0.0/SHA256SUMS.txt`},downloadable:true};
test('download is exposed for install only after SHA-256 verification',async t=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'fupantai-test-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));const fetcher=async u=>new Response(u.endsWith('.txt')?`${sha}  ${name}\n`:payload);const progress=[];const file=await downloadVerified(release,{repo,directory:dir,fetcher,onProgress:n=>progress.push(n)});assert.deepEqual(await fs.readFile(file.path),payload);assert.equal(file.sha256,sha);assert.ok(progress.includes(100));});
test('hash mismatch removes the incomplete download',async t=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'fupantai-test-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));await assert.rejects(downloadVerified(release,{repo,directory:dir,fetcher:async u=>new Response(u.endsWith('.txt')?`${'0'.repeat(64)}  ${name}`:payload)}),/校验/);assert.equal((await fs.readdir(dir)).length,0);});
test('foreign URLs, unsafe filenames, missing hashes and HTTP errors cannot install',async t=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'fupantai-test-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));for(const r of [{...release,asset:{...release.asset,url:'https://evil.test/setup.exe'}},{...release,asset:{...release.asset,name:'../bad.exe'}}])await assert.rejects(downloadVerified(r,{repo,directory:dir}),/无效|不可信/);await assert.rejects(downloadVerified(release,{repo,directory:dir,fetcher:async()=>new Response('no hash')}),/校验/);await assert.rejects(downloadVerified(release,{repo,directory:dir,fetcher:async()=>new Response('no',{status:503})}),/503/);});
test('oversized and failed responses are bounded',async()=>{await assert.rejects(readLimited(new Response('123456'),3),/过大/);await assert.rejects(readLimited(new Response('error',{status:429}),100),/429/);assert.equal(await readLimited(new Response('ok'),100),'ok');});

test('slow connections finish, stalled downloads fail cleanly without replacing a verified file', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'fpt-slow-'));
  t.after(() => fs.rm(directory, {recursive:true, force:true}));
  const mockFetch = stall => async (url, {signal}) => {
    if (url.endsWith('.txt')) return new Response(`${sha}  ${name}\n`);
    let offset = 0;
    return new Response(new ReadableStream({
      start(stream) {
        const timer = setInterval(() => {
          if (stall && offset) return;
          if (offset >= payload.length) {
            clearInterval(timer);
            stream.close();
          } else {
            stream.enqueue(payload.slice(offset, offset + 3));
            offset += 3;
          }
        }, 40);
        signal.addEventListener('abort', () => {
          clearInterval(timer);
          stream.error(signal.reason);
        }, {once:true});
      }
    }));
  };
  const options = {repo, directory, stallMs:240};
  const verified = await downloadVerified(release, {...options, fetcher:mockFetch(false)});
  await assert.rejects(downloadVerified(release, {...options, fetcher:mockFetch(true)}), /中断/);
  assert.deepEqual(await fs.readdir(directory), [name]);
  assert.deepEqual(await fs.readFile(verified.path), payload);
});
