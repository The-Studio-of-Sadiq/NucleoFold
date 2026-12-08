/*
 * Runs a DFMSPH22 wasm build on one input folder (INP_DFMSPH22.c, INP_NN_forces.c, inp_rhoP.c, inp_rhoT.c, number.c)
 * and prints the last result line of out_dfmsph22.c.
 * Usage: node validations/run-engine.mjs <engine.wasm> <input-folder> | tail -1
 * (the engine also writes progress to stdout, so keep only the last line)
 * Example: node validations/run-engine.mjs engine/dfmsph22.wasm path/to/DFMSPH22/Test_run_2
 */
import { WASI } from 'node:wasi'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const [wasmPath, srcDir] = process.argv.slice(2);
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ref-'));
for (const f of ['INP_DFMSPH22.c','INP_NN_forces.c','inp_rhoP.c','inp_rhoT.c','number.c']) fs.copyFileSync(path.join(srcDir,f), path.join(d,f));
const wasi = new WASI({ version:'preview1', args:['dfmsph22'], preopens:{'/':d, '.':d}, stdin: undefined, returnOnExit:true });
const inst = await WebAssembly.instantiate(await WebAssembly.compile(fs.readFileSync(wasmPath)), wasi.getImportObject());
const origLog=process.stdout.write.bind(process.stdout); process.stdout.write=()=>true;
try { wasi.start(inst); } catch(e) {}
process.stdout.write=origLog;
const out = fs.readFileSync(path.join(d,'out_dfmsph22.c'),'latin1').replace(/\0/g,'').split(/\r?\n/).filter(l=>l.includes('<ver'));
console.log(out.at(-1));
