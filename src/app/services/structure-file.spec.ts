import SmilesDrawer from 'smiles-drawer/app.js';
import { MAX_ATOMS, MAX_FILE_BYTES, parseStructureFile, StructureFileError } from './structure-file';
import { ethanol2d, ethanol3d } from '../testing/structures';
import { withHandledRejections } from '../testing/handled-rejections';

describe('parseStructureFile', () => {
  it('reads a 3D molfile', async () => {
    const result = await parseStructureFile('Ethanol.mol', ethanol3d);
    expect(result.name).toBe('Ethanol');
    expect(result.formula).toBe('C2H6O');
    expect(result.smiles).toBe('CCO');
    expect(result.sdf3d).toContain('M  END\n$$$$');
    expect(result.count).toBe(1);
  });

  it('has no 3D structure for flat coordinates', async () => {
    const result = await parseStructureFile('flat.sdf', ethanol2d);
    expect(result.sdf3d).toBeNull();
    expect(result.smiles).toBe('CCO');
  });

  it('shows the first record of a multi structure SDF, with CRLF line endings', async () => {
    const text = `${ethanol3d}$$$$\n${ethanol2d}$$$$\n`.replace(/\n/g, '\r\n');
    const result = await parseStructureFile('two.SDF', text);
    expect(result.count).toBe(2);
    expect(result.sdf3d).not.toBeNull();
  });

  it('reads the first SMILES of a .smi file, which never has 3D', async () => {
    const result = await parseStructureFile('list.smi', 'SMILES Name\n# comment\nc1ccccc1 benzene\nCCO ethanol\n');
    expect(result.formula).toBe('C6H6');
    expect(result.sdf3d).toBeNull();
    expect(result.count).toBe(2);
    let parsed = false;
    SmilesDrawer.parse(result.smiles, () => parsed = true, fail);
    expect(parsed).toBeTrue();
  });

  for (const [label, file, text] of [
    ['an empty file', 'a.mol', ''],
    ['binary data', 'a.sdf', 'abc\u0000def'],
    ['text that is no molfile', 'a.mol', 'hello\nworld\n'],
    ['a molfile without atoms', 'a.mol', 'x\ny\nz\n  0  0  0  0  0  0  0  0  0  0999 V2000\nM  END\n'],
    ['invalid SMILES', 'a.smi', 'notasmiles'],
    ['another file type', 'a.pdf', 'CCO'],
    ['a huge file', 'a.smi', 'C'.repeat(MAX_FILE_BYTES + 1)],
    ['too many atoms', 'a.smi', 'C'.repeat(MAX_ATOMS + 1)],
  ]) {
    it(`rejects ${label}`, async () => {
      await withHandledRejections(async () => {
        await expectAsync(parseStructureFile(file, text)).toBeRejectedWithError(StructureFileError);
      });
    });
  }
});
